import { decodePDFRawStream, degrees, PDFArray, PDFDocument, PDFRawStream } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { processTool } from './processTool';
import { toArrayBuffer } from './helpers';

async function samplePdf(pages = 3): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([400, 600]);
  return toArrayBuffer(await doc.save());
}

async function run(
  toolId: string,
  values: Record<string, string>,
  files?: Array<{ name: string; data: ArrayBuffer }>,
  fieldFiles: Record<string, { name: string; data: ArrayBuffer }> = {}
) {
  return processTool({ toolId, values, files: files ?? [], fieldFiles }, () => {});
}

async function outputDoc(result: Awaited<ReturnType<typeof run>>): Promise<PDFDocument> {
  return PDFDocument.load(result.blobs[0]);
}

/** Decode every page content stream so drawn text can be asserted. */
function pageText(doc: PDFDocument, pageIndex: number): string {
  const contents = doc.getPage(pageIndex).node.Contents();
  if (!contents) return '';
  const decode = (value: unknown) =>
    value instanceof PDFRawStream ? new TextDecoder().decode(decodePDFRawStream(value).decode()) : '';
  const value = doc.context.lookup(contents);
  if (value instanceof PDFArray) {
    return Array.from({ length: value.size() }, (_, index) => decode(value.lookup(index))).join('\n');
  }
  return decode(value);
}

describe('Slice A — structural tools', () => {
  it('removes selected pages', async () => {
    const file = { name: 'report.pdf', data: await samplePdf() };
    const result = await run('remove', { pages: '2' }, [file]);
    expect(result.blobNames[0]).toBe('report-remove.pdf');
    expect((await outputDoc(result)).getPageCount()).toBe(2);
  });

  it('reorders and duplicates pages for Organize PDF', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(4) };
    const result = await run('organize', { pages: '4, 1-2, 4' }, [file]);
    expect((await outputDoc(result)).getPageCount()).toBe(4);
  });

  it('rotates a page', async () => {
    const file = { name: 'report.pdf', data: await samplePdf() };
    const result = await run(
      'rotate',
      { pages: '1', angle: '90' },
      [file]
    );
    const doc = await outputDoc(result);
    expect(doc.getPage(0).getRotation().angle).toBe(90);
    expect(doc.getPage(1).getRotation().angle).toBe(0);
  });

  it('packages multiple rotated PDFs as a ZIP', async () => {
    const files = [
      { name: 'a.pdf', data: await samplePdf(1) },
      { name: 'b.pdf', data: await samplePdf(1) },
    ];
    const result = await run('rotate', { pages: '', angle: '180' }, files);
    expect(result.blobNames[0]).toBe('rotated-pdfs.zip');
    expect(result.isZip).toBe(true);
    expect(new TextDecoder().decode(new Uint8Array(result.blobs[0]).slice(0, 2))).toBe('PK');
  });

  it('crops selected pages', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(1) };
    const result = await run(
      'crop',
      { pages: '1', left: '10', top: '20', right: '30', bottom: '40' },
      [file]
    );
    const box = (await outputDoc(result)).getPage(0).getCropBox();
    expect(box.width).toBeCloseTo(360);
    expect(box.height).toBeCloseTo(540);
  });

  it('stamps page numbers and watermarks', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(2) };
    const numbered = await run(
      'number',
      { pages: '', position: 'bottom-center', start: '5', size: '12' },
      [file]
    );
    expect((await outputDoc(numbered)).getPageCount()).toBe(2);

    const watermarked = await run(
      'watermark',
      { pages: '1', text: 'DRAFT', size: '32', opacity: '25' },
      [file]
    );
    expect((await outputDoc(watermarked)).getPageCount()).toBe(2);
  });

  it('places an edit annotation and a typed signature', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(1) };
    const edit = await run(
      'edit',
      { page: '1', annotation: 'box', x: '20', y: '20', width: '100', height: '40' },
      [file]
    );
    expect((await outputDoc(edit)).getPageCount()).toBe(1);

    const signed = await run(
      'sign',
      { page: '1', text: 'A. User', x: '30', y: '40' },
      [file]
    );
    expect((await outputDoc(signed)).getPageCount()).toBe(1);
  });

  it('adds a form field and fills an existing one', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(1) };
    const added = await run(
      'forms',
      { formMode: 'text', name: 'Full name', page: '1', x: '36', y: '36' },
      [file]
    );
    const withField = await outputDoc(added);
    expect(withField.getForm().getFields()).toHaveLength(1);

    const filled = await run(
      'forms',
      { formMode: 'fill', values: JSON.stringify({ 'Full name': 'Ada' }) },
      [{ name: 'form.pdf', data: toArrayBuffer(await withField.save()) }]
    );
    const resultDoc = await outputDoc(filled);
    expect(resultDoc.getForm().getTextField('Full name').getText()).toBe('Ada');
  });

  it('reports invalid input instead of producing a broken PDF', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(2) };
    await expect(run('remove', { pages: '9' }, [file])).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
  });
});

describe('Slice E — workflow composition', () => {
  it('rotates relative to existing rotation and stamps numbers and a watermark', async () => {
    const doc = await PDFDocument.create();
    const first = doc.addPage([400, 600]);
    first.setRotation(degrees(90));
    doc.addPage([400, 600]);
    const file = { name: 'report.pdf', data: toArrayBuffer(await doc.save()) };

    const result = await run(
      'workflow',
      { angle: '90', numbers: 'yes', text: 'DRAFT' },
      [file]
    );
    expect(result.blobNames[0]).toBe('report-workflow.pdf');

    const output = await outputDoc(result);
    expect(output.getPageCount()).toBe(2);
    expect(output.getPage(0).getRotation().angle).toBe(180);
    expect(output.getPage(1).getRotation().angle).toBe(90);

    const hex = (value: string) => Buffer.from(value).toString('hex').toUpperCase();
    for (const index of [0, 1]) {
      expect(pageText(output, index)).toContain(hex(String(index + 1)));
      expect(pageText(output, index)).toContain(hex('DRAFT'));
    }
  });

  it('skips stamps when they are not requested', async () => {
    const file = { name: 'report.pdf', data: await samplePdf(1) };
    const result = await run(
      'workflow',
      { angle: '0', numbers: 'no', text: '   ' },
      [file]
    );
    const output = await outputDoc(result);
    expect(output.getPage(0).getRotation().angle).toBe(0);
    expect(pageText(output, 0)).toBe('');
  });

  it('requires a PDF file', async () => {
    await expect(run('workflow', { angle: '90', numbers: 'yes', text: '' })).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
  });
});
