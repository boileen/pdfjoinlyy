import { PDFDocument } from 'pdf-lib';
import { Zip, ZipPassThrough } from 'fflate';
import type { PdfErrorCode, JobPhase } from './types';

export interface ProgressCallback {
  (progress: number, phase: JobPhase): void;
}

export interface EngineResult {
  blobs: ArrayBuffer[];
  blobNames: string[];
  isZip: boolean;
}

export class PdfEngineError extends Error {
  code: PdfErrorCode;
  constructor(code: PdfErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'PdfEngineError';
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function throwIfCancelled(isCancelled: () => boolean) {
  if (isCancelled()) {
    throw new PdfEngineError('WORKER_CANCELLED', 'Operation cancelled.');
  }
}

export async function mergePdfs(
  files: ArrayBuffer[],
  outputName: string,
  onProgress: ProgressCallback,
  isCancelled: () => boolean = () => false
): Promise<EngineResult> {
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    throwIfCancelled(isCancelled);
    onProgress((i / files.length) * 60, 'loading');

    let srcDoc: PDFDocument;
    try {
      srcDoc = await PDFDocument.load(files[i]);
    } catch {
      throw new PdfEngineError('CORRUPT', 'Failed to load PDF.');
    }

    const copiedPages = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    copiedPages.forEach((page) => pdfDoc.addPage(page));
    onProgress(((i + 1) / files.length) * 60, 'copying');
  }

  throwIfCancelled(isCancelled);
  onProgress(85, 'saving');
  const bytes = await pdfDoc.save();

  return {
    blobs: [toArrayBuffer(bytes)],
    blobNames: [outputName],
    isZip: false,
  };
}

export async function splitPdf(
  file: ArrayBuffer,
  mode: 'range' | 'interval' | 'burst',
  options: {
    ranges?: Array<[number, number]>;
    interval?: number;
    zipOutputs?: boolean;
  },
  onProgress: ProgressCallback,
  isCancelled: () => boolean = () => false
): Promise<EngineResult> {
  throwIfCancelled(isCancelled);
  onProgress(10, 'loading');

  let pdfDoc: PDFDocument;
  try {
    pdfDoc = await PDFDocument.load(file);
  } catch {
    throw new PdfEngineError('CORRUPT', 'Failed to load PDF.');
  }
  const totalPages = pdfDoc.getPageCount();

  let groups: number[][] = [];
  let groupNames: string[] = [];

  if (mode === 'burst') {
    groups = Array.from({ length: totalPages }, (_, i) => [i]);
    groupNames = groups.map((_, i) => `page-${i + 1}.pdf`);
  } else if (mode === 'interval') {
    const interval = options.interval && options.interval > 0 ? options.interval : 1;
    for (let start = 0; start < totalPages; start += interval) {
      const end = Math.min(start + interval - 1, totalPages - 1);
      groups.push(Array.from({ length: end - start + 1 }, (_, k) => start + k));
    }
    groupNames = groups.map((_, i) => `pdfjoinly-split-part-${i + 1}.pdf`);
  } else {
    const ranges = options.ranges;
    if (!ranges || ranges.length === 0) {
      throw new PdfEngineError('RANGE_MALFORMED', 'No ranges provided.');
    }
    for (const [start, end] of ranges) {
      if (start < 0 || end >= totalPages || start > end) {
        throw new PdfEngineError('RANGE_OUT_OF_BOUNDS', 'Range out of bounds.');
      }
    }
    groups = ranges.map(([start, end]) =>
      Array.from({ length: end - start + 1 }, (_, k) => start + k)
    );
    groupNames = groups.map((_, i) => `pdfjoinly-split-range-${i + 1}.pdf`);
  }

  const shouldZip = options.zipOutputs !== false && groups.length > 1;
  const outputBuffers: ArrayBuffer[] = [];
  let outputNames: string[] = [];

  if (shouldZip) {
    onProgress(20, 'zipping');
    const zipChunks: Uint8Array[] = [];
    let resolveZip: () => void = () => {};
    const zipDone = new Promise<void>((resolve) => { resolveZip = resolve; });

    const zip = new Zip((err, chunk, final) => {
      if (err) throw new PdfEngineError('ZIP_FAILED', err.message);
      zipChunks.push(chunk);
      if (final) resolveZip();
    });

    for (let i = 0; i < groups.length; i++) {
      throwIfCancelled(isCancelled);
      const bytes = await createSinglePdf(pdfDoc, groups[i]);
      const stream = new ZipPassThrough(groupNames[i]);
      zip.add(stream);
      stream.push(bytes, true);
      onProgress(20 + ((i + 1) / groups.length) * 70, 'copying');
    }
    zip.end();
    await zipDone;

    const total = zipChunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of zipChunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    outputBuffers.push(toArrayBuffer(merged));
    outputNames = ['pdfjoinly-split-pages.zip'];
  } else {
    for (let i = 0; i < groups.length; i++) {
      throwIfCancelled(isCancelled);
      const bytes = await createSinglePdf(pdfDoc, groups[i]);
      outputBuffers.push(toArrayBuffer(bytes));
      onProgress(20 + ((i + 1) / groups.length) * 75, 'copying');
    }
    outputNames = groupNames;
  }

  onProgress(98, 'saving');
  return { blobs: outputBuffers, blobNames: outputNames, isZip: shouldZip };
}

async function createSinglePdf(source: PDFDocument, indices: number[]): Promise<Uint8Array> {
  const newDoc = await PDFDocument.create();
  const copiedPages = await newDoc.copyPages(source, indices);
  copiedPages.forEach((page) => newDoc.addPage(page));
  return newDoc.save();
}

export function mapErrorToCode(err: unknown): PdfErrorCode {
  if (err instanceof PdfEngineError) return err.code;
  if (err instanceof Error) {
    const message = err.message.toLowerCase();
    if (message.includes('encrypt') || message.includes('password')) return 'ENCRYPTED';
    if (message.includes('range') || message.includes('bounds')) return 'RANGE_OUT_OF_BOUNDS';
    if (message.includes('zip')) return 'ZIP_FAILED';
  }
  return 'CORRUPT';
}
