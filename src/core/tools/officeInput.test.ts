import { PDFDocument } from 'pdf-lib';
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { htmlToText, imagesToPdf, slidesToSections, textToPdf } from './officeInput';
import type { ToolInputFile } from '@/core/pdf/types';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64'
);

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function imageFile(name: string): ToolInputFile {
  return { name, data: toArrayBuffer(new Uint8Array(PNG)) };
}

describe('textToPdf', () => {
  it('wraps long text into a single paginated PDF', async () => {
    const bytes = await textToPdf([`Word ${'x'.repeat(300)}`, 'Second section']);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
  });

  it('starts a fresh page for each section when asked', async () => {
    const bytes = await textToPdf(['One', 'Two', 'Three'], true);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(3);
  });
});

describe('htmlToText', () => {
  it('removes scripts and keeps readable block text', () => {
    const value = htmlToText(
      '<html><head><style>p{color:red}</style><script>alert(1)</script></head>' +
        '<body><p>Hello &amp; welcome</p><h2>Title</h2></body></html>'
    );
    expect(value).toContain('Hello & welcome');
    expect(value).toContain('Title');
    expect(value).not.toContain('alert');
    expect(value).not.toContain('color:red');
  });
});

describe('slidesToSections', () => {
  it('sorts slide XML numerically and extracts text', async () => {
    const slide = (text: string) =>
      `<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
      `<a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:sld>`;
    const encode = new TextEncoder();
    const archive = zipSync({
      'ppt/slides/slide2.xml': encode.encode(slide('Second slide')),
      'ppt/slides/slide1.xml': encode.encode(slide('First slide')),
      'ppt/slides/_rels/slide1.xml.rels': encode.encode('ignored'),
    });

    expect(await slidesToSections(archive)).toEqual(['First slide', 'Second slide']);
  });
});

describe('imagesToPdf', () => {
  it('embeds images in order onto fixed-size pages', async () => {
    const bytes = await imagesToPdf([imageFile('a.png'), imageFile('b.png')], {
      size: 'a4',
      orientation: 'portrait',
      margin: '10',
    });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getWidth()).toBeCloseTo(595.28);
  });

  it('swaps A4 dimensions for landscape', async () => {
    const bytes = await imagesToPdf([imageFile('a.png')], {
      size: 'a4',
      orientation: 'landscape',
    });
    const page = (await PDFDocument.load(bytes)).getPage(0);
    expect(page.getWidth()).toBeCloseTo(841.89);
    expect(page.getHeight()).toBeCloseTo(595.28);
  });
});
