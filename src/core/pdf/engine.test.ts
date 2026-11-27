import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { mergePdfs, splitPdf, PdfEngineError } from './engine';
import { unzipSync } from 'fflate';

async function createTestPdf(pageCount: number, label = 'Test'): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([612, 792]);
    page.drawText(`${label} Page ${i + 1}`, { x: 50, y: 700 });
  }
  const bytes = await doc.save();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function getPageCount(pdfBuffer: ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(pdfBuffer);
  return doc.getPageCount();
}

const noop = () => {};

describe('mergePdfs', () => {
  it('merges two PDFs in order', async () => {
    const a = await createTestPdf(2, 'A');
    const b = await createTestPdf(3, 'B');

    const result = await mergePdfs([a, b], 'merged.pdf', noop);

    expect(result.blobs.length).toBe(1);
    expect(result.blobNames[0]).toBe('merged.pdf');
    expect(await getPageCount(result.blobs[0])).toBe(5);
  });

  it('reports progress', async () => {
    const a = await createTestPdf(1, 'A');
    const b = await createTestPdf(1, 'B');
    const progressValues: number[] = [];

    await mergePdfs([a, b], 'merged.pdf', (p) => progressValues.push(p));

    expect(progressValues.length).toBeGreaterThan(0);
    expect(Math.max(...progressValues)).toBeLessThanOrEqual(100);
  });

  it('respects cancellation', async () => {
    const a = await createTestPdf(1, 'A');

    await expect(
      mergePdfs([a], 'merged.pdf', noop, () => true)
    ).rejects.toMatchObject({ code: 'WORKER_CANCELLED' });
  });
});

describe('splitPdf', () => {
  it('splits by custom range into a single PDF', async () => {
    const pdf = await createTestPdf(10);

    const result = await splitPdf(pdf, 'range', {
      ranges: [[0, 2], [4, 4], [7, 9]],
      zipOutputs: false,
    }, noop);

    const single = await mergePdfs(result.blobs, 'combined.pdf', noop);
    expect(await getPageCount(single.blobs[0])).toBe(7);
  });

  it('splits by interval into a zip', async () => {
    const pdf = await createTestPdf(20);

    const result = await splitPdf(pdf, 'interval', { interval: 5 }, noop);

    expect(result.isZip).toBe(true);
    expect(result.blobNames[0]).toContain('.zip');

    const unzipped = unzipSync(new Uint8Array(result.blobs[0]));
    const names = Object.keys(unzipped);
    expect(names.length).toBe(4);
    for (const name of names) {
      const buf = unzipped[name].buffer.slice(
        unzipped[name].byteOffset,
        unzipped[name].byteOffset + unzipped[name].byteLength
      ) as ArrayBuffer;
      expect(await getPageCount(buf)).toBe(5);
    }
  });

  it('bursts all pages into a zip', async () => {
    const pdf = await createTestPdf(5);

    const result = await splitPdf(pdf, 'burst', {}, noop);

    expect(result.isZip).toBe(true);
    const unzipped = unzipSync(new Uint8Array(result.blobs[0]));
    expect(Object.keys(unzipped).length).toBe(5);
    expect(Object.keys(unzipped)).toContain('page-1.pdf');
  });

  it('throws on out of bounds ranges', async () => {
    const pdf = await createTestPdf(10);

    await expect(
      splitPdf(pdf, 'range', { ranges: [[0, 15]] }, noop)
    ).rejects.toBeInstanceOf(PdfEngineError);
  });

  it('throws when ranges are empty', async () => {
    const pdf = await createTestPdf(10);

    await expect(
      splitPdf(pdf, 'range', { ranges: [] }, noop)
    ).rejects.toMatchObject({ code: 'RANGE_MALFORMED' });
  });
});
