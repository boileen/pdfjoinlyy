import { Link, Navigate, useParams } from 'react-router-dom';
import { Hero } from '@/components/layout/Hero';
import { Icon } from '@/features/ui/Icon';
import { CATEGORIES, getTool, toolHref, type Tool } from '@/data/catalog';
import { ToolForm } from '@/features/tools/ToolForm';
import { useToolJob } from '@/features/tools/useToolJob';
import { hasRealHandler } from '@/core/tools/status';

/** Notes shown where a tool's output is not a lossless structural edit. */
const LIMITS: Record<string, string> = {
  pdfa: 'This tool rasterises pages: text and links become part of the page image.',
  redact: 'Redaction exports fresh page images, so the result has no selectable text.',
  compress:
    'Lossless mode uses basic object-stream optimisation. Balanced and smallest produce image-only output.',
  'slides-out': 'Each slide contains an image of the original page.',
  jpg: 'Selected pages are rendered as JPEG images in a ZIP.',
  'word-out': 'Text-only export: layout, images and tables are not preserved.',
  'word-in': 'DOCX paragraphs become selectable text; formatting and images are not preserved.',
  'slides-in': 'One PDF page per slide, built from slide text only.',
  'sheet-in': 'Sheet values become text; formulas, styles and charts are not preserved.',
  html: 'HTML tags are stripped; only the readable text is placed in the PDF.',
  image: 'Images are embedded in their selected order; fixed page sizes may scale them.',
  scan: 'Images are embedded in their selected order; fixed page sizes may scale them.',
  'sheet-out': 'Columns are inferred from text spacing, not the original table layout.',
  markdown: 'Headings are inferred from short uppercase lines.',
  summary: 'Uses key-sentence scoring on extracted text.',
  compare: 'Compares extracted text and downloads a plain-text difference report.',
  ocr: 'English only. Creates a text layer from page images; unreadable scans may still produce no text. Layout is approximate and should be proofread.',
  protect:
    'Uses 256-bit AES encryption. Keep the password safe — it cannot be recovered. Visual text marks are not applied.',
  unlock:
    'Removes encryption from PDFs you can open with the supplied password. Check that you are allowed to do this.',
  repair:
    'Uses qpdf to rebuild the file structure. Severely damaged or truncated PDFs may not be recoverable.',
  workflow:
    'Combines three edits in one pass: rotation is added to any existing rotation, numbers use bottom centre, and the watermark is centred at 25% opacity.',
  translate: 'Requires Chrome’s experimental Translator API. Other browsers show a clear error.',
  sign: 'Signatures are visual marks, not cryptographic digital signatures.',
};

export function ToolPage() {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = getTool(toolId);

  if (!tool) return <NotFound toolId={toolId} />;
  if (tool.kind !== 'generic' && tool.route) return <Navigate to={tool.route} replace />;

  return <GenericTool tool={tool} />;
}

function GenericTool({ tool }: { tool: Tool }) {
  const category = CATEGORIES.find((item) => item.name === tool.category);
  const related = category?.tools.filter((item) => item.id !== tool.id).slice(0, 4) ?? [];
  const limit = LIMITS[tool.id];
  const isReal = hasRealHandler(tool.id);
  const { job, run, reset } = useToolJob(tool);

  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-8 md:px-6">
      <nav aria-label="Breadcrumb" className="mb-5 text-body-sm text-outline">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-primary">Home</Link></li>
          <li><Icon name="chevron_right" size={14} /></li>
          <li><Link to="/tools" className="hover:text-primary">All tools</Link></li>
          <li><Icon name="chevron_right" size={14} /></li>
          <li>
            <Link to={`/tools#${category?.id ?? ''}`} className="hover:text-primary">
              {tool.category}
            </Link>
          </li>
          <li><Icon name="chevron_right" size={14} /></li>
          <li className="font-medium text-heading">{tool.title}</li>
        </ol>
      </nav>

      <header className="mb-6 flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-fixed text-primary">
          <Icon name={tool.icon} size={30} />
        </span>
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="text-code-sm rounded-full bg-surface-low px-2 py-0.5 text-outline">
              {tool.category}
            </span>
          </div>
          <h1 className="text-display text-heading">{tool.title}</h1>
          <p className="text-body-md mt-2 max-w-2xl text-body">{tool.description}</p>
        </div>
      </header>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary-fixed bg-primary-fixed/25 p-4">
        <Icon name="info" size={20} className="mt-0.5 shrink-0 text-primary" />
        <p className="text-body-md text-heading">
          {isReal
            ? 'Add a file, choose your settings, then process and download the result.'
            : 'This tool generates a sample PDF showing the settings you chose. Check the note below for its limitation.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <ToolForm
          key={tool.id}
          tool={tool}
          job={job}
          isRunning={job.status === 'running'}
          onRun={run}
          onReset={reset}
        />

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
            <h2 className="text-headline-sm mb-2 text-heading">About this tool</h2>
            <p className="text-body-sm leading-relaxed text-body">{tool.description}</p>
            <p className="text-body-sm mt-3 leading-relaxed text-body">
              Files are accepted as{' '}
              <span className="text-code-sm rounded bg-surface-low px-1.5 py-0.5 text-outline">
                {tool.accept ?? 'application/pdf,.pdf'}
              </span>
              {tool.multiple ? ' (multiple files allowed)' : ' (one file at a time)'}.
              {tool.optional ? ' A file is optional for this tool.' : ''}
            </p>
            {limit && (
              <div className="mt-3 rounded-lg bg-amber-50 p-3">
                <p className="text-body-sm leading-relaxed text-amber-800">{limit}</p>
              </div>
            )}
          </div>

          {related.length > 0 && (
            <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
              <h2 className="text-headline-sm mb-2 text-heading">Related tools</h2>
              <ul className="space-y-1">
                {related.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={toolHref(item)}
                      className="flex items-center gap-2 rounded-md px-2 py-1.5 text-body-sm text-body transition-colors hover:bg-surface-low hover:text-primary"
                    >
                      <Icon name={item.icon} size={16} />
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function NotFound({ toolId }: { toolId?: string }) {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-5 pb-8 md:px-6">
      <Hero
        eyebrow="404 · TOOL NOT FOUND"
        title="We couldn't find that tool"
        description={
          toolId
            ? `"${toolId}" is not in the PDFJoinly tool catalog. Check the directory for the full list.`
            : 'Check the directory for the full list of PDF tools.'
        }
      />
      <div className="text-center">
        <Link
          to="/tools"
          className="inline-flex items-center gap-2 rounded-md bg-primary-container px-5 py-2.5 text-body-md font-semibold text-white hover:bg-primary"
        >
          <Icon name="grid_view" size={18} />
          Browse all tools
        </Link>
      </div>
    </main>
  );
}
