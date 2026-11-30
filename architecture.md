# PDFJoinly Architecture

**Project:** PDFJoinly — Client-Side PDF Merger & Splitter  
**Document status:** Draft for implementation  
**Owner:** Lead Engineer / Project Manager  
**Sources:** Product Requirements Document (PRD), UI/UX design mockups (`stitch_pdfjoinly_saas_interface.zip`)

---

## 1. Overview

PDFJoinly is a static, single-page browser application that merges multiple PDFs into one, or splits one PDF into pages or ranges. **Every byte of user content stays inside the visitor's browser.** No files are uploaded to a server, no account is required, and there are no daily processing caps.

The architecture follows three hard rules:
1. **No PDF bytes in React state.** Files are stored as `File` handles; bytes are read on demand and released immediately after use.
2. **Heavy lifting happens in a Web Worker.** Merging, splitting, and zipping run off the main thread so the UI stays responsive and cancellable.
3. **One source of truth for content.** Marketing copy, FAQ data, and SEO schema (JSON-LD) are generated from shared data files so they can never drift out of sync.

---

## 2. Goals & constraints (from the PRD)

| Goal | Requirement |
|---|---|
| Local-first privacy | 0 bytes of user PDF data transmitted to any external server |
| Format support | Up to 25 PDFs per merge; soft memory warning at ~150 MB cumulative |
| Merge features | Drag-and-drop ingestion, sortable file queue, editable output filename |
| Split features | Custom page ranges, fixed intervals, burst-all-pages, zip packaging |
| Quality | Selectable text, hyperlinks, and vector graphics preserved after merge/split |
| Performance | Thumbnails lazy-rendered; Lighthouse Mobile & Desktop Performance/SEO > 90 |
| Deployment | Static `dist/` build deployed to an existing cPanel Linux VPS via `.htaccess` SPA routing |
| Brand | Crimson `#DC2626` accent, icy `#F8FAFC` canvas, Plus Jakarta Sans + JetBrains Mono |

---

## 3. Tech stack

| Layer | Choice | Role |
|---|---|---|
| Framework | React 18+ + TypeScript | UI layer |
| Build tool | Vite | Dev server, static `dist/` build |
| Styling | Tailwind CSS | Utility-first styles from design tokens |
| Icons | lucide-react | Iconography |
| Routing | react-router-dom | Route-based mode selection (`/`, `/merge-pdf`, `/split-pdf`) |
| SEO head | react-helmet-async | Per-route `<title>`, meta, canonical URL |
| PDF merge/split | pdf-lib | Byte-level PDF manipulation in worker |
| PDF thumbnails | pdfjs-dist | Low-res canvas previews only; never for output quality |
| Drag-and-drop sorting | @dnd-kit/core + @dnd-kit/sortable | File queue reordering (mouse + touch) |
| Zip packaging | fflate (streaming) | Multi-file split outputs packaged into `.zip` |
| State | Zustand | Lightweight global store for file queue, selection, job state |
| Testing | Vitest + React Testing Library + Playwright | Unit, component, and end-to-end tests |

---

## 4. Directory structure

```
pdfjoinly/
├── index.html
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── public/
│   ├── .htaccess            # SPA rewrite rules for cPanel
│   ├── sitemap.xml          # /, /merge-pdf, /split-pdf
│   └── robots.txt
├── src/
│   ├── app/
│   │   ├── router.tsx               # Route manifest + mode guard
│   │   ├── providers.tsx            # React Query, Helmet, Zustand providers
│   │   └── WorkspaceShell.tsx       # Sticky nav, mode tabs, toast layer
│   ├── pages/
│   │   ├── HomePage.tsx             # Hero + SEO copy + 3-step strip
│   │   ├── MergePage.tsx            # Thin layout: Dropzone + MergeQueue + ActionFooter
│   │   └── SplitPage.tsx            # Thin layout: Dropzone + PageGrid + RangeInput + ActionFooter
│   ├── features/
│   │   ├── files/
│   │   │   ├── Dropzone.tsx           # Drag-and-drop target with magic-byte validation
│   │   │   ├── useFileIngest.ts       # Handles File objects, validates %PDF- header
│   │   │   └── validate.ts            # Mime/magic-byte checks, size guardrails
│   │   ├── merge/
│   │   │   ├── MergeQueue.tsx         # Sortable file cards with thumbnails
│   │   │   ├── FileCard.tsx           # Preview, name, page count, size, remove button
│   │   │   └── useMergeJob.ts         # Worker orchestration for merge
│   │   ├── split/
│   │   │   ├── PageGrid.tsx           # Virtualised thumbnail grid with page badges
│   │   │   ├── SplitModePicker.tsx    # Extract / Range / Burst radio group
│   │   │   ├── RangeInput.tsx         # Custom range text input with live validation
│   │   │   └── useSplitJob.ts         # Worker orchestration for split
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── Badge.tsx
│   │       ├── Tabs.tsx
│   │       ├── Toast.tsx
│   │       └── ProgressBar.tsx
│   ├── core/
│   │   ├── pdf/
│   │   │   ├── worker.ts              # Web Worker: pdf-lib merge/split + fflate zip
│   │   │   ├── client.ts              # Main-thread wrapper (typed postMessage)
│   │   │   └── types.ts               # JobRequest / JobResponse discriminated unions
│   │   ├── thumbs/
│   │   │   ├── pdfjs.ts               # pdfjs-dist setup, Web Worker config
│   │   │   ├── lazyRender.ts          # IntersectionObserver-based thumbnail rendering
│   │   │   └── cache.ts               # ObjectURL cache with revoke-on-unmount
│   │   ├── parse/
│   │   │   ├── ranges.ts              # parseRanges("1-3, 5, 8-12", pageCount)
│   │   │   └── ranges.test.ts
│   │   ├── download.ts                # Blob creation, download trigger, revokeObjectURL
│   │   ├── errors.ts                  # Discriminated error codes
│   │   └── messages.ts                # Single source of truth for user-facing strings
│   ├── seo/
│   │   ├── Meta.tsx                   # Per-route metadata component
│   │   ├── jsonld.ts                  # WebApplication + FAQPage schema generator
│   │   └── routes.ts                  # Route manifest: path, title, meta, h1, keyword
│   ├── content/
│   │   ├── faq.ts                     # FAQ entries (visible + schema)
│   │   ├── benefits.ts                # Trust grid entries
│   │   ├── steps.ts                   # "How it works" 3-step entries
│   │   └── comparison.ts              # Competitor comparison table
│   ├── styles/
│   │   ├── tokens.css                 # Design tokens from DESIGN.md
│   │   └── tailwind.css
│   └── utils/
│       └── fileHelpers.ts           # humanReadableSize, fileNameFromFile, etc.
├── tests/
│   ├── e2e/
│   │   └── privacy.spec.ts          # Network tab assertion: 0 bytes uploaded
│   └── fixtures/
│       └── encrypted.pdf, corrupt.pdf, 1page.pdf, 300page.pdf
└── .eslintrc.js / .prettierrc
```

**Import rule (enforced by ESLint):**
- `core/**` may not import React.
- `features/**` may not import `pdf-lib`, `pdfjs-dist`, or `fflate` directly — use `core/pdf/client.ts` and `core/thumbs`.

---

## 5. Architecture diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                   Main thread (React SPA)                           │
│  ┌──────────────┐  ┌─────────────────────────────────────────────┐  │
│  │ react-router │──► WorkspaceShell ─────► MergePage / SplitPage │  │
│  │   (routes)   │         (sticky nav, mode tabs)                 │  │
│  └──────────────┘  └─────────────────────────────────────────────┘  │
│         ▲                      ▲                                    │
│         │ Zustand store        │                                    │
│         │ (File[], selection,  │                                    │
│         │  ranges, job state)  │                                    │
│         │                      ▼                                    │
│  ┌──────────────┐   ┌─────────────────────────────────────────────┐ │
│  │   SEO head   │   │  Thumbnail layer (pdfjs-dist)               │ │
│  │   (Meta)     │───► lazyRender + IntersectionObserver           │ │
│  │   (JSON-LD)  │   │  canvas 240px, disposed on unmount          │ │
│  └──────────────┘   └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                              │ typed postMessage (id, progress, cancel)
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   Web Worker (off-main-thread)                      │
│  ┌──────────────┐  ┌─────────────────────────────────────────────┐  │
│  │ pdf-lib      │──► MergeJob / SplitJob (copyPages, save)        │  │
│  │   engine     │  │  reads ArrayBuffers on demand, releases after │  │
│  │              │  │  fflate streaming zip for burst/multi-file    │  │
│  └──────────────┘  └─────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 6. Data model

### File handle (React state)
```ts
interface PdfFile {
  id: string;              // crypto.randomUUID()
  file: File;              // handle to disk, NOT bytes
  thumbUrl?: string;       // revocable ObjectURL for pdfjs canvas
  pages: number;           // from pdfjs
  size: number;            // file.size
  status: 'queued' | 'error' | 'ready';
  errorCode?: PdfErrorCode;
}
```

### Job state (Zustand store)
```ts
type JobStatus = 'idle' | 'running' | 'done' | 'error';

interface MergeJob {
  status: JobStatus;
  fileIds: string[];       // ordered merge sequence
  outputName: string;
  progress: number;        // 0–100
  blobUrl?: string;
  errorCode?: PdfErrorCode;
}

interface SplitJob {
  status: JobStatus;
  mode: 'range' | 'interval' | 'burst';
  ranges: PageRange[];     // normalised output of parseRanges
  progress: number;
  blobUrls: string[];      // one per output part
  zipUrl?: string;
  errorCode?: PdfErrorCode;
}
```

**Key invariant:** `file` objects are never stringified, cloned into JSON, or held as `ArrayBuffer` in React state. If a user drops 25 files at 150 MB, React only stores 25 lightweight `File` handles plus thumbnails.

---

## 7. Data flows

### 7.1 Ingest & validation
1. User drags files onto the Dropzone or uses the OS file picker.
2. `useFileIngest` reads the first 5 bytes of each file (`%PDF-` magic-byte check). Extension alone is not trusted.
3. Invalid files are rejected immediately with `messages.UNSUPPORTED_FILE`.
4. Valid files are stored as `File` handles in Zustand. Thumbnails are scheduled via `IntersectionObserver` (lazy render, 240 px width).
5. If cumulative size > 150 MB, a soft warning toast is shown (not a hard block).

### 7.2 Merge
1. User orders the queue (drag or A–Z / move buttons).
2. On "Merge PDFs": for each `File` in order, `file.arrayBuffer()` is read and **transferred** into the worker.
3. Worker uses `pdf-lib` to copy pages into a new `PDFDocument` and save as `Uint8Array`.
4. Progress is reported per file back to the main thread.
5. Main thread receives the `Uint8Array`, creates a Blob, triggers `<a download>`, then `URL.revokeObjectURL()` and drops the `File` references.

### 7.3 Split
1. User uploads one PDF. `pdfjs-dist` opens it and renders a virtualised thumbnail grid.
2. User selects pages (click) or types ranges (`1-3, 5, 8-12`). `parseRanges` validates live: out-of-bounds, reversed ranges (`5-2`), and empty input produce inline errors and disable the Split button.
3. Mode selected:
   - **Range:** normalised ranges → worker slices pages → single PDF or per-range PDFs zipped.
   - **Interval:** every N pages → worker creates chunks → zipped.
   - **Burst:** every page → individual PDFs → single `pdfjoinly-split-pages.zip`.
4. Worker streams output through `fflate` (`ZipPassThrough`) so large bursts never hold all PDFs in memory simultaneously.
5. Download, then cleanup as above.

### 7.4 Single-page guard
If a 1-page PDF is uploaded to `/split-pdf`, the UI shows a helpful notice and a quick button to switch to Merge PDF.

---

## 8. Error handling (single source of truth)

All worker errors are typed codes. `core/messages.ts` maps each code to the exact user-facing string from the PRD:

| Error code | User-facing message |
|---|---|
| `ENCRYPTED` | "This PDF is password-protected. Please unlock it before merging or splitting." |
| `CORRUPT` | "Unsupported file. Please select valid .PDF documents only." |
| `RANGE_OUT_OF_BOUNDS` | "Page number out of range for this document." |
| `RANGE_MALFORMED` | "Invalid range format. Use examples like 1-3, 5, 8-12." |
| `TOO_LARGE` | "Total file size exceeds the recommended 150 MB limit." |
| `ZIP_FAILED` | "Could not package the split files. Please try again." |
| `WORKER_CANCELLED` | "Operation cancelled." |

Components should never hard-code these strings; they look them up from `messages.ts`.

---

## 9. SEO & content strategy

Three indexable routes with unique metadata:

| Route | H1 | Primary keyword |
|---|---|---|
| `/` | Merge & Split PDF Files Instantly in Your Browser | merge and split pdf online |
| `/merge-pdf` | Merge PDF Files Online — Free & 100% Private | merge pdf / combine pdf files |
| `/split-pdf` | Split PDF Pages Online Without Uploading | split pdf / separate pdf pages |

Implementation:
- `src/seo/routes.ts` — single route manifest (path, title, meta description, h1, keyword).
- `src/seo/Meta.tsx` — `react-helmet-async` consumer injecting tags per route.
- `src/seo/jsonld.ts` — dynamically injects `WebApplication` and `FAQPage` JSON-LD per route, generated from `src/content/faq.ts` so visible FAQ text and schema always match.
- `public/sitemap.xml` and `public/robots.txt` committed to the static build.
- **Prerendering:** Each route is prerendered to static HTML at build time (Vite SSR or static plugin) so crawlers and social-preview bots see full markup immediately. The page then hydrates into the SPA.

---

## 10. Deployment (cPanel)

1. `npm run build` → static `dist/` folder.
2. Upload `dist/` to the existing Linux VPS via cPanel File Manager or FTP.
3. Include `public/.htaccess` with `mod_rewrite` rules:
   - All non-file requests (`/merge-pdf`, `/split-pdf`, direct refreshes) route to `/index.html`.
   - Prevents 404s on SPA deep links.
4. Submit `sitemap.xml` to Google Search Console upon launch.
5. No Node.js server, no build step on the VPS, no environment secrets required.

---

## 11. Design system (from DESIGN.md + PRD)

| Token | Value | Usage |
|---|---|---|
| Brand primary | `#DC2626` (red-600) | Buttons, active states, selection borders |
| Brand hover | `#B91C1C` (red-700) | Button hover |
| Soft tint | `#FEF2F2` (red-50) | Active dropzone, highlighted split ranges |
| Canvas | `#F8FAFC` (slate-50) | Page background |
| Surface | `#FFFFFF` | Cards, panels, drop trays |
| Border | `#E2E8F0` (slate-200) | 1px card borders |
| Headings | `#0F172A` (slate-900) | Plus Jakarta Sans, ExtraBold 800 / Bold 700 |
| Body | `#475569` (slate-600) | Plus Jakarta Sans, regular 400 |
| Data numerals | JetBrains Mono 500 | Page counts, file sizes, ranges, memory |

Spacing: 8pt structural rhythm (`space-xs` through `space-2xl`). Breakpoints: mobile `<768px`, tablet `768–1023px`, desktop `1024px+`. Max workspace width 1120px.

---

## 12. QA & acceptance criteria (testable)

1. **Privacy:** Playwright e2e asserts the Chrome DevTools Network tab shows 0 bytes transmitted for user PDFs during all merge/split operations.
2. **Quality:** Merge 3+ multi-page PDFs; output text remains selectable, links intact, vector clarity preserved.
3. **Reordering:** Drag-and-drop file reordering works on desktop mouse and mobile touch.
4. **Split modes:** Custom ranges, fixed intervals, and burst all produce valid PDFs inside intact `.zip` archives.
5. **Routing:** Direct refresh on `/`, `/merge-pdf`, `/split-pdf` loads cleanly via `.htaccess`.
6. **Performance:** Lighthouse Mobile & Desktop Performance and SEO scores exceed 90.
7. **Guards:** Encrypted, corrupt, misnamed, out-of-bounds range, and 1-page-split inputs all show correct inline messages.

---

## 13. Known conflicts between PRD and mockups (resolved for implementation)

| Conflict | Resolution |
|---|---|
| Mockups claim "WebAssembly Engine" / "WASM Core"; PRD specifies `pdf-lib` / plain JS | Keep `pdf-lib` (PRD is authoritative). Change mockup copy to "Client-Side Engine". |
| `DESIGN.md` front-matter defines `primary: #b70011`; prose and PRD say `#DC2626` | Use `#DC2626` as brand primary; align tokens in `tokens.css`. |
| PRD specifies a 6-card benefits grid + competitor comparison table; mockups show a 4-card grid, no table | Build both sections from `src/content/` so they can be toggled or extended without code changes. |
| Mockups are static HTML with hardcoded sample data | Treat as visual reference only; port structure into React components driven by Zustand state. |

---

## 14. Build order (suggested)

1. `core/parse/ranges.ts` + unit tests — pure logic, no UI.
2. Worker (`core/pdf/worker.ts`) + `client.ts` — prove bytes in → bytes out with merge only.
3. `WorkspaceShell` + design tokens + router — shell and navigation.
4. Merge feature: Dropzone → MergeQueue → FileCard → useMergeJob → download.
5. Split feature: PageGrid → SplitModePicker → RangeInput → useSplitJob → zip/download.
6. Content + SEO: `content/*.ts`, `seo/Meta.tsx`, `seo/jsonld.tsx`, prerendering.
7. E2E suite: privacy assertion, guards, Lighthouse budget.
8. Deploy to cPanel + `.htaccess` + Search Console submission.

---

*End of architecture document.*