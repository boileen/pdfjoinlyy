/**
 * Tool catalog — ported from the original PDFJoinly `catalog.mjs`.
 * Pure data: no React, no PDF libraries. This single list drives the directory,
 * the generic tool pages, and (in later phases) the processing dispatcher.
 */

export type FieldType = 'text' | 'number' | 'select' | 'textarea' | 'password' | 'file' | 'color';
export type ToolKind = 'flagship' | 'alias' | 'generic';

export interface ToolField {
  name: string;
  label: string;
  type: FieldType;
  value?: string | number;
  required?: boolean;
  min?: number;
  max?: number;
  choices?: ReadonlyArray<readonly [string, string]>;
  accept?: string;
  placeholder?: string;
}

export interface Tool {
  id: string;
  title: string;
  description: string;
  category: string;
  kind: ToolKind;
  icon: string;
  fields: readonly ToolField[];
  accept?: string;
  multiple: boolean;
  optional: boolean;
  capture: boolean;
  /** Destination for flagship pages and aliases. */
  route?: string;
}

export interface Category {
  id: string;
  name: string;
  tools: readonly Tool[];
}

// ---------------------------------------------------------------------------
// Field helpers (mirror the original catalog helpers)
// ---------------------------------------------------------------------------

const text = (name: string, label: string, value = '', required = true): ToolField => ({
  name,
  label,
  type: 'text',
  value,
  required,
});

const number = (name: string, label: string, value: number, min = 0, max = 100): ToolField => ({
  name,
  label,
  type: 'number',
  value,
  min,
  max,
  required: true,
});

const options = (
  name: string,
  label: string,
  choices: ReadonlyArray<readonly [string, string]>
): ToolField => ({ name, label, type: 'select', choices });

const long = (name: string, label: string): ToolField => ({
  name,
  label,
  type: 'textarea',
  required: true,
});

const password = (label: string): ToolField => ({
  name: 'password',
  label,
  type: 'password',
  required: true,
});

const range = text('pages', 'Pages or ranges (blank for all)', '', false);

const positions: ReadonlyArray<readonly [string, string]> = [
  ['bottom-center', 'Bottom center'],
  ['bottom-left', 'Bottom left'],
  ['bottom-right', 'Bottom right'],
  ['top-center', 'Top center'],
  ['top-left', 'Top left'],
  ['top-right', 'Top right'],
];

const languages: ReadonlyArray<readonly [string, string]> = [
  ['en', 'English'],
  ['es', 'Spanish'],
  ['fr', 'French'],
  ['de', 'German'],
  ['it', 'Italian'],
  ['pt', 'Portuguese'],
  ['nl', 'Dutch'],
];

// ---------------------------------------------------------------------------
// Icons (Material Symbols names)
// ---------------------------------------------------------------------------

const ICONS: Record<string, string> = {
  merge: 'call_merge',
  split: 'call_split',
  remove: 'delete',
  extract: 'file_export',
  organize: 'swap_vert',
  scan: 'document_scanner',
  compress: 'compress',
  repair: 'build',
  ocr: 'text_fields',
  image: 'image',
  'word-in': 'description',
  'slides-in': 'slideshow',
  'sheet-in': 'table_chart',
  html: 'code',
  jpg: 'image',
  'word-out': 'description',
  'slides-out': 'slideshow',
  'sheet-out': 'table_chart',
  pdfa: 'archive',
  rotate: 'rotate_right',
  number: '123',
  watermark: 'branding_watermark',
  crop: 'crop',
  edit: 'edit',
  forms: 'checklist',
  unlock: 'lock_open',
  protect: 'lock',
  sign: 'draw',
  redact: 'ink_eraser',
  compare: 'compare',
  summary: 'summarize',
  translate: 'translate',
  markdown: 'code',
  workflow: 'account_tree',
};

// ---------------------------------------------------------------------------
// Raw catalog — same 34 entries and settings as the original app
// ---------------------------------------------------------------------------

interface ToolSettings {
  fields?: readonly ToolField[];
  accept?: string;
  multiple?: boolean;
  optional?: boolean;
  capture?: boolean;
  route?: string;
  kind?: ToolKind;
}

type ToolTuple = readonly [id: string, title: string, description: string, settings?: ToolSettings];

const RAW_CATEGORIES: ReadonlyArray<readonly [string, ReadonlyArray<ToolTuple>]> = [
  [
    'Organize',
    [
      ['merge', 'Merge PDF', 'Combine and reorder PDF files.', { kind: 'flagship', route: '/merge-pdf' }],
      ['split', 'Split PDF', 'Split into ranges, individual files, or a selection.', { kind: 'flagship', route: '/split-pdf' }],
      ['remove', 'Remove pages', 'Delete selected pages from a PDF.', { fields: [text('pages', 'Pages to remove, e.g. 2-4, 8')] }],
      ['extract', 'Extract pages', 'Select pages with visual thumbnails.', { kind: 'alias', route: '/split-pdf' }],
      ['organize', 'Organize PDF', 'Enter a page order. Repeat a page to duplicate it or leave it out to remove it.', { fields: [text('pages', 'New page order, e.g. 4, 1-3, 4')] }],
      ['scan', 'Scan to PDF', 'Capture a document with your device camera or select an existing photo.', { accept: 'image/jpeg,image/png', capture: true, fields: [options('size', 'Page size', [['fit', 'Fit image'], ['a4', 'A4'], ['letter', 'US Letter']])] }],
    ],
  ],
  [
    'Optimize',
    [
      ['compress', 'Compress PDF', 'Optimize document streams or reduce image quality for a smaller file.', { fields: [options('quality', 'Quality', [['lossless', 'Lossless optimization'], ['balanced', 'Balanced (image-only output)'], ['small', 'Smallest (image-only output)']])] }],
      ['repair', 'Repair PDF', 'Rebuild the PDF structure when the contents can be recovered.'],
      ['ocr', 'OCR PDF', 'Add a searchable English text layer to scanned pages.', { fields: [range] }],
    ],
  ],
  [
    'Convert to PDF',
    [
      ['image', 'JPG to PDF', 'Turn JPEG or PNG images into one PDF in their selected order.', { accept: 'image/jpeg,image/png', multiple: true, fields: [options('size', 'Page size', [['fit', 'Fit images'], ['a4', 'A4'], ['letter', 'US Letter']]), options('orientation', 'Orientation', [['auto', 'Automatic'], ['portrait', 'Portrait'], ['landscape', 'Landscape']]), number('margin', 'Margin (points)', 18, 0, 100)] }],
      ['word-in', 'Word to PDF', 'Convert DOCX paragraphs to a text-based PDF.', { accept: '.docx' }],
      ['slides-in', 'PowerPoint to PDF', 'Create one PDF page per slide from PPTX text.', { accept: '.pptx' }],
      ['sheet-in', 'Excel to PDF', 'Create a text-based PDF from spreadsheet cell values.', { accept: '.xlsx,.xls,.csv,.ods' }],
      ['html', 'HTML to PDF', 'Convert the text of a local HTML file or pasted HTML into a PDF.', { accept: '.html,.htm', optional: true, fields: [{ ...long('html', 'Or paste HTML'), required: false }] }],
    ],
  ],
  [
    'Convert from PDF',
    [
      ['jpg', 'PDF to JPG', 'Render selected pages as JPEG images and download a ZIP.', { fields: [range, number('quality', 'JPEG quality (%)', 88, 20, 100)] }],
      ['word-out', 'PDF to Word', 'Export selectable text into an editable DOCX.', { fields: [range] }],
      ['slides-out', 'PDF to PowerPoint', 'Create a slide from each PDF page with an image of the original page.', { fields: [range] }],
      ['sheet-out', 'PDF to Excel', 'Export text lines and columns inferred from spacing into an XLSX workbook.', { fields: [range] }],
      ['pdfa', 'PDF to PDF/A', 'Create an image-based archival PDF. Text and links become part of the page image.'],
    ],
  ],
  [
    'Edit',
    [
      ['rotate', 'Rotate PDF', 'Rotate all pages or chosen pages in one or more PDFs.', { multiple: true, fields: [range, options('angle', 'Rotation', [['90', '90° clockwise'], ['180', '180°'], ['270', '90° counterclockwise']])] }],
      ['number', 'Add page numbers', 'Stamp sequential page numbers in the position you choose.', { fields: [range, options('position', 'Position', positions), number('start', 'First number', 1, 0, 99999), number('size', 'Font size', 12, 6, 72)] }],
      ['watermark', 'Add watermark', 'Stamp adjustable text over selected pages.', { fields: [range, text('text', 'Watermark text', 'CONFIDENTIAL'), number('size', 'Font size', 32, 6, 160), number('opacity', 'Opacity (%)', 25, 1, 100), { name: 'image', label: 'Optional PNG or JPEG watermark', type: 'file', accept: 'image/png,image/jpeg' }] }],
      ['crop', 'Crop PDF', 'Set crop margins in points for all or selected pages.', { fields: [range, ...['left', 'top', 'right', 'bottom'].map((side) => number(side, side[0].toUpperCase() + side.slice(1), 18, 0, 5000))] }],
      ['edit', 'Edit PDF', 'Place text, an image, a rectangle or a freehand path on a page.', { fields: [number('page', 'Page number', 1, 1, 999999), options('annotation', 'Annotation', [['text', 'Text'], ['image', 'Image'], ['box', 'Rectangle'], ['path', 'Freehand path']]), text('text', 'Text or path coordinates (x,y pairs)', '', false), { name: 'image', label: 'PNG or JPEG image', type: 'file', accept: 'image/png,image/jpeg' }, number('x', 'Left (points)', 36, 0, 5000), number('y', 'Top (points)', 36, 0, 5000), number('width', 'Width (points)', 160, 1, 5000), number('height', 'Height (points)', 48, 1, 5000), number('size', 'Text size (points)', 18, 6, 160), { name: 'color', label: 'Color', type: 'color', value: '#ce1720' }] }],
      ['forms', 'PDF Forms', 'Fill existing fields or add one new text, checkbox, or choice field.', { fields: [options('formMode', 'Action', [['fill', 'Fill existing fields'], ['text', 'Add text field'], ['check', 'Add checkbox'], ['choice', 'Add dropdown']]), { ...long('values', 'Field values (JSON) or comma-separated dropdown choices'), required: false }, text('name', 'New field name', 'Field 1', false), number('page', 'New field page', 1, 1, 999999), number('x', 'Left (points)', 36, 0, 5000), number('y', 'Top (points)', 36, 0, 5000)] }],
    ],
  ],
  [
    'Security',
    [
      ['unlock', 'Unlock PDF', 'Remove encryption using the password you already know.', { fields: [password('Current password')] }],
      ['protect', 'Protect PDF', 'Encrypt a PDF with a password using AES-256.', { fields: [password('New password')] }],
      ['sign', 'Sign PDF', 'Place your typed signature or an image of your signature on a page.', { fields: [number('page', 'Page number', 1, 1, 999999), text('text', 'Signature text', '', false), { name: 'image', label: 'Optional signature PNG or JPEG', type: 'file', accept: 'image/png,image/jpeg' }, number('x', 'Left (points)', 36, 0, 5000), number('y', 'Top (points)', 36, 0, 5000)] }],
      ['redact', 'Redact PDF', 'Permanently remove a rectangular area by exporting fresh page images. Output has no selectable text.', { fields: [number('page', 'Page number', 1, 1, 999999), number('x', 'Left (points)', 36, 0, 5000), number('y', 'Top (points)', 36, 0, 5000), number('width', 'Width (points)', 160, 1, 5000), number('height', 'Height (points)', 50, 1, 5000)] }],
      ['compare', 'Compare PDF', 'Review differences between the extracted text of two PDFs side by side.', { multiple: true }],
    ],
  ],
  [
    'Document intelligence',
    [
      ['summary', 'Summarize PDF', 'Extract key sentences from the document text.', { fields: [number('count', 'Number of sentences', 5, 1, 25)] }],
      ['translate', 'Translate PDF', 'Translate selectable text into another language and create a text-based PDF.', { fields: [options('source', 'Source language', languages), options('target', 'Target language', languages.slice(1).concat(languages.slice(0, 1)))] }],
      ['markdown', 'PDF to Markdown', 'Export selectable text to Markdown with page headings and inferred headings.', { fields: [range] }],
    ],
  ],
  [
    'Automation',
    [
      ['workflow', 'PDF workflow', 'Chain page rotation, page numbering and a watermark in a single export.', { fields: [options('angle', 'Rotation', [['0', 'None'], ['90', '90°'], ['180', '180°'], ['270', '270°']]), options('numbers', 'Add page numbers', [['yes', 'Yes'], ['no', 'No']]), text('text', 'Optional watermark', '', false)] }],
    ],
  ],
];

// ---------------------------------------------------------------------------
// Derived exports
// ---------------------------------------------------------------------------

export const categoryId = (name: string): string =>
  `group-${name.toLowerCase().replaceAll(' ', '-')}`;

// Keep unfinished tools out of discovery and direct tool routes until ready.
const UNAVAILABLE_TOOL_IDS = new Set(['translate']);

export const CATEGORIES: readonly Category[] = RAW_CATEGORIES.map(([name, items]) => ({
  id: categoryId(name),
  name,
  tools: items.filter(([id]) => !UNAVAILABLE_TOOL_IDS.has(id)).map(([id, title, description, settings]) => ({
    id,
    title,
    description,
    category: name,
    kind: settings?.kind ?? 'generic',
    route: settings?.route,
    icon: ICONS[id] ?? 'description',
    fields: settings?.fields ?? [],
    accept: settings?.accept,
    multiple: settings?.multiple ?? false,
    optional: settings?.optional ?? false,
    capture: settings?.capture ?? false,
  })),
}));

export const TOOLS: readonly Tool[] = CATEGORIES.flatMap((category) => [...category.tools]);

export const TOOL_COUNT = TOOLS.length;
export const CATEGORY_COUNT = CATEGORIES.length;

export function getTool(id: string | undefined): Tool | undefined {
  if (!id) return undefined;
  return TOOLS.find((tool) => tool.id === id);
}

export function toolHref(tool: Tool): string {
  return tool.route ?? `/tools/${tool.id}`;
}

export function isGeneric(tool: Tool): boolean {
  return tool.kind === 'generic';
}
