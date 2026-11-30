# PDFJoinly — Implementation Plan

## Goal

Turn the `pdf merger` project (currently 2 working tools with a bare interface) into the full PDFJoinly experience:

- the **Stitch visual style** (lavender/crimson palette, Material Symbols icons, Plus Jakarta Sans typography, rounded cards)
- the **full tool catalog** from the original `PDFJoinly-source.zip` app
- all processing still happens **in the browser**

## Locked decisions

| Decision | Choice |
|---|---|
| Folder to edit | `pdf merger` only. Stitch folder and original ZIP are references, never edited. |
| Visual style | Stitch: lavender canvas `#faf8ff`, crimson `#b70011`, Material Symbols icons, Stitch type scale |
| Fonts | Space Grotesk (UI) + IBM Plex Mono (technical labels), self-hosted in `public/fonts/` |
| Connectivity | Online is acceptable. No service worker, no offline caching |
| Marketing copy | Tone down to match what the app actually does |
| Scope | All tools: 2 flagship pages + 31 generic tools + 1 alias (assumed; confirm before Phase 3) |
| Backend | None. Static files only, no server, no database, no accounts, no PDF uploads |

## Architecture

**100% client-side.** The app is static files served by any web host. Python `http.server` is used only for local development. PDF work runs in the browser, mostly in Web Workers; canvas-based tools run on the main thread. Network traffic consists only of fetching the app's own static assets, including self-hosted fonts and the sRGB colour profile. **No document bytes are ever uploaded.**

Note: "your PDFs are never uploaded" is the accurate claim. Avoid absolute phrases such as "zero uploads" or offline guarantees.

## Folder roles

| Folder | Role |
|---|---|
| `stitch_pdfjoinly_saas_interface/` | Visual reference mockups + raw design tokens. Do not copy its HTML verbatim. |
| `PDFJoinly-source.zip` / `PDFJoinly/` | Source of the ~34 tool definitions and processing logic. Parts bin only. |
| `pdf merger/` | **The app we edit.** |

## Tech stack

### Keep (already installed)

- React 19, React DOM 19
- TypeScript 5.9
- Vite 8
- Tailwind CSS 4 + PostCSS + Autoprefixer
- React Router 7 (`BrowserRouter`, no server)
- Zustand 5
- pdf-lib 1.17 (create/merge/edit PDFs)
- pdfjs-dist 6.5 (thumbnails, text extraction)
- fflate 0.8 (ZIP)
- dnd-kit (drag reordering)
- react-helmet-async (SEO)
- Vitest 5, Playwright 1.65, ESLint 9

### Add

- Material Symbols + Google Fonts CDN links in `index.html`
- `tesseract.js` + English language data (local) — OCR
- qpdf WebAssembly bundle (local, copied from old app) — encrypt/decrypt/repair/compress
- `xlsx` (SheetJS) — Excel
- `mammoth` + `docx` — Word import/export
- `pptxgenjs` — PowerPoint export
- `diff` — comparing text of two PDFs
- sRGB colour profile, cmaps, standard fonts (copied from old app) — correct text rendering and PDF/A
- Web Workers: main worker plus dedicated workers for OCR/qpdf

### Remove / stop using

- `src/styles/tokens.css` (unused duplicate)
- Tailwind CDN script (keep the Vite build)
- `lucide-react` icons (switch to Material Symbols)
- Offline/service-worker plans
- Untrue marketing claims (see below)

## Catalog scope

The original catalog has **34 tool entries**:

- 2 flagship pages: `merge`, `split` (keep their existing rich UIs, restyle only)
- 1 alias: `extract` → redirect to `/split-pdf`
- 31 generic tools across 8 categories: Organize, Optimize, Convert to PDF, Convert from PDF, Edit, Security, Document intelligence, Automation

The 31 generic tools are built from **one page template driven by a tool list**, not 31 hand-written pages.

---

## Phase 0 — Foundation (UI basics)

Files: `src/index.css`, `index.html`, `src/styles/tokens.css` (delete), `src/app/WorkspaceShell.tsx`, new `src/components/layout/*`, updated `design.md`.

1. Apply `font-sans` to `body` in `src/index.css` (or set `--default-font-family`) so Plus Jakarta Sans actually renders.
2. Add the Stitch type scale to `@theme`: display-lg 40px/800/-0.03em, headline-lg 28px/700, headline-md 20px/700, body-lg 16px, body-md 14px, body-sm 12px, label-code 13px/11px JetBrains Mono.
3. Swap colour tokens to Stitch values (lavender surfaces, crimson primary, Material 3 surface variants from `DESIGN.md`).
4. Add Google Fonts + Material Symbols links to `index.html`; switch icons to Material Symbols.
5. Delete `src/styles/tokens.css`.
6. Update the app's `design.md` so Stitch's palette is the single source of truth (remove the conflict with the PRD values).
7. Build shared layout components: `Header` (logo, pill nav, privacy chip), `Footer`, `Hero`, `Section`, `FAQ`, mounted in `WorkspaceShell` so every page inherits them.

**Exit check:** all existing routes show correct fonts, Stitch palette, header and footer.

## Phase 1 — Static UI with placeholders

Files: `src/pages/HomePage.tsx`, new `src/data/catalog.ts`, new `src/pages/ToolsPage.tsx`, new `src/pages/ToolPage.tsx`, `src/app/router.tsx`, `src/app/WorkspaceShell.tsx`.

1. Replace the HomePage stub with the real landing page: hero, trust badges, 3 steps, benefits, comparison, FAQ. Use the existing unused files in `src/content/*.ts`.
2. Port the original `catalog.mjs` into typed `src/data/catalog.ts`: id, title, description, category, fields (text/number/select/textarea/file/color/password; min/max; accept; multiple; optional).
3. Add `/tools` directory page: searchable, grouped by the 8 categories, Stitch card styling.
4. Add `/tools/:toolId` page: breadcrumb, title, description, drop zone, generated fields, disabled "Process" button, "Coming soon" notice. All 31 generic tools come from this one template.
5. Redirect `extract` → `/split-pdf`.
6. Wire header nav: Merge PDF, Split PDF, All Tools.

**Exit check:** click through every tool and category; no broken pages. No PDF processing yet — intentional.

## Phase 2 — Generic form + stubbed engine ✅ Complete

Files: new `src/core/tools/processTool.ts`, new `src/features/tools/ToolForm.tsx`, new `src/features/tools/useToolJob.ts`, new `src/features/tools/validateToolForm.ts`, `src/app/store.ts`, `src/core/pdf/{types,worker}.ts`, `vitest.config.ts`.

Exit check passed: all 31 generic tools render live validated forms, submit through the worker, show progress and a success/error toast, and download a labelled preview PDF. `npm run build` and `npm test` pass (8 files, 56 tests); browser check confirmed a real `%PDF-` download from `/tools/remove`.

1. `ToolForm` renders input fields from catalog metadata, with validation.
2. `processTool(id, files, values, onProgress)` dispatcher. Initially returns a clear "not implemented yet" result or harmless copy-through so the full flow can be verified.
3. Reuse `runJob` (worker messaging), `ProgressBar`, `Toast`, `downloadBlob`, error codes.
4. Add a separate lightweight job state for generic tools in Zustand; do not bloat merge/split state.
5. Add a catalog smoke test that iterates all tool ids and renders each form.

**Exit check:** every tool accepts files/fields, shows progress, success/error toast and triggers a download with stub data.

## Phase 3 — Port real features in slices

Copy logic from the original `operations.mjs`, convert to TypeScript, wire into the dispatcher.

| Slice | Tools | Tech |
|---|---|---|
| A — structural ✅ Complete | remove, organize, rotate, number, watermark, crop, edit, forms, sign | pdf-lib |

Slice A exit check passed: real page removal/reordering, rotation (single or ZIP), numbering, watermarks, cropping, annotations, signatures, and form creation/filling all run in the worker. `npm run build` and `npm test` pass (10 files, 70 tests); browser check confirmed a 3-page PDF became 2 pages after removal, page 1 rotated to 90°, numbering produced a 3-page PDF, and an out-of-range page showed the correct error toast.
| B — rendering ✅ Complete | PDF→JPG, PDF→Word/PPT/Excel, Markdown, summary, redact, PDF/A, image compress, compare | PDF.js + canvas, `docx`, `xlsx`, `pptxgenjs`, `diff` |

Slice B exit check passed: the render engines are loaded lazily on the main thread. Real downloads were verified in the browser: JPEG ZIP, DOCX, XLSX, PPTX, Markdown, summary text, comparison report, redacted PDF, and archival PDF with OutputIntents/PDF-A metadata. Lossless compress uses basic object-stream optimisation; image-based compress modes flatten pages and correctly refuse to overwrite a PDF when the output is not smaller. `npm run build` and `npm test` pass (11 files, 80 tests).
| C — Office input ✅ Complete | JPG→PDF, scan→PDF, Word→PDF, PPT→PDF, Excel→PDF, HTML→PDF | mammoth, xlsx, fflate, pdf-lib |

Slice C exit check passed: image/scan embedding, DOCX paragraph import, PPTX slide-text import, spreadsheet sheet import, and HTML-to-text conversion all produce real PDFs. Browser check confirmed page counts (1, 1, 1, 2, 2, 1) with no page/console errors. `npm run build` and `npm test` pass (12 files, 92 tests).
| D — heavy WASM ✅ Complete | repair, unlock, protect, OCR | qpdf WASM, Tesseract + language data |

Slice D exit check passed: qpdf encrypts with AES-256, decrypts with the supplied password and rebuilds PDF structure; OCR adds an invisible English text layer from page images. Vendored modules are loaded through native module scripts in `public/vendor/` (Vite rewrites `src/` dynamic imports, so direct imports of public JS cannot be used). Browser check confirmed protect → unlock round-trip, repair, and OCR downloads with no page/console errors. Licence links are in the footer. `npm run build` and `npm test` pass (13 files, 102 tests).
| E — composition ✅ Complete | workflow (rotate + number + watermark) | reuse slice A |

Slice E exit check passed: the workflow runs in the worker as one composite edit — rotation is added to each page's existing rotation, page numbers use bottom centre, and the text watermark is centred at 25% opacity. Browser check produced a 2-page PDF with rotations `[180, 90]` from a source already rotated 90°, plus number and watermark stamps on both pages, with no page/console errors. `npm run build` and `npm test` pass (13 files, 105 tests).

Rules:
- Lazy-load qpdf/Tesseract WASM only when those tools are opened; keep initial bundle small.
- Use dedicated workers for OCR/qpdf so they don't block other tools.
- Copy licence files from the old `dist/licenses/` into `public/licenses/` and link them in the footer.
- All processing stays local; no PDF data uploaded.

**Exit check:** all 31 generic tools produce real output files. Status: 30 ported; `translate` still shows a labelled preview because it depends on Chrome's experimental on-device Translator API.

## Phase 4 — Verify and clean up

1. Rename the existing Playwright test to "no PDF data uploaded"; font/icon requests are now allowed. Extend it to one tool per category.
2. Unit tests for field parsing, ranges and dispatcher mapping.
3. Tool matrix: every tool × {idle, filled form, processing, success, error, download, ZIP where applicable}.
4. Bundle check: WASM/Office code must not be in the initial load.
5. Apply honest copy (table below) across all pages.
6. Add licence/attribution and a capabilities-and-limits section.

---

## Honest copy replacements

| Stitch currently says | Use instead |
|---|---|
| "Works Completely Offline / Cut your Wi-Fi" | Remove, or "No server-side processing" |
| "100% On-Device • Zero Uploads" | "Your PDFs stay on your device — never uploaded" |
| "100% Client-Side WebAssembly Engine" | "Browser-based PDF engine" |
| "WASM Core v2.4.1" / "Memory Sandboxed" | "Processed locally" |
| "Cryptographic Guarantee / Zero-Knowledge" | "Files stay in your browser tab and are released when you close it" |
| "PDFium/MuPDF core" | "pdf-lib and PDF.js" |
| "Yes, prompts for password locally" (split FAQ) | "Unlock the PDF first with a PDF reader, then add it here" |
| "GDPR/HIPAA compliant / air-gapped safety" | "Useful when documents must stay on your device" |
| "No limits on document size" | "Limited by your device's available memory" |

Keep (true): "Files Never Leave Your Browser", "No Sign-Up Required", "Drag to Reorder", "Free & Unlimited". Note exceptions: PDF/A, redact and image-compress tools rasterise pages; signatures are visual marks; OCR is English-only; Office conversions are simplified.

---

## Acceptance criteria

- No POST/PUT/PATCH request ever contains PDF data.
- All 34 catalog entries reachable from a searchable directory.
- 31 generic tools have working forms and real outputs; 2 flagship pages keep their rich UI; 1 alias redirects.
- Consistent Stitch visual language on every page, correct fonts applied.
- Heavy WASM loaded on demand; initial load stays light.
- Every tool verified in the matrix; automated smoke test passes.
- Licences and capability limits visible to users.

## Open item to confirm

Scope assumes **all 31 generic tools** are in scope. If a smaller first batch is preferred, decide before Phase 3 begins.
