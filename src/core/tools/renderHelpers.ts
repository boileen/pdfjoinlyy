/** Main-thread PDF.js/canvas helpers shared by the Slice B tools. */

import * as pdfjsLib from 'pdfjs-dist';
import type { PageViewport, PDFDocumentProxy } from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, PDFName, PDFHexString, PDFString } from 'pdf-lib';
import { invalid, n, safeStem, toArrayBuffer } from './helpers';
import type { ToolJobOutput } from './processTool';
import type { ToolInputFile } from '@/core/pdf/types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface PageLines {
  index: number;
  lines: string[][];
  text: string;
}

export async function openPreview(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  try {
    return await pdfjsLib.getDocument({ data: data.slice(0) }).promise;
  } catch {
    invalid('Unsupported file. Please select a valid PDF document.');
  }
}

export async function canvasFor(
  doc: PDFDocumentProxy,
  index: number,
  scale: number
): Promise<{ canvas: HTMLCanvasElement; original: PageViewport; viewport: PageViewport }> {
  const page = await doc.getPage(index + 1);
  const original = page.getViewport({ scale: 1 });
  const limit = Math.min(scale, 3600 / Math.max(original.width, original.height));
  const viewport = page.getViewport({ scale: limit });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return { canvas, original, viewport };
}

export async function jpeg(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('Could not create an image.'))),
      'image/jpeg',
      Math.max(0, Math.min(1, quality))
    );
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  canvas.width = canvas.height = 1;
  return bytes;
}

export function output(name: string, bytes: Uint8Array, isZip = false): ToolJobOutput {
  return { blobs: [toArrayBuffer(bytes)], blobNames: [name], isZip };
}

export async function textPages(
  doc: PDFDocumentProxy,
  order: number[]
): Promise<PageLines[]> {
  const pages: PageLines[] = [];
  for (const index of order) {
    const page = await doc.getPage(index + 1);
    const content = await page.getTextContent();
    const lines: string[][] = [];
    let cells: string[] = [];
    let previous: { transform: number[]; width: number; height: number } | undefined;

    const flush = () => {
      if (cells.length) lines.push(cells);
      cells = [];
      previous = undefined;
    };

    for (const item of content.items) {
      if (!('str' in item)) continue;
      if (!item.str) {
        if (item.hasEOL) flush();
        continue;
      }
      const current = {
        transform: item.transform,
        width: item.width,
        height: item.height,
      };
      if (
        previous &&
        Math.abs(current.transform[5] - previous.transform[5]) >
          Math.max(3, current.height * 0.5)
      ) {
        flush();
      }
      const gap = previous ? current.transform[4] - previous.transform[4] - previous.width : 0;
      if (!cells.length || gap > Math.max(10, current.height * 1.15)) {
        cells.push(item.str);
      } else {
        cells[cells.length - 1] +=
          (gap > 1.5 && !cells[cells.length - 1].endsWith(' ') ? ' ' : '') + item.str;
      }
      previous = current;
      if (item.hasEOL) flush();
    }
    flush();
    pages.push({ index, lines, text: lines.map((line) => line.join('    ')).join('\n') });
  }
  return pages;
}

export function summary(text: string, count: number): string {
  const sentences = (text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const words = (value: string) => value.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
  const counts = new Map<string, number>();
  for (const word of words(text)) counts.set(word, (counts.get(word) ?? 0) + 1);

  return sentences
    .map((sentence, index) => {
      const tokens = [...new Set(words(sentence))];
      const score =
        tokens.reduce((total, word) => total + Math.log(counts.get(word) ?? 1), 0) /
        Math.sqrt(tokens.length || 1);
      return { sentence, index, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, count))
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence)
    .join('\n\n');
}

async function addArchivalMetadata(doc: PDFDocument) {
  const response = await fetch('/icc/sRGB.icc');
  if (!response.ok) invalid('The archival colour profile could not be loaded.');
  const context = doc.context as any;
  const profile = context.register(
    context.flateStream(new Uint8Array(await response.arrayBuffer()), { N: 3 })
  );
  const intent = context.obj({
    Type: 'OutputIntent',
    S: 'GTS_PDFA1',
    DestOutputProfile: profile,
    OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'),
    Info: PDFString.of('sRGB IEC61966-2.1'),
  });
  const xmp =
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>' +
    '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
    '<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">' +
    '<pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>' +
    '</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
  const metadata = context.stream(new TextEncoder().encode(xmp), {
    Type: 'Metadata',
    Subtype: 'XML',
  });
  doc.catalog.set(PDFName.of('OutputIntents'), context.obj([intent]));
  doc.catalog.set(PDFName.of('Metadata'), metadata);
  const id = PDFHexString.of(
    [...crypto.getRandomValues(new Uint8Array(16))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  );
  context.trailerInfo.ID = context.obj([id, id]);
}

export async function flatten(
  doc: PDFDocumentProxy,
  options: {
    scale: number;
    quality: number;
    region?: Record<string, string>;
    archival?: boolean;
  },
  onProgress: (progress: number, phase: 'processing' | 'saving') => void
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create({ updateMetadata: false });

  if (options.region && (n(options.region, 'page') < 1 || n(options.region, 'page') > doc.numPages)) {
    invalid('Choose an existing page.');
  }

  for (let index = 0; index < doc.numPages; index++) {
    const { canvas, original, viewport } = await canvasFor(doc, index, options.scale);

    if (options.region && n(options.region, 'page') === index + 1) {
      const x = n(options.region, 'x');
      const y = n(options.region, 'y');
      const width = n(options.region, 'width');
      const height = n(options.region, 'height');
      if (x + width > original.width || y + height > original.height) {
        invalid('The redaction area must lie inside the page.');
      }
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#000';
      context.fillRect(
        Math.floor(x * viewport.scale),
        Math.floor(y * viewport.scale),
        Math.ceil(width * viewport.scale) + 1,
        Math.ceil(height * viewport.scale) + 1
      );
    }

    const image = await pdf.embedJpg(await jpeg(canvas, options.quality));
    const page = pdf.addPage([original.width, original.height]);
    page.drawImage(image, { x: 0, y: 0, width: original.width, height: original.height });
    onProgress(10 + ((index + 1) / doc.numPages) * 75, 'processing');
  }

  if (options.archival) await addArchivalMetadata(pdf);
  onProgress(92, 'saving');
  return pdf.save({ useObjectStreams: !options.archival, addDefaultPage: false });
}

export function stemOf(file: ToolInputFile | undefined, fallback: string): string {
  return safeStem(file?.name ?? fallback);
}

export function markdownText(pages: PageLines[]): string {
  return pages
    .map(
      (page) =>
        `## Page ${page.index + 1}\n\n` +
        page.lines
          .map((line) => {
            const value = line.join(' ').trim();
            return value.length < 75 && /[A-Z]{4}/.test(value) && value === value.toUpperCase()
              ? `### ${value}`
              : value;
          })
          .join('\n\n')
    )
    .join('\n\n');
}

export async function textBytes(pages: PageLines[], makeMarkdown: boolean): Promise<Uint8Array> {
  const value = makeMarkdown
    ? markdownText(pages)
    : pages.map((page) => `Page ${page.index + 1}\n\n${page.text}`).join('\n\n');
  return new TextEncoder().encode(value);
}
