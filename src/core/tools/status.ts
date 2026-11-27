/**
 * UI-only capability markers. No PDF libraries are imported here, so pages and
 * forms can ask whether a tool is ready without pulling in an engine.
 */

/** Slice A: structural tools that run inside the worker with pdf-lib. */
export const WORKER_TOOL_IDS: ReadonlySet<string> = new Set([
  'remove',
  'organize',
  'rotate',
  'number',
  'watermark',
  'crop',
  'edit',
  'forms',
  'sign',
  // Slice E — composite edit chaining these steps in one pass
  'workflow',
]);

/**
 * Slices B–D: tools that need a canvas/PDF.js, browser Office parsing or a
 * local WASM engine. They are loaded on the main thread only when run.
 */
export const RENDER_TOOL_IDS: ReadonlySet<string> = new Set([
  // Slice B — rendering and export
  'jpg',
  'slides-out',
  'word-out',
  'sheet-out',
  'markdown',
  'summary',
  'compare',
  'redact',
  'pdfa',
  'compress',
  // Slice C — image and Office input
  'image',
  'scan',
  'word-in',
  'slides-in',
  'sheet-in',
  'html',
  // Slice D — local WASM engines
  'repair',
  'unlock',
  'protect',
  'ocr',
]);

export const REAL_TOOL_IDS: ReadonlySet<string> = new Set([
  ...WORKER_TOOL_IDS,
  ...RENDER_TOOL_IDS,
]);

export function hasRealHandler(toolId: string): boolean {
  return REAL_TOOL_IDS.has(toolId);
}

export function isRenderTool(toolId: string): boolean {
  return RENDER_TOOL_IDS.has(toolId);
}
