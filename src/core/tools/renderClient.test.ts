import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Document, Packer, Paragraph } from 'docx';
import { zipSync } from 'fflate';
import type { ToolJobInput, ToolJobOutput } from './processTool';
import type { ToolInputFile } from '@/core/pdf/types';

const mocks = vi.hoisted(() => {
  const toBuffer = (bytes: Uint8Array): ArrayBuffer =>
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const pages = [
    { index: 0, lines: [['Name', 'Score'], ['Ada', '10']], text: 'Name    Score\nAda    10' },
    { index: 1, lines: [['Total', '10']], text: 'Total    10' },
  ];
  const canvas = {
    width: 612,
    height: 792,
    toDataURL: vi.fn(() => 'data:image/jpeg;base64,AAAA'),
  };
  return {
    toBuffer,
    pages,
    canvas,
    openPreview: vi.fn(async () => ({ numPages: 3 })),
    canvasFor: vi.fn(async () => ({
      canvas,
      original: { width: 612, height: 792 },
      viewport: { scale: 1 },
    })),
    jpeg: vi.fn(async () => new Uint8Array([0xff, 0xd8, 0xff, 0xd9])),
    flatten: vi.fn(async () => new Uint8Array([37, 80, 68, 70, 45])),
    textPages: vi.fn(async () => pages),
    summary: vi.fn(() => 'A concise summary.'),
    textBytes: vi.fn(async (_pages: unknown, markdown: boolean) =>
      new TextEncoder().encode(markdown ? '# Markdown' : 'Plain text')
    ),
    output: vi.fn((name: string, bytes: Uint8Array, isZip = false): ToolJobOutput => ({
      blobs: [toBuffer(bytes)],
      blobNames: [name],
      isZip,
    })),
    stemOf: vi.fn(() => 'report'),
    qpdfTransform: vi.fn(async () => new Uint8Array([37, 80, 68, 70, 45])),
    ocrPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70, 45])),
  };
});

vi.mock('./renderHelpers', () => ({
  openPreview: mocks.openPreview,
  canvasFor: mocks.canvasFor,
  jpeg: mocks.jpeg,
  flatten: mocks.flatten,
  textPages: mocks.textPages,
  summary: mocks.summary,
  textBytes: mocks.textBytes,
  output: mocks.output,
  stemOf: mocks.stemOf,
}));

vi.mock('./heavyTools', () => ({
  qpdfTransform: mocks.qpdfTransform,
  ocrPdf: mocks.ocrPdf,
}));

import { hasRenderHandler, processRenderTool } from './renderClient';

function input(toolId: string, values: Record<string, string> = {}, fileCount = 1): ToolJobInput {
  return {
    toolId,
    values,
    files: Array.from({ length: fileCount }, (_, index) => ({
      name: `doc-${index + 1}.pdf`,
      data: new ArrayBuffer(1000),
    })),
    fieldFiles: {},
  };
}

function bytes(result: ToolJobOutput): Uint8Array {
  return new Uint8Array(result.blobs[0]);
}

function text(result: ToolJobOutput): string {
  return new TextDecoder().decode(result.blobs[0]);
}

function withFiles(
  toolId: string,
  files: ToolInputFile[],
  values: Record<string, string> = {}
): ToolJobInput {
  return { toolId, files, values, fieldFiles: {} };
}

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64'
);

describe('Slice B — render tool registry', () => {
  it('marks every render tool as handled and leaves worker tools alone', () => {
    for (const id of [
      'jpg',
      'slides-out',
      'word-out',
      'sheet-out',
      'markdown',
      'summary',
      'compare',
      'redact',
      'pdfa',
      'compress',
      'image',
      'scan',
      'word-in',
      'slides-in',
      'sheet-in',
      'html',
      'repair',
      'unlock',
      'protect',
      'ocr',
    ]) {
      expect(hasRenderHandler(id)).toBe(true);
    }
    expect(hasRenderHandler('remove')).toBe(false);
  });
});

describe('Slice B — image and office exports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('packages selected pages as a JPEG ZIP', async () => {
    const result = await processRenderTool(input('jpg', { pages: '1-2', quality: '90' }));
    expect(result.blobNames).toEqual(['report-images.zip']);
    expect(result.isZip).toBe(true);
    expect(new TextDecoder().decode(bytes(result).slice(0, 2))).toBe('PK');
    expect(mocks.jpeg).toHaveBeenCalledTimes(2);
  });

  it('writes a wide PowerPoint deck with one slide per page', async () => {
    const result = await processRenderTool(input('slides-out', { pages: '1-2' }));
    expect(result.blobNames).toEqual(['report.pptx']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 2))).toBe('PK');
    expect(mocks.canvas.toDataURL).toHaveBeenCalledTimes(2);
  });

  it('writes a DOCX from extracted text lines', async () => {
    const result = await processRenderTool(input('word-out'));
    expect(result.blobNames).toEqual(['report.docx']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 2))).toBe('PK');
  });

  it('writes an XLSX with a sheet per page', async () => {
    const result = await processRenderTool(input('sheet-out'));
    expect(result.blobNames).toEqual(['report.xlsx']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 2))).toBe('PK');
  });

  it('writes Markdown and summary text files', async () => {
    const markdown = await processRenderTool(input('markdown'));
    expect(markdown.blobNames).toEqual(['report.md']);
    expect(text(markdown)).toBe('# Markdown');

    const summary = await processRenderTool(input('summary', { count: '3' }));
    expect(summary.blobNames).toEqual(['report-summary.txt']);
    expect(text(summary)).toBe('A concise summary.');
  });
});

describe('Slice B — comparison and rasterised output', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('writes a plain-text comparison report for two PDFs', async () => {
    const result = await processRenderTool(input('compare', {}, 2));
    expect(result.blobNames).toEqual(['pdf-compare.txt']);
    expect(text(result)).toContain('The extracted text matches.');
    expect(text(result)).toContain('doc-1.pdf');
    expect(text(result)).toContain('doc-2.pdf');
  });

  it('requires exactly two PDFs to compare', async () => {
    await expect(processRenderTool(input('compare'))).rejects.toMatchObject({
      code: 'INVALID_INPUT',
      message: 'Choose exactly two PDF files.',
    });
  });

  it('flattens pages for redaction and PDF/A', async () => {
    const redacted = await processRenderTool(
      input('redact', { page: '1', x: '10', y: '20', width: '30', height: '40' })
    );
    expect(redacted.blobNames).toEqual(['report-redacted.pdf']);
    expect(mocks.flatten).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ region: expect.objectContaining({ page: '1' }) }),
      expect.any(Function)
    );

    const archival = await processRenderTool(input('pdfa'));
    expect(archival.blobNames).toEqual(['report-pdfa-2b.pdf']);
    expect(mocks.flatten).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ archival: true }),
      expect.any(Function)
    );
  });

  it('writes image-based compression only when the output is smaller', async () => {
    const compressed = await processRenderTool(input('compress', { quality: 'balanced' }));
    expect(compressed.blobNames).toEqual(['report-compressed.pdf']);
    expect(mocks.flatten).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scale: 1.5, quality: 0.78 }),
      expect.any(Function)
    );

    mocks.flatten.mockResolvedValueOnce(new Uint8Array(2000));
    await expect(
      processRenderTool(input('compress', { quality: 'small' }))
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  });
});

describe('Slice C — image and Office input', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('embeds images from JPG to PDF tools', async () => {
    const file: ToolInputFile = {
      name: 'photo.png',
      data: mocks.toBuffer(new Uint8Array(PNG)),
    };
    for (const id of ['image', 'scan']) {
      const result = await processRenderTool(
        withFiles(id, [file], { size: 'a4', orientation: 'portrait', margin: '10' })
      );
      expect(result.blobNames).toEqual(['report.pdf']);
      expect(new TextDecoder().decode(bytes(result).slice(0, 5))).toBe('%PDF-');
    }
  });

  it('converts DOCX paragraphs to a text-based PDF', async () => {
    const doc = new Document({
      sections: [{ children: [new Paragraph('Hello Word import')] }],
    });
    const blob = await Packer.toBlob(doc);
    const result = await processRenderTool(
      withFiles('word-in', [{ name: 'notes.docx', data: await blob.arrayBuffer() }])
    );
    expect(result.blobNames).toEqual(['report.pdf']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 5))).toBe('%PDF-');
  });

  it('turns PPTX slide text into one PDF page per slide', async () => {
    const slide =
      '<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
      '<a:p><a:r><a:t>Hello slide</a:t></a:r></a:p></p:sld>';
    const encode = new TextEncoder();
    const data = zipSync({
      'ppt/slides/slide1.xml': encode.encode(slide),
      'ppt/slides/slide2.xml': encode.encode(slide),
    });
    const result = await processRenderTool(
      withFiles('slides-in', [{ name: 'deck.pptx', data: mocks.toBuffer(data) }])
    );
    expect(result.blobNames).toEqual(['report.pdf']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 5))).toBe('%PDF-');
  });

  it('turns spreadsheet sheets into text pages', async () => {
    const imported = await import('xlsx');
    const maybeDefault = (imported as unknown as { default?: typeof imported }).default;
    const xlsx = maybeDefault ?? imported;
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([['Name', 'Score']]), 'Sheet1');
    const raw = xlsx.write(book, { type: 'array', bookType: 'xlsx' }) as Uint8Array | ArrayBuffer;
    const data = raw instanceof ArrayBuffer ? raw : mocks.toBuffer(raw);
    const result = await processRenderTool(
      withFiles('sheet-in', [{ name: 'data.xlsx', data }])
    );
    expect(result.blobNames).toEqual(['report.pdf']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 5))).toBe('%PDF-');
  });

  it('strips pasted HTML into a text PDF', async () => {
    const result = await processRenderTool(
      withFiles('html', [], {
        html: '<h1>Report</h1><p>Local conversion.</p><script>alert(1)</script>',
      })
    );
    expect(result.blobNames).toEqual(['report.pdf']);
    expect(new TextDecoder().decode(bytes(result).slice(0, 5))).toBe('%PDF-');
  });

  it('rejects empty HTML input', async () => {
    await expect(processRenderTool(withFiles('html', [], { html: '   ' }))).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
  });
});

describe('Slice D — heavy WASM tools', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('encrypts with qpdf using AES-256 and the supplied password', async () => {
    const result = await processRenderTool(input('protect', { password: '  secret  ' }));
    expect(mocks.qpdfTransform).toHaveBeenCalledWith(
      expect.any(ArrayBuffer),
      ['--encrypt', 'secret', 'secret', '256', '--', 'input.pdf', 'output.pdf'],
      expect.any(String),
      expect.any(Function),
      expect.any(Function)
    );
    expect(result.blobNames).toEqual(['report-protected.pdf']);
  });

  it('decrypts with the supplied password', async () => {
    const result = await processRenderTool(input('unlock', { password: 'secret' }));
    expect(mocks.qpdfTransform).toHaveBeenCalledWith(
      expect.any(ArrayBuffer),
      ['--password=secret', '--decrypt', 'input.pdf', 'output.pdf'],
      expect.any(String),
      expect.any(Function),
      expect.any(Function)
    );
    expect(result.blobNames).toEqual(['report-unlocked.pdf']);
  });

  it('rebuilds PDF structure on repair', async () => {
    const result = await processRenderTool(input('repair'));
    expect(mocks.qpdfTransform).toHaveBeenCalledWith(
      expect.any(ArrayBuffer),
      ['input.pdf', 'output.pdf'],
      expect.any(String),
      expect.any(Function),
      expect.any(Function)
    );
    expect(result.blobNames).toEqual(['report-repaired.pdf']);
  });

  it('passes page selection to OCR', async () => {
    const result = await processRenderTool(input('ocr', { pages: '2-3' }));
    expect(mocks.ocrPdf).toHaveBeenCalledWith(
      expect.any(ArrayBuffer),
      { pages: '2-3' },
      expect.any(Function),
      expect.any(Function)
    );
    expect(result.blobNames).toEqual(['report-searchable.pdf']);
  });

  it('requires a password for protect and unlock', async () => {
    for (const toolId of ['protect', 'unlock']) {
      await expect(processRenderTool(input(toolId))).rejects.toMatchObject({
        code: 'INVALID_INPUT',
      });
    }
    expect(mocks.qpdfTransform).not.toHaveBeenCalled();
  });
});
