/** Slice C helpers: turn images, Office text and HTML into text-based PDFs. */

import { PDFDocument, StandardFonts, type PDFPage } from 'pdf-lib';
import { unzipSync } from 'fflate';
import { cleanText, imageIn, invalid, n } from './helpers';
import type { ToolInputFile } from '@/core/pdf/types';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

/** Mirror the original app: wrap lines at ~500pt using Helvetica. */
export async function textToPdf(sections: string[], onePageEach = false): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page: PDFPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = 790;

  const newPage = () => {
    page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = 790;
  };

  for (const [sectionIndex, section] of sections.entries()) {
    if (sectionIndex && onePageEach) newPage();

    for (const raw of cleanText(section).split('\n')) {
      let line = '';
      const write = () => {
        if (y < 48) newPage();
        if (line) page.drawText(line, { x: 45, y, font, size: 11 });
        y -= 15;
      };

      const words = raw.split(/\s+/).flatMap((word) => word.match(/.{1,67}/g) ?? ['']);
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (line && font.widthOfTextAtSize(next, 11) > 500) {
          write();
          line = word;
        } else {
          line = next;
        }
      }
      write();
    }

    if (!onePageEach) y -= 12;
  }

  return doc.save();
}

export async function imagesToPdf(
  files: ToolInputFile[],
  values: Record<string, string>
): Promise<Uint8Array> {
  if (files.length === 0) invalid('Choose at least one PNG or JPEG image.');

  const doc = await PDFDocument.create();
  const sizes: Record<string, [number, number]> = {
    a4: [595.28, 841.89],
    letter: [612, 792],
  };
  const margin = Math.max(0, n(values, 'margin'));

  for (const file of files) {
    const image = await imageIn(doc, file);
    let [width, height] = sizes[values.size ?? ''] ?? [
      image.width + margin * 2,
      image.height + margin * 2,
    ];
    if (
      (values.orientation === 'landscape' && width < height) ||
      (values.orientation === 'portrait' && width > height)
    ) {
      [width, height] = [height, width];
    }

    const page = doc.addPage([width, height]);
    const availableWidth = Math.max(1, width - margin * 2);
    const availableHeight = Math.max(1, height - margin * 2);
    const size = image.scaleToFit(availableWidth, availableHeight);
    page.drawImage(image, {
      x: (width - size.width) / 2,
      y: (height - size.height) / 2,
      ...size,
    });
  }

  return doc.save();
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Strip scripts/styles and turn block ends into newlines. */
export function htmlToText(html: string): string {
  if (typeof document !== 'undefined' && typeof DOMParser !== 'undefined') {
    const template = document.createElement('template');
    template.innerHTML = html;
    const fragment = template.content;
    fragment
      .querySelectorAll('script,style,iframe,object,embed,link,template,noscript')
      .forEach((element) => element.remove());
    fragment.querySelectorAll('p,div,section,li,h1,h2,h3,h4,tr,br').forEach((element) => {
      element.append('\n');
    });
    return fragment.textContent?.trim() ?? '';
  }

  // Node tests and server rendering: a deliberately small, safe fallback.
  return decodeEntities(
    html
      .replace(
        /<(script|style|iframe|object|embed|link|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,
        ''
      )
      .replace(/<\/?(p|div|section|li|h1|h2|h3|h4|tr|br)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  ).trim();
}

function slideParagraphs(xml: string): string[] {
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(xml, 'text/xml');
    return [...parsed.getElementsByTagNameNS('*', 'p')].map((paragraph) =>
      [...paragraph.getElementsByTagNameNS('*', 't')]
        .map((text) => text.textContent ?? '')
        .join('')
    );
  }

  return [...xml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)].map((paragraph) =>
    [...paragraph[1].matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)]
      .map((text) => decodeEntities(text[1]))
      .join('')
  );
}

export async function slidesToSections(data: Uint8Array): Promise<string[]> {
  const entries = unzipSync(data, {
    filter: (file) => /^ppt\/slides\/slide\d+\.xml$/.test(file.name),
  });
  const names = Object.keys(entries).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  return names.map((name) => {
    const xml = new TextDecoder().decode(entries[name]);
    return slideParagraphs(xml)
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n');
  });
}
