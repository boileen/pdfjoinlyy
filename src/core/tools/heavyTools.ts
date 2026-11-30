/**
 * Slice D — heavy local engines.
 *
 * qpdf and Tesseract ship as vendored browser assets in `public/vendor/`. They
 * are loaded with native dynamic imports only when repair/unlock/protect/OCR
 * runs, so neither the initial bundle nor the worker pays for them.
 */

import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import { PdfEngineError } from '@/core/pdf/engine';
import { cleanText, indices, invalid } from './helpers';
import { canvasFor, openPreview } from './renderHelpers';
import type {
  ToolCancelledCheck,
  ToolProgressCallback,
} from './processTool';

interface QpdfRunner {
  runOne(options: {
    input: Uint8Array;
    inputName?: string;
    outputName?: string;
    args: string[];
  }): Promise<Uint8Array>;
  destroy(): Promise<void>;
}

interface QpdfModule {
  createQpdfRunner: (options: { assetBaseUrl: string; timeoutMs: number }) => Promise<QpdfRunner>;
}

/** Injectable so tests can exercise the engine without a browser/WASM worker. */
export type QpdfLoader = () => Promise<QpdfModule>;

/**
 * Vite rewrites dynamic imports in `src/` (adding `?import`), which public JS
 * files cannot serve. A plain module script outside the build pipeline avoids
 * that without eval or a server round-trip.
 */
function loadPublicModule<T>(scriptUrl: string, globalKey: string): Promise<T> {
  const scope = globalThis as unknown as Record<string, Promise<T> | undefined>;
  if (scope[globalKey]) return scope[globalKey] as Promise<T>;

  return new Promise<T>((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = scriptUrl;
    script.onload = () => {
      const pending = scope[globalKey];
      if (pending) resolve(pending);
      else reject(new Error(`The local engine at ${scriptUrl} did not initialise.`));
    };
    script.onerror = () => reject(new Error(`Could not load the local engine at ${scriptUrl}.`));
    document.head.appendChild(script);
  });
}

const defaultQpdfLoader: QpdfLoader = () =>
  loadPublicModule<QpdfModule>('/vendor/qpdf/loader.js', '__PDFJOINLY_QPDF__');

function checkCancelled(isCancelled: ToolCancelledCheck) {
  if (isCancelled()) throw new PdfEngineError('WORKER_CANCELLED', 'Operation cancelled.');
}

export async function qpdfTransform(
  data: ArrayBuffer,
  args: string[],
  failureMessage: string,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck,
  loader: QpdfLoader = defaultQpdfLoader
): Promise<Uint8Array> {
  onProgress(25, 'processing');
  checkCancelled(isCancelled);

  const qpdf = await loader();

  let runner: QpdfRunner | undefined;
  try {
    runner = await qpdf.createQpdfRunner({
      assetBaseUrl: '/vendor/qpdf/vendor/qpdf/',
      timeoutMs: 120000,
    });
    checkCancelled(isCancelled);
    return await runner.runOne({
      input: new Uint8Array(data.slice(0)),
      inputName: 'input.pdf',
      outputName: 'output.pdf',
      args,
    });
  } catch (err) {
    if (err instanceof PdfEngineError) throw err;
    throw new PdfEngineError('INVALID_INPUT', failureMessage);
  } finally {
    if (runner) {
      try {
        await runner.destroy();
      } catch {
        // The worker is no longer needed; a failed teardown is not fatal.
      }
    }
  }
}

interface RecognisedWord {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

interface RecognisedBlock {
  paragraphs?: Array<{
    lines?: Array<{ words?: RecognisedWord[] }>;
  }>;
}

interface TesseractWorker {
  recognize(
    image: HTMLCanvasElement,
    options: Record<string, never>,
    output: { blocks: boolean; text: boolean }
  ): Promise<{ data: { blocks?: RecognisedBlock[] } }>;
  terminate(): Promise<void>;
}

interface TesseractModule {
  default?: { createWorker: (...args: unknown[]) => Promise<TesseractWorker> };
}

export type TesseractLoader = () => Promise<TesseractModule>;

const defaultTesseractLoader: TesseractLoader = () =>
  loadPublicModule<TesseractModule>('/vendor/ocr/loader.js', '__PDFJOINLY_TESSERACT__');

export async function ocrPdf(
  data: ArrayBuffer,
  values: Record<string, string>,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck,
  loader: TesseractLoader = defaultTesseractLoader
): Promise<Uint8Array> {
  onProgress(10, 'loading');
  const Tesseract = (await loader()).default;
  if (!Tesseract) invalid('The OCR engine could not be loaded.');

  let worker: TesseractWorker | undefined;
  try {
    worker = await Tesseract.createWorker('eng', 1, {
      workerPath: '/vendor/ocr/worker.min.js',
      corePath: '/vendor/ocr/tesseract-core-lstm.wasm.js',
      langPath: '/vendor/ocr',
      cacheMethod: 'none',
    });
    checkCancelled(isCancelled);

    const output = await PDFDocument.load(data.slice(0));
    const font = await output.embedFont(StandardFonts.Helvetica);
    const preview = await openPreview(data);
    const order = indices(values.pages, preview.numPages);

    for (const [position, index] of order.entries()) {
      checkCancelled(isCancelled);
      const target = output.getPage(index);
      const { canvas, viewport } = await canvasFor(preview, index, 2);
      const { data: recognised } = await worker.recognize(canvas, {}, { blocks: true, text: false });

      for (const block of recognised.blocks ?? []) {
        for (const paragraph of block.paragraphs ?? []) {
          for (const line of paragraph.lines ?? []) {
            for (const word of line.words ?? []) {
              const value = cleanText(word.text).trim();
              if (!value) continue;
              const { x0, y0, x1, y1 } = word.bbox;
              const [x, y] = viewport.convertToPdfPoint(x0, y1);
              const height = Math.max(2, ((y1 - y0) * 0.8) / viewport.scale);
              const width = (x1 - x0) / viewport.scale;
              const perUnit = font.widthOfTextAtSize(value, 1);
              const size = Math.min(height, perUnit > 0 ? width / perUnit : height);
              target.drawText(`${value} `, {
                x,
                y,
                font,
                size: Math.max(1, size),
                opacity: 0,
                rotate: degrees(target.getRotation().angle),
              });
            }
          }
        }
      }

      canvas.width = canvas.height = 1;
      onProgress(10 + ((position + 1) / order.length) * 75, 'processing');
    }

    onProgress(92, 'saving');
    return await output.save();
  } catch (err) {
    if (err instanceof PdfEngineError) throw err;
    throw new PdfEngineError(
      'INVALID_INPUT',
      'OCR could not read this PDF. Try clearer pages or a higher-contrast scan.'
    );
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Ignore teardown failures; recognition has already finished.
      }
    }
  }
}
