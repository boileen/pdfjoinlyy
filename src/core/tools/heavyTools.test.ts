import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodePDFRawStream, PDFArray, PDFDocument, PDFRawStream } from 'pdf-lib';
import { ocrPdf, qpdfTransform } from './heavyTools';

function allContentStreams(doc: PDFDocument, pageIndex: number): string {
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

const mocks = vi.hoisted(() => ({
  openPreview: vi.fn(async () => ({ numPages: 1 })),
  canvasFor: vi.fn(async () => ({
    canvas: { width: 400, height: 400 } as unknown as HTMLCanvasElement,
    original: { width: 200, height: 200 },
    viewport: {
      scale: 2,
      convertToPdfPoint: (x: number, y: number) => [x, y] as [number, number],
    },
  })),
}));

vi.mock('./renderHelpers', () => ({
  openPreview: mocks.openPreview,
  canvasFor: mocks.canvasFor,
}));

function buffer(): ArrayBuffer {
  return new ArrayBuffer(64);
}

describe('qpdfTransform', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes runner options and args, then tears down the worker', async () => {
    const output = new Uint8Array([37, 80, 68, 70, 45]);
    const createQpdfRunner = vi.fn(async () => ({
      runOne: vi.fn(async () => output),
      destroy: vi.fn(async () => {}),
    }));
    const loader = vi.fn(async () => ({ createQpdfRunner }));
    const onProgress = vi.fn();
    const args = ['--encrypt', 'secret', 'secret', '256', '--', 'input.pdf', 'output.pdf'];

    const result = await qpdfTransform(buffer(), args, 'Encryption failed.', onProgress, () => false, loader);

    expect(result).toBe(output);
    expect(createQpdfRunner).toHaveBeenCalledWith({
      assetBaseUrl: '/vendor/qpdf/vendor/qpdf/',
      timeoutMs: 120000,
    });
    const runner = await createQpdfRunner.mock.results[0].value;
    expect(runner.runOne).toHaveBeenCalledWith({
      input: expect.any(Uint8Array),
      inputName: 'input.pdf',
      outputName: 'output.pdf',
      args,
    });
    expect(runner.destroy).toHaveBeenCalled();
    expect(onProgress).toHaveBeenCalledWith(25, 'processing');
  });

  it('reports failure and still destroys the worker', async () => {
    const destroy = vi.fn(async () => {});
    const loader = vi.fn(async () => ({
      createQpdfRunner: vi.fn(async () => ({
        runOne: vi.fn(async () => {
          throw new Error('qpdf failed');
        }),
        destroy,
      })),
    }));

    await expect(
      qpdfTransform(buffer(), ['input.pdf', 'output.pdf'], 'Repair failed.', () => {}, () => false, loader)
    ).rejects.toMatchObject({ code: 'INVALID_INPUT', message: 'Repair failed.' });
    expect(destroy).toHaveBeenCalled();
  });

  it('honours cancellation before loading the engine', async () => {
    const loader = vi.fn(async () => ({ createQpdfRunner: vi.fn() }));
    await expect(
      qpdfTransform(buffer(), [], 'Failed.', () => {}, () => true, loader)
    ).rejects.toMatchObject({ code: 'WORKER_CANCELLED' });
    expect(loader).not.toHaveBeenCalled();
  });
});

describe('ocrPdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('adds an invisible searchable text layer over recognised words', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([200, 200]);
    const source = await doc.save();
    const data = source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength) as ArrayBuffer;

    const recognize = vi.fn(async () => ({
      data: {
        blocks: [
          {
            paragraphs: [
              {
                lines: [
                  {
                    words: [
                      { text: 'HELLO', bbox: { x0: 10, y0: 5, x1: 70, y1: 25 } },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    }));
    const terminate = vi.fn(async () => {});
    const createWorker = vi.fn(async () => ({ recognize, terminate }));
    const loader = vi.fn(async () => ({ default: { createWorker } }));
    const onProgress = vi.fn();

    const bytes = await ocrPdf(data, { pages: '1' }, onProgress, () => false, loader);

    expect(createWorker).toHaveBeenCalledWith('eng', 1, {
      workerPath: '/vendor/ocr/worker.min.js',
      corePath: '/vendor/ocr/tesseract-core-lstm.wasm.js',
      langPath: '/vendor/ocr',
      cacheMethod: 'none',
    });
    expect(recognize).toHaveBeenCalledTimes(1);
    expect(terminate).toHaveBeenCalled();
    expect(onProgress).toHaveBeenCalledWith(92, 'saving');

    const result = await PDFDocument.load(bytes);
    expect(result.getPageCount()).toBe(1);
    // pdf-lib writes text as a hex string in the content stream.
    expect(allContentStreams(result, 0)).toContain(Buffer.from('HELLO ').toString('hex').toUpperCase());
  });

  it('restricts OCR to the requested pages', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([200, 200]);
    doc.addPage([200, 200]);
    const source = await doc.save();
    const data = source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength) as ArrayBuffer;
    mocks.openPreview.mockResolvedValueOnce({ numPages: 2 });

    const recognize = vi.fn(async () => ({ data: { blocks: [] } }));
    const loader = vi.fn(async () => ({
      default: {
        createWorker: vi.fn(async () => ({ recognize, terminate: vi.fn(async () => {}) })),
      },
    }));

    await ocrPdf(data, { pages: '2' }, () => {}, () => false, loader);
    expect(recognize).toHaveBeenCalledTimes(1);
    expect(mocks.canvasFor).toHaveBeenCalledWith(expect.anything(), 1, 2);
  });
});
