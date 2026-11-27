import { PDFDocument, degrees, rgb, type PDFImage, type PDFPage } from 'pdf-lib';
import { PdfEngineError } from '@/core/pdf/engine';
import type { ToolInputFile } from '@/core/pdf/types';

export function invalid(message: string): never {
  throw new PdfEngineError('INVALID_INPUT', message);
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export function safeStem(name: string): string {
  return (
    (name || 'document')
      .replace(/\.[^.]+$/, '')
      .replace(/[^\p{L}\p{N}_. -]/gu, '-') || 'document'
  );
}

/** Keep the characters the standard PDF fonts can draw. */
export function cleanText(value: string): string {
  return String(value)
    .normalize('NFKC')
    .replace(/[^\x20-\x7e\xa0-\xff\n]/g, '?');
}

export function n(values: Record<string, string>, key: string, fallback = 0): number {
  const raw = values[key];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Port of the original `indices()`: blank means all pages. */
export function indices(value: string | undefined, count: number, preserveOrder = false): number[] {
  const input = (value ?? '').trim();
  if (!input) return Array.from({ length: count }, (_, i) => i);

  const pages = input.split(',').flatMap((part) => {
    const match = part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!match) invalid('Enter page numbers or ranges, for example 2-4, 8.');
    const from = Number(match[1]);
    const to = Number(match[2] ?? match[1]);
    if (from < 1 || from > to || to > count) {
      invalid(`Page ranges must be within 1-${count}.`);
    }
    return Array.from({ length: to - from + 1 }, (_, i) => from + i - 1);
  });

  return preserveOrder ? pages : [...new Set(pages)].sort((a, b) => a - b);
}

export function pageAt(doc: PDFDocument, input: string | undefined): PDFPage {
  const page = Number(input);
  const count = doc.getPageCount();
  if (!Number.isInteger(page) || page < 1 || page > count) {
    invalid(`Enter a page number from 1 to ${count}.`);
  }
  return doc.getPage(page - 1);
}

export function color(value: string | undefined) {
  const parsed = parseInt((value || '#151528').slice(1), 16);
  if (!Number.isFinite(parsed)) return rgb(0.08, 0.08, 0.16);
  return rgb(((parsed >> 16) & 255) / 255, ((parsed >> 8) & 255) / 255, (parsed & 255) / 255);
}

export function locationFor(page: PDFPage, value: string | undefined, width: number, size: number) {
  const box = page.getCropBox();
  const position = value || 'bottom-center';
  const x = position.endsWith('left')
    ? 18
    : position.endsWith('right')
      ? box.width - width - 18
      : (box.width - width) / 2;
  const y = position.startsWith('top') ? box.height - size - 18 : 18;
  return { x: box.x + Math.max(0, x), y: box.y + Math.max(0, y) };
}

export async function imageIn(doc: PDFDocument, file: ToolInputFile | undefined): Promise<PDFImage> {
  if (!file) invalid('Choose a PNG or JPEG image.');
  const bytes = file.data;
  try {
    if (bytes.byteLength > 4) {
      const head = new Uint8Array(bytes, 0, 4);
      if (head[0] === 137 && head[1] === 80 && head[2] === 78 && head[3] === 71) {
        return await doc.embedPng(bytes);
      }
    }
    return await doc.embedJpg(bytes);
  } catch {
    invalid('The image could not be read. Choose a valid PNG or JPEG file.');
  }
}

export function rotation(value: number): ReturnType<typeof degrees> {
  return degrees(((value % 360) + 360) % 360);
}

/** Force pdf-lib to load bytes as a document with a useful error message. */
export async function loadPdf(data: ArrayBuffer): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(data);
  } catch {
    invalid('Unsupported file. Please select a valid PDF document.');
  }
}
