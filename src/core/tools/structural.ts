/**
 * Slice A — structural PDF tools ported from the original PDFJoinly operations.
 * All work happens on ArrayBuffers inside the worker via pdf-lib.
 */

import {
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
  PDFDocument,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import { zipSync } from 'fflate';
import {
  cleanText,
  color,
  imageIn,
  indices,
  invalid,
  loadPdf,
  locationFor,
  n,
  pageAt,
  rotation,
  safeStem,
  toArrayBuffer,
} from './helpers';
import type {
  ToolCancelledCheck,
  ToolHandler,
  ToolJobInput,
  ToolJobOutput,
  ToolProgressCallback,
} from './processTool';

function single(name: string, bytes: Uint8Array, isZip = false): ToolJobOutput {
  return { blobs: [toArrayBuffer(bytes)], blobNames: [name], isZip };
}

function checkCancelled(isCancelled: ToolCancelledCheck) {
  if (isCancelled()) invalid('Operation cancelled.');
}

async function removeOrOrganize(
  input: ToolJobInput,
  id: 'remove' | 'organize',
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const source = input.files[0];
  if (!source) invalid('Choose a PDF file.');

  const doc = await loadPdf(source.data);
  onProgress(20, 'loading');
  const picked = indices(input.values.pages, doc.getPageCount(), id === 'organize');
  const keep =
    id === 'organize' ? picked : doc.getPageIndices().filter((index) => !picked.includes(index));
  if (keep.length === 0) invalid('Keep at least one page in the output PDF.');

  checkCancelled(isCancelled);
  onProgress(55, 'copying');
  const output = await PDFDocument.create();
  const copied = await output.copyPages(doc, keep);
  copied.forEach((page) => output.addPage(page));

  onProgress(90, 'saving');
  return single(`${safeStem(source.name)}-${id}.pdf`, await output.save());
}

async function editPages(
  doc: PDFDocument,
  id: 'rotate' | 'number' | 'watermark' | 'crop',
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
) {
  const values = input.values;
  const order = indices(values.pages, doc.getPageCount());
  const font =
    id === 'number' || id === 'watermark' ? await doc.embedFont(StandardFonts.HelveticaBold) : null;
  const watermarkImage =
    id === 'watermark' && input.fieldFiles.image
      ? await imageIn(doc, input.fieldFiles.image)
      : null;

  for (const [offset, pageIndex] of order.entries()) {
    checkCancelled(isCancelled);
    const page = doc.getPage(pageIndex);
    const box = page.getCropBox();

    if (id === 'rotate') {
      page.setRotation(rotation(n(values, 'angle')));
    }

    if (id === 'crop') {
      const width = box.width - n(values, 'left') - n(values, 'right');
      const height = box.height - n(values, 'top') - n(values, 'bottom');
      if (width <= 0 || height <= 0) {
        invalid(`The crop margins are larger than page ${pageIndex + 1}.`);
      }
      page.setCropBox(box.x + n(values, 'left'), box.y + n(values, 'bottom'), width, height);
    }

    if (id === 'number' && font) {
      const size = Math.max(1, n(values, 'size', 12));
      const label = cleanText(String(n(values, 'start', 1) + offset));
      page.drawText(label, {
        ...locationFor(page, values.position, font.widthOfTextAtSize(label, size), size),
        size,
        font,
      });
    }

    if (watermarkImage) {
      const scaled = watermarkImage.scaleToFit(box.width * 0.65, box.height * 0.5);
      page.drawImage(watermarkImage, {
        x: box.x + (box.width - scaled.width) / 2,
        y: box.y + (box.height - scaled.height) / 2,
        ...scaled,
        opacity: Math.max(0, Math.min(1, n(values, 'opacity', 25) / 100)),
      });
    } else if (id === 'watermark' && font && values.text?.trim()) {
      const label = cleanText(values.text);
      const size = Math.min(
        Math.max(1, n(values, 'size', 32)),
        (box.width * 0.76) / Math.max(font.widthOfTextAtSize(label, 1), 0.001)
      );
      page.drawText(label, {
        x: box.x + (box.width - font.widthOfTextAtSize(label, size)) / 2,
        y: box.y + (box.height - size) / 2,
        font,
        size,
        opacity: Math.max(0, Math.min(1, n(values, 'opacity', 25) / 100)),
        color: rgb(0.26, 0.24, 0.32),
      });
    }

    onProgress(20 + ((offset + 1) / order.length) * 60, 'processing');
  }
}

async function annotate(doc: PDFDocument, id: 'edit' | 'sign', input: ToolJobInput) {
  const values = input.values;
  const page = pageAt(doc, values.page);
  const box = page.getCropBox();
  const x = box.x + n(values, 'x');
  const y = box.y + box.height - n(values, 'y');
  const width = n(values, 'width', 160);
  const height = n(values, 'height', id === 'sign' ? 60 : 45);
  const ink = color(values.color);

  if (id === 'sign') {
    if (input.fieldFiles.image) {
      const image = await imageIn(doc, input.fieldFiles.image);
      const scaled = image.scaleToFit(width, height);
      page.drawImage(image, { x, y: y - scaled.height, ...scaled });
      return;
    }
    const text = cleanText(values.text ?? '');
    if (!text.trim()) invalid('Enter signature text or choose a signature image.');
    const size = Math.max(1, n(values, 'size', id === 'sign' ? 24 : 24));
    const font = await doc.embedFont(StandardFonts.TimesRomanItalic);
    page.drawText(text, { x, y: y - size, size, font, color: ink });
    return;
  }

  switch (values.annotation) {
    case 'image': {
      const image = await imageIn(doc, input.fieldFiles.image);
      const scaled = image.scaleToFit(width, height);
      page.drawImage(image, { x, y: y - scaled.height, ...scaled });
      break;
    }
    case 'box':
      page.drawRectangle({
        x,
        y: y - height,
        width,
        height,
        borderWidth: 2,
        borderColor: ink,
      });
      break;
    case 'path': {
      const points = (values.text ?? '')
        .trim()
        .split(/\s+/)
        .map((pair) => pair.split(',').map(Number));
      if (
        points.length < 2 ||
        points.some((point) => point.length !== 2 || point.some((value) => !Number.isFinite(value)))
      ) {
        invalid('Enter at least two x,y pairs separated by spaces, for example 0,0 30,20 80,0.');
      }
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1];
        const [bx, by] = points[i];
        page.drawLine({
          start: { x: x + ax, y: y - ay },
          end: { x: x + bx, y: y - by },
          color: ink,
          thickness: 2,
        });
      }
      break;
    }
    default: {
      const text = cleanText(values.text ?? '');
      if (!text.trim()) invalid('Enter text or choose an image.');
      const size = Math.max(1, n(values, 'size', 24));
      const font = await doc.embedFont(StandardFonts.Helvetica);
      page.drawText(text, { x, y: y - size, size, font, color: ink });
    }
  }
}

async function applyForms(doc: PDFDocument, input: ToolJobInput) {
  const values = input.values;
  const form = doc.getForm();

  if ((values.formMode ?? 'fill') === 'fill') {
    const raw = (values.values ?? '').trim();
    if (!raw) invalid('Enter a JSON object of field names and values.');
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      invalid('Enter valid JSON for the field values.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      invalid('Enter field values as a JSON object.');
    }

    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      const field = form.getField(name);
      if (field instanceof PDFTextField) field.setText(String(value));
      else if (field instanceof PDFCheckBox) {
        if (typeof value !== 'boolean') invalid(`Use true or false for checkbox ${name}.`);
        if (value) field.check();
        else field.uncheck();
      } else if (
        field instanceof PDFDropdown ||
        field instanceof PDFOptionList ||
        field instanceof PDFRadioGroup
      ) {
        field.select(String(value));
      } else {
        invalid(`The field ${name} has an unsupported type.`);
      }
    }
    return;
  }

  const name = values.name?.trim();
  if (!name) invalid('Enter a unique field name.');
  const page = pageAt(doc, values.page);
  const box = page.getCropBox();
  const mode = values.formMode;
  let field: PDFTextField | PDFCheckBox | PDFDropdown;

  if (mode === 'check') {
    field = form.createCheckBox(name);
  } else if (mode === 'choice') {
    const dropdown = form.createDropdown(name);
    const choices = (values.values ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    if (choices.length === 0) invalid('Enter at least one dropdown choice.');
    dropdown.addOptions(choices);
    field = dropdown;
  } else {
    field = form.createTextField(name);
  }

  field.addToPage(page, {
    x: box.x + n(values, 'x'),
    y: box.y + box.height - n(values, 'y') - 25,
    width: mode === 'check' ? 20 : 150,
    height: 22,
  });
}

async function rotate(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  if (input.files.length === 0) invalid('Choose a PDF file.');

  const names: string[] = [];
  const outputs: Uint8Array[] = [];

  for (const [index, file] of input.files.entries()) {
    checkCancelled(isCancelled);
    const doc = await loadPdf(file.data);
    onProgress(10 + (index / input.files.length) * 60, 'loading');
    await editPages(doc, 'rotate', { ...input, files: [file] }, onProgress, isCancelled);
    const bytes = await doc.save();

    if (input.files.length === 1) {
      return single(`${safeStem(file.name)}-rotate.pdf`, bytes);
    }
    names.push(`${safeStem(file.name)}-rotated.pdf`);
    outputs.push(bytes);
  }

  onProgress(85, 'zipping');
  const archive: Record<string, Uint8Array> = {};
  names.forEach((name, index) => {
    archive[name] = outputs[index];
  });
  return single('rotated-pdfs.zip', zipSync(archive, { level: 0 }), true);
}

async function simpleEdit(
  id: 'number' | 'watermark' | 'crop' | 'edit' | 'forms' | 'sign',
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const source = input.files[0];
  if (!source) invalid('Choose a PDF file.');

  const doc = await loadPdf(source.data);
  onProgress(20, 'loading');

  if (id === 'forms') await applyForms(doc, input);
  else if (id === 'edit' || id === 'sign') await annotate(doc, id, input);
  else await editPages(doc, id, input, onProgress, isCancelled);

  checkCancelled(isCancelled);
  onProgress(90, 'saving');
  return single(`${safeStem(source.name)}-${id}.pdf`, await doc.save());
}

/**
 * Slice E — the original app's composite edit: relative rotation, page numbers
 * and a text watermark in one pass. The workflow form has no page/size fields,
 * so it uses every page with the same defaults as the individual tools.
 */
async function workflow(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  const source = input.files[0];
  if (!source) invalid('Choose a PDF file.');

  const doc = await loadPdf(source.data);
  onProgress(20, 'loading');

  const values = input.values;
  const angle = n(values, 'angle');
  const addNumbers = values.numbers === 'yes';
  const mark = values.text?.trim() ? cleanText(values.text) : '';
  const font = addNumbers || mark ? await doc.embedFont(StandardFonts.HelveticaBold) : null;
  const order = doc.getPageIndices();

  for (const [offset, pageIndex] of order.entries()) {
    checkCancelled(isCancelled);
    const page = doc.getPage(pageIndex);
    const box = page.getCropBox();

    // Relative to the page's existing rotation, unlike the standalone Rotate tool.
    page.setRotation(rotation(page.getRotation().angle + angle));

    if (addNumbers && font) {
      const size = Math.max(1, n(values, 'size', 12));
      const label = String(n(values, 'start', 1) + offset);
      page.drawText(label, {
        ...locationFor(page, 'bottom-center', font.widthOfTextAtSize(label, size), size),
        size,
        font,
      });
    }

    if (mark && font) {
      const size = Math.min(
        Math.max(1, n(values, 'size', 32)),
        (box.width * 0.76) / Math.max(font.widthOfTextAtSize(mark, 1), 0.001)
      );
      page.drawText(mark, {
        x: box.x + (box.width - font.widthOfTextAtSize(mark, size)) / 2,
        y: box.y + (box.height - size) / 2,
        font,
        size,
        opacity: Math.max(0, Math.min(1, n(values, 'opacity', 25) / 100)),
        color: rgb(0.26, 0.24, 0.32),
      });
    }

    onProgress(20 + ((offset + 1) / order.length) * 60, 'processing');
  }

  checkCancelled(isCancelled);
  onProgress(90, 'saving');
  return single(`${safeStem(source.name)}-workflow.pdf`, await doc.save());
}

export const STRUCTURAL_HANDLERS: Record<string, ToolHandler> = {
  remove: (input, onProgress, isCancelled) =>
    removeOrOrganize(input, 'remove', onProgress, isCancelled),
  organize: (input, onProgress, isCancelled) =>
    removeOrOrganize(input, 'organize', onProgress, isCancelled),
  rotate,
  number: (input, onProgress, isCancelled) =>
    simpleEdit('number', input, onProgress, isCancelled),
  watermark: (input, onProgress, isCancelled) =>
    simpleEdit('watermark', input, onProgress, isCancelled),
  crop: (input, onProgress, isCancelled) => simpleEdit('crop', input, onProgress, isCancelled),
  edit: (input, onProgress, isCancelled) => simpleEdit('edit', input, onProgress, isCancelled),
  forms: (input, onProgress, isCancelled) => simpleEdit('forms', input, onProgress, isCancelled),
  sign: (input, onProgress, isCancelled) => simpleEdit('sign', input, onProgress, isCancelled),
  workflow,
};
