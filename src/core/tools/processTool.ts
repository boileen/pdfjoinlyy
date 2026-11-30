/**
 * Generic tool dispatcher.
 *
 * Phase 2: every generic catalog tool maps to a preview handler that produces a
 * clearly labelled PDF. The full form → worker → progress → download pipeline is
 * therefore real, while the document output is intentionally a placeholder.
 * Phase 3 replaces individual entries in HANDLERS with real engines.
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { TOOLS, getTool } from '@/data/catalog';
import { PdfEngineError } from '@/core/pdf/engine';
import type { JobPhase, ToolInputFile } from '@/core/pdf/types';
import { STRUCTURAL_HANDLERS } from './structural';

export interface ToolJobInput {
  toolId: string;
  files: ToolInputFile[];
  values: Record<string, string>;
  fieldFiles: Record<string, ToolInputFile>;
}

export interface ToolJobOutput {
  blobs: ArrayBuffer[];
  blobNames: string[];
  isZip: boolean;
}

export type ToolProgressCallback = (progress: number, phase: JobPhase) => void;
export type ToolCancelledCheck = () => boolean;

export type ToolHandler = (
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
) => Promise<ToolJobOutput>;

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/** pdf-lib's standard font is WinAnsi — strip anything it cannot draw. */
function ascii(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, '?');
}

function fit(value: string, max = 88): string {
  const clean = ascii(value).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 3)}...` : clean;
}

async function previewHandler(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck
): Promise<ToolJobOutput> {
  onProgress(10, 'loading');
  if (isCancelled()) throw new PdfEngineError('WORKER_CANCELLED', 'Operation cancelled.');

  const tool = getTool(input.toolId);
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 740;
  const heading = (text: string, size = 18) => {
    page.drawText(fit(text), { x: 48, y, size, font: bold, color: rgb(0.72, 0.09, 0.07) });
    y -= size + 14;
  };
  const line = (text: string, size = 11) => {
    page.drawText(fit(text), { x: 48, y, size, font: regular, color: rgb(0.16, 0.16, 0.2) });
    y -= size + 8;
  };

  heading('PDFJoinly - pipeline preview');
  line(`Tool: ${tool?.title ?? input.toolId}`);
  line('This placeholder confirms the form, worker, progress and download flow.');
  line('Real document processing for this tool is connected in Phase 3.');
  y -= 16;

  if (input.files.length > 0) {
    heading('Files received', 12);
    input.files.slice(0, 10).forEach((file, index) => line(`${index + 1}. ${file.name}`));
    if (input.files.length > 10) line(`…and ${input.files.length - 10} more`);
    y -= 12;
  }

  const entries = Object.entries(input.values).filter(([, value]) => value.trim() !== '');
  if (entries.length > 0) {
    heading('Settings received', 12);
    entries.slice(0, 16).forEach(([name, value]) => line(`${name}: ${value}`));
    if (entries.length > 16) line(`…and ${entries.length - 16} more`);
  }

  onProgress(70, 'processing');
  if (isCancelled()) throw new PdfEngineError('WORKER_CANCELLED', 'Operation cancelled.');

  onProgress(90, 'saving');
  const bytes = await doc.save();
  onProgress(100, 'saving');

  return {
    blobs: [toArrayBuffer(bytes)],
    blobNames: [`${input.toolId}-preview.pdf`],
    isZip: false,
  };
}

/**
 * One entry per generic catalog id. Keeping it data-driven means a new catalog
 * tool is automatically covered by the dispatcher until its real engine lands.
 */
const HANDLERS: Record<string, ToolHandler> = {
  ...Object.fromEntries(
    TOOLS.filter((tool) => tool.kind === 'generic').map((tool) => [tool.id, previewHandler])
  ),
  ...STRUCTURAL_HANDLERS,
};

export function hasToolHandler(toolId: string): boolean {
  return Object.hasOwn(HANDLERS, toolId);
}

export async function processTool(
  input: ToolJobInput,
  onProgress: ToolProgressCallback,
  isCancelled: ToolCancelledCheck = () => false
): Promise<ToolJobOutput> {
  const handler = HANDLERS[input.toolId];
  if (!handler) {
    throw new PdfEngineError('CORRUPT', `No handler registered for tool "${input.toolId}".`);
  }
  return handler(input, onProgress, isCancelled);
}
