import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

// Reuse one document per File handle. A 300-page split grid must not re-read
// and re-parse the PDF for every thumbnail.
const documentCache = new WeakMap<File, Promise<PDFDocumentProxy>>();

function loadDocument(file: File): Promise<PDFDocumentProxy> {
  let doc = documentCache.get(file);
  if (!doc) {
    doc = file.arrayBuffer().then((data) => pdfjsLib.getDocument({ data }).promise);
    documentCache.set(file, doc);
  }
  return doc;
}

export async function getPdfPageCount(file: File): Promise<number> {
  const pdf = await loadDocument(file);
  return pdf.numPages;
}

export async function renderPageThumbnail(
  file: File,
  pageNumber: number,
  canvas: HTMLCanvasElement
): Promise<void> {
  const pdf = await loadDocument(file);
  const page = await pdf.getPage(pageNumber);

  const viewport = page.getViewport({ scale: 0.5 });
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const task = page.render({
    canvas,
    canvasContext: canvas.getContext('2d')!,
    viewport,
  });
  await task.promise;
}
