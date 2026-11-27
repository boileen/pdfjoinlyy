/**
 * Main-thread tool client (Slices B and C).
 *
 * PDF.js needs a real canvas, and Office/HTML parsing needs browser APIs, so
 * these tools run on the main thread. This module is imported lazily by
 * `useToolJob` only when one of these tools is run; all file bytes stay local.
 */

import { PDFDocument } from 'pdf-lib';
import { zipSync } from 'fflate';
import { PdfEngineError } from '@/core/pdf/engine';
import { indices, invalid, n } from './helpers';
import {
  canvasFor,
  flatten,
  jpeg,
  openPreview,
  output,
  stemOf,
  summary,
  textBytes,
  textPages,
  type PageLines,
} from './renderHelpers';
import { htmlToText, imagesToPdf, slidesToSections, textToPdf } from './officeInput';
import { ocrPdf, qpdfTransform } from './heavyTools';
import { RENDER_TOOL_IDS } from './status';
import type {
  ToolCancelledCheck,
  ToolHandler,
  ToolJobInput,
  ToolJobOutput,
  ToolProgressCallback,
} from './processTool';
import type { ToolInputFile } from '@/core/pdf/types';

function checkCancelled(isCancelled: ToolCancelledCheck) {
  if (isCancelled()) throw new PdfEngineError('WORKER_CANCELLED', 'Operation cancelled.');
}

function firstFile(input: ToolJobInput): ToolInputFile {
  const file = input.files[0];
  if (!file) invalid('Choose a PDF file.');
  return file;
}

async function bytesOf(value: Uint8Array | ArrayBuffer | Blob | string): Promise<Uint8Array> {
  if (typeof value === 'string') return new TextEncoder().encode(value);
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  return new Uint8Array(await value.arrayBuffer());
}

async function extractedPages(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<{ file: ToolInputFile; pages: PageLines[]; text: string }> {
  const file = firstFile(input);
  onProgress(10, 'loading');
  const doc = await openPreview(file.data);
  checkCancelled(isCancelled);

  const pages = await textPages(doc, indices(input.values.pages, doc.numPages));
  const text = pages.map((page) => page.text).join('\n\n');
  if (!text.trim()) {
    invalid('No selectable text was found. Run OCR first for scanned pages.');
  }
  onProgress(55, 'processing');
  checkCancelled(isCancelled);
  return { file, pages, text };
}

async function pdfToJpg(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(10, 'loading');
  const doc = await openPreview(file.data);
  const order = indices(input.values.pages, doc.numPages);
  const quality = n(input.values, 'quality', 88) / 100;
  const archive: Record<string, Uint8Array> = {};

  for (const [position, index] of order.entries()) {
    checkCancelled(isCancelled);
    const { canvas } = await canvasFor(doc, index, 1.65);
    archive[`page-${index + 1}.jpg`] = await jpeg(canvas, quality);
    onProgress(10 + ((position + 1) / order.length) * 75, 'processing');
  }

  onProgress(90, 'zipping');
  return output(
    `${stemOf(file, 'document')}-images.zip`,
    zipSync(archive, { level: 0 }),
    true
  );
}

async function slidesOut(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(10, 'loading');
  const doc = await openPreview(file.data);
  const order = indices(input.values.pages, doc.numPages);
  const { default: PptxGenJS } = await import('pptxgenjs');
  const deck = new PptxGenJS();
  deck.layout = 'LAYOUT_WIDE';

  for (const [position, index] of order.entries()) {
    checkCancelled(isCancelled);
    const { canvas, original } = await canvasFor(doc, index, 1.65);
    const scale = Math.min(13.33333 / original.width, 7.5 / original.height);
    const width = original.width * scale;
    const height = original.height * scale;
    const data = canvas.toDataURL('image/jpeg', 0.9);
    canvas.width = canvas.height = 1;

    deck.addSlide().addImage({
      data,
      x: (13.33333 - width) / 2,
      y: (7.5 - height) / 2,
      w: width,
      h: height,
    });
    onProgress(10 + ((position + 1) / order.length) * 75, 'processing');
  }

  onProgress(90, 'saving');
  const bytes = await deck.write({ outputType: 'uint8array' });
  return output(`${stemOf(file, 'document')}.pptx`, await bytesOf(bytes));
}

async function wordOut(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const { file, pages } = await extractedPages(input, onProgress, isCancelled);
  const { Document, Packer, Paragraph } = await import('docx');
  const document = new Document({
    sections: pages.map((page) => ({
      children: page.lines.map((line) => new Paragraph(line.join('    '))),
    })),
  });
  onProgress(80, 'saving');
  return output(`${stemOf(file, 'document')}.docx`, await bytesOf(await Packer.toBlob(document)));
}

async function sheetOut(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const { file, pages } = await extractedPages(input, onProgress, isCancelled);
  const imported = await import('xlsx');
  const maybeDefault = (imported as unknown as { default?: typeof imported }).default;
  const xlsx = maybeDefault ?? imported;
  const book = xlsx.utils.book_new();
  for (const page of pages) {
    xlsx.utils.book_append_sheet(
      book,
      xlsx.utils.aoa_to_sheet(page.lines),
      `Page ${page.index + 1}`
    );
  }
  onProgress(80, 'saving');
  const bytes = xlsx.write(book, { type: 'array', bookType: 'xlsx' });
  return output(`${stemOf(file, 'document')}.xlsx`, await bytesOf(bytes));
}

async function markdownOut(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const { file, pages } = await extractedPages(input, onProgress, isCancelled);
  onProgress(80, 'saving');
  return output(`${stemOf(file, 'document')}.md`, await textBytes(pages, true));
}

async function summaryOut(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const { file, text } = await extractedPages(input, onProgress, isCancelled);
  const result = summary(text, n(input.values, 'count', 5));
  onProgress(80, 'saving');
  return output(`${stemOf(file, 'document')}-summary.txt`, new TextEncoder().encode(result));
}

async function compare(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  if (input.files.length !== 2) invalid('Choose exactly two PDF files.');
  onProgress(10, 'loading');

  const [left, right] = await Promise.all(
    input.files.map(async (file) => {
      const doc = await openPreview(file.data);
      const pages = await textPages(doc, indices('', doc.numPages));
      return pages.flatMap((page) => page.text.split('\n')).filter((line) => line.trim());
    })
  );
  if (!left.length && !right.length) {
    invalid('No selectable text was found. Run OCR first for scanned pages.');
  }
  onProgress(45, 'processing');
  checkCancelled(isCancelled);

  const { diffLines } = await import('diff');
  const changes = diffLines(left.join('\n') + '\n', right.join('\n') + '\n');
  const leftLines: string[] = [];
  const rightLines: string[] = [];

  for (const change of changes) {
    const lines = change.value.trimEnd().split('\n');
    if (change.removed) leftLines.push(...lines.map((line) => `− ${line}`));
    else if (change.added) rightLines.push(...lines.map((line) => `+ ${line}`));
    else {
      leftLines.push(...lines);
      rightLines.push(...lines);
    }
  }

  const note = changes.some((change) => change.added || change.removed)
    ? 'Changed lines are marked with + and −.'
    : 'The extracted text matches.';
  const report = [
    note,
    '',
    `--- ${input.files[0].name}`,
    ...leftLines,
    '',
    `+++ ${input.files[1].name}`,
    ...rightLines,
  ].join('\n');

  onProgress(85, 'saving');
  return output('pdf-compare.txt', new TextEncoder().encode(report));
}

async function rasterJob(
  id: 'redact' | 'pdfa' | 'compress',
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(10, 'loading');
  const doc = await openPreview(file.data);
  checkCancelled(isCancelled);

  const quality = input.values.quality;
  const options =
    id === 'redact'
      ? { scale: 2, quality: 0.92, region: input.values }
      : id === 'pdfa'
        ? { scale: 2, quality: 0.92, archival: true }
        : quality === 'small'
          ? { scale: 1, quality: 0.55 }
          : { scale: 1.5, quality: 0.78 };

  const bytes = await flatten(doc, options, onProgress);
  checkCancelled(isCancelled);

  if (id === 'compress' && bytes.length >= file.data.byteLength) {
    invalid('This setting did not produce a smaller PDF. Try another compression setting.');
  }

  const suffix = id === 'pdfa' ? '-pdfa-2b' : id === 'compress' ? '-compressed' : '-redacted';
  onProgress(95, 'saving');
  return output(`${stemOf(file, 'document')}${suffix}.pdf`, bytes);
}

async function losslessCompress(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(20, 'processing');
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(file.data.slice(0));
  } catch {
    invalid('Unsupported file. Please select a valid PDF document.');
  }
  checkCancelled(isCancelled);

  const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  if (bytes.length >= file.data.byteLength) {
    invalid('The PDF is already optimized. Choose an image-based setting for further reduction.');
  }
  onProgress(90, 'saving');
  return output(`${stemOf(file, 'document')}-compressed.pdf`, bytes);
}

// ---------------------------------------------------------------------------
// Slice C — image and Office input
// ---------------------------------------------------------------------------

async function imagesInput(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  onProgress(20, 'processing');
  const bytes = await imagesToPdf(input.files, input.values);
  checkCancelled(isCancelled);
  onProgress(90, 'saving');
  return output(`${stemOf(input.files[0], 'document')}.pdf`, bytes);
}

async function wordIn(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(15, 'loading');
  const imported = await import('mammoth');
  const mammoth = (imported as unknown as { default?: typeof imported }).default ?? imported;
  // Mammoth's browser build reads `arrayBuffer`; its Node build reads `buffer`.
  const source =
    typeof Buffer !== 'undefined'
      ? { buffer: Buffer.from(file.data.slice(0)) }
      : { arrayBuffer: file.data.slice(0) };
  const { value } = await mammoth.extractRawText(source);
  if (!value?.trim()) invalid('This Word document has no readable text.');
  checkCancelled(isCancelled);

  onProgress(60, 'processing');
  const bytes = await textToPdf([value]);
  onProgress(90, 'saving');
  return output(`${stemOf(file, 'document')}.pdf`, bytes);
}

async function slidesIn(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(15, 'loading');
  const sections = await slidesToSections(new Uint8Array(file.data));
  const useful = sections.filter((section) => section.trim());
  if (useful.length === 0) invalid('Choose a valid PPTX presentation.');
  checkCancelled(isCancelled);

  onProgress(60, 'processing');
  const bytes = await textToPdf(useful, true);
  onProgress(90, 'saving');
  return output(`${stemOf(file, 'document')}.pdf`, bytes);
}

async function sheetIn(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  onProgress(15, 'loading');
  const imported = await import('xlsx');
  const maybeDefault = (imported as unknown as { default?: typeof imported }).default;
  const xlsx = maybeDefault ?? imported;
  const book = xlsx.read(new Uint8Array(file.data), { type: 'array' });
  const sections = book.SheetNames.map(
    (name) => `${name}\n\n${xlsx.utils.sheet_to_csv(book.Sheets[name], { FS: '   ' })}`
  );
  if (sections.length === 0) invalid('This workbook has no sheets.');
  checkCancelled(isCancelled);

  onProgress(60, 'processing');
  const bytes = await textToPdf(sections, true);
  onProgress(90, 'saving');
  return output(`${stemOf(file, 'document')}.pdf`, bytes);
}

async function htmlIn(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = input.files[0];
  const html = file
    ? new TextDecoder().decode(file.data)
    : (input.values.html ?? '');
  if (!html.trim()) invalid('Choose an HTML file or paste HTML.');
  onProgress(30, 'processing');
  const text = htmlToText(html);
  if (!text.trim()) invalid('The HTML has no readable text.');
  checkCancelled(isCancelled);

  const bytes = await textToPdf([text]);
  onProgress(90, 'saving');
  return output(`${stemOf(file, 'document')}.pdf`, bytes);
}

async function protect(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  const password = input.values.password?.trim();
  if (!password) invalid('Enter a new password.');
  const bytes = await qpdfTransform(
    file.data,
    ['--encrypt', password, password, '256', '--', 'input.pdf', 'output.pdf'],
    'Could not encrypt this PDF. Try a different document.',
    onProgress,
    isCancelled
  );
  onProgress(95, 'saving');
  return output(`${stemOf(file, 'document')}-protected.pdf`, bytes);
}

async function unlock(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  const password = input.values.password?.trim();
  if (!password) invalid('Enter the current password.');
  const bytes = await qpdfTransform(
    file.data,
    [`--password=${password}`, '--decrypt', 'input.pdf', 'output.pdf'],
    'Could not unlock this PDF. Check the password and try again.',
    onProgress,
    isCancelled
  );
  onProgress(95, 'saving');
  return output(`${stemOf(file, 'document')}-unlocked.pdf`, bytes);
}

async function repair(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  const bytes = await qpdfTransform(
    file.data,
    ['input.pdf', 'output.pdf'],
    'This PDF could not be repaired. The damage may not be recoverable.',
    onProgress,
    isCancelled
  );
  onProgress(95, 'saving');
  return output(`${stemOf(file, 'document')}-repaired.pdf`, bytes);
}

async function ocr(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const file = firstFile(input);
  const bytes = await ocrPdf(file.data, input.values, onProgress, isCancelled);
  onProgress(96, 'saving');
  return output(`${stemOf(file, 'document')}-searchable.pdf`, bytes);
}

const HANDLERS: Record<string, ToolHandler> = {
  jpg: pdfToJpg,
  'slides-out': slidesOut,
  'word-out': wordOut,
  'sheet-out': sheetOut,
  markdown: markdownOut,
  summary: summaryOut,
  compare,
  redact: (input, onProgress, isCancelled) =>
    rasterJob('redact', input, onProgress, isCancelled),
  pdfa: (input, onProgress, isCancelled) => rasterJob('pdfa', input, onProgress, isCancelled),
  compress: (input, onProgress, isCancelled) =>
    input.values.quality === 'lossless'
      ? losslessCompress(input, onProgress, isCancelled)
      : rasterJob('compress', input, onProgress, isCancelled),
  image: imagesInput,
  scan: imagesInput,
  'word-in': wordIn,
  'slides-in': slidesIn,
  'sheet-in': sheetIn,
  html: htmlIn,
  // Slice D — local WASM engines
  protect,
  unlock,
  repair,
  ocr,
};

export function hasRenderHandler(toolId: string): boolean {
  return RENDER_TOOL_IDS.has(toolId) && Object.hasOwn(HANDLERS, toolId);
}

export async function processRenderTool(
  input: ToolJobInput,
  onProgress: ToolProgressCallback = () => {},
  isCancelled: ToolCancelledCheck = () => false
): Promise<ToolJobOutput> {
  const handler = HANDLERS[input.toolId];
  if (!handler) {
    throw new PdfEngineError('CORRUPT', `No render handler registered for tool "${input.toolId}".`);
  }
  return handler(input, onProgress, isCancelled);
}
