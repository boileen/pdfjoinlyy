import { Link } from 'react-router-dom';
import { useAppStore } from '@/app/store';
import { Icon } from '@/features/ui/Icon';
import { Hero } from '@/components/layout/Hero';
import { Dropzone } from '@/features/files/Dropzone';
import { MergeQueue } from '@/features/merge/MergeQueue';
import { useMergeJob } from '@/features/merge/useMergeJob';
import { ProgressBar } from '@/features/ui/ProgressBar';
import { Meta } from '@/seo/Meta';

const MERGE_FAQS = [
  {
    q: 'Are my PDFs uploaded to a server?',
    a: "Never. All PDF operations utilize client-side WebAssembly to execute directly inside your browser's sandboxed RAM. Your confidential records, contracts, and tax documents never touch a third-party server.",
  },
  {
    q: 'Is there a page or file limit?',
    a: 'There are no artificial constraints. You can merge dozens of files and hundreds of pages as long as your device has standard memory available.',
  },
  {
    q: 'Does merging reduce PDF quality?',
    a: 'No. The binary merging engine maintains 100% fidelity. Vector drawings, fonts, structural layers, and high-resolution raster illustrations remain untouched without lossy re-encoding.',
  },
  {
    q: 'Can I reorder files before combining?',
    a: 'Yes, simply drag any card using the grip handle, or click the convenient Up/Down chevrons to arrange the exact pagination order before committing.',
  },
  {
    q: 'Does it work on Mac, Windows, and mobile?',
    a: 'Yes. It functions identically across Safari on iOS, Chrome on Android, macOS, Linux, and Windows without requiring any extensions or software installation.',
  },
] as const;

export function MergePage() {
  const files = useAppStore((s) => s.files);
  const outputName = useAppStore((s) => s.merge.outputName);
  const setOutputName = useAppStore((s) => s.setOutputName);
  const sortFilesAZ = useAppStore((s) => s.sortFilesAZ);
  const clearFiles = useAppStore((s) => s.clearFiles);
  const jobStatus = useAppStore((s) => s.merge.status);
  const jobProgress = useAppStore((s) => s.merge.progress);
  const { merge } = useMergeJob();

  const totalPages = files.reduce((sum, f) => sum + f.pages, 0);
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);
  const isRunning = jobStatus === 'running';

  return (
    <>
      <Meta />
      <main className="relative flex-1 w-full pb-16 bg-canvas">
        <div className="flex flex-col w-full px-4 sm:px-6">
          {/* 1. Hero Header Section */}
          <Hero
            eyebrow="Files Never Leave Your Browser · No Sign-Up Required"
            title={
              <>
                <span className="text-primary-container">Merge PDF</span> Files Instantly
              </>
            }
            description="Combine multiple PDF documents into a single clean file right inside your browser—zero server uploads, no page limits, and instant local download."
            trustBadges={
              <>
                <span className="px-3 py-1 rounded-lg bg-surface-low text-heading flex items-center gap-1.5 shadow-sm font-mono text-code-sm">
                  <Icon name="check_circle" size={14} className="text-secondary" />
                  100% Private & Offline
                </span>
                <span className="px-3 py-1 rounded-lg bg-surface-low text-heading flex items-center gap-1.5 shadow-sm font-mono text-code-sm">
                  <Icon name="drag_indicator" size={14} className="text-secondary" />
                  Drag to Reorder
                </span>
                <span className="px-3 py-1 rounded-lg bg-surface-low text-heading flex items-center gap-1.5 shadow-sm font-mono text-code-sm">
                  <Icon name="all_inclusive" size={14} className="text-secondary" />
                  Free & Unlimited
                </span>
              </>
            }
          />

          {/* 2. Main Interactive Merge Workspace Card */}
          <section className="max-w-4xl mx-auto w-full bg-surface rounded-2xl shadow-sm border border-slate-100 p-5 sm:p-7 mb-14">
            {/* Mode Switcher Bar */}
            <div className="bg-surface-low rounded-xl p-1 mb-5 flex items-center justify-center max-w-xs mx-auto shadow-inner">
              <div className="grid grid-cols-2 w-full gap-1">
                <button
                  type="button"
                  className="bg-surface text-primary-container font-semibold text-body-sm py-1.5 px-4 rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <Icon name="call_merge" size={16} />
                  <span>Merge PDF</span>
                </button>
                <Link
                  to="/split-pdf"
                  className="text-body font-normal text-body-sm py-1.5 px-4 rounded-lg hover:text-heading flex items-center justify-center gap-1.5 transition-all"
                >
                  <Icon name="call_split" size={16} />
                  <span>Split PDF</span>
                </Link>
              </div>
            </div>

            {/* Interactive Drag-and-Drop Zone */}
            <Dropzone />

            {/* Active File Queue Section */}
            {files.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-body-md font-bold text-heading">Files to Merge</span>
                    <span className="bg-surface-container text-heading font-mono text-code-sm px-2 py-0.5 rounded-full">
                      {files.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={sortFilesAZ}
                      className="text-code-sm font-mono text-body hover:text-primary flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-surface-low transition-colors"
                      title="Sort A–Z"
                    >
                      <Icon name="swap_vert" size={14} />
                      <span>A-Z</span>
                    </button>
                  </div>
                </div>

                <MergeQueue />

                {isRunning && (
                  <div className="mt-4">
                    <ProgressBar progress={jobProgress} />
                    <p className="text-xs text-body font-mono mt-1">{Math.round(jobProgress)}%</p>
                  </div>
                )}

                {/* Bottom Action Footer inside workspace */}
                <div className="mt-6 bg-surface-low/70 border border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl p-3.5">
                  {/* Summary / Reset */}
                  <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                    <div className="font-mono text-code-sm text-body">
                      {files.length} file{files.length !== 1 ? 's' : ''} · {totalPages} pages · {(totalSize / 1024 / 1024).toFixed(2)} MB
                    </div>
                    <button
                      type="button"
                      onClick={clearFiles}
                      className="font-mono text-code-sm text-outline hover:text-primary transition-colors underline decoration-dotted"
                    >
                      Clear All
                    </button>
                  </div>

                  {/* Action Elements */}
                  <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                    <div className="relative w-full sm:w-56">
                      <input
                        type="text"
                        value={outputName}
                        onChange={(e) => setOutputName(e.target.value)}
                        placeholder="pdfjoinly-merged.pdf"
                        className="w-full bg-surface text-heading font-mono text-code-md px-3 py-2 pr-8 rounded-lg border border-slate-200 focus:outline-none focus:border-primary transition-colors"
                      />
                      <span className="absolute right-2.5 top-2.5 pointer-events-none text-outline">
                        <Icon name="edit" size={16} />
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={merge}
                      disabled={isRunning}
                      className="w-full sm:w-auto bg-primary-container hover:bg-primary text-on-primary font-semibold text-body-sm px-5 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0 disabled:opacity-50"
                    >
                      <Icon name="call_merge" size={18} />
                      <span>{isRunning ? 'Merging…' : `Merge ${files.length} PDF${files.length !== 1 ? 's' : ''}`}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 3. Below-the-Fold SEO & Educational Sections */}
          <section className="max-w-4xl mx-auto w-full">
            {/* 3-Step Strip */}
            <div className="mb-14">
              <div className="text-center mb-8">
                <span className="font-mono text-code-sm uppercase tracking-wider text-primary font-semibold">How It Works</span>
                <h2 className="text-headline-md md:text-headline-lg font-bold text-heading mt-1 tracking-tight">3 Simple Steps to Merge Offline</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary-fixed text-primary font-mono text-code-md font-bold flex items-center justify-center shrink-0">
                    01
                  </div>
                  <div>
                    <h3 className="font-semibold text-body-md text-heading">Add Your PDFs</h3>
                    <p className="text-body-sm text-body mt-1 leading-relaxed">
                      Select or drop multi-page PDFs from your phone, iCloud, Google Drive, or desktop storage.
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary-fixed text-primary font-mono text-code-md font-bold flex items-center justify-center shrink-0">
                    02
                  </div>
                  <div>
                    <h3 className="font-semibold text-body-md text-heading">Drag to Set Order</h3>
                    <p className="text-body-sm text-body mt-1 leading-relaxed">
                      Rearrange files instantly using intuitive touch drag handles or one-click arrow controls.
                    </p>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary-fixed text-primary font-mono text-code-md font-bold flex items-center justify-center shrink-0">
                    03
                  </div>
                  <div>
                    <h3 className="font-semibold text-body-md text-heading">Merge &amp; Download</h3>
                    <p className="text-body-sm text-body mt-1 leading-relaxed">
                      Local WebAssembly stitches the binary pages directly in memory for lightning download.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Card Privacy & Speed Bento Grid */}
            <div className="mb-14">
              <div className="text-center mb-8">
                <span className="font-mono text-code-sm uppercase tracking-wider text-secondary font-semibold">Architectural Integrity</span>
                <h2 className="text-headline-md md:text-headline-lg font-bold text-heading mt-1 tracking-tight">Engineered for Technical Calm</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-3">
                      <Icon name="lock" size={20} />
                    </div>
                    <h4 className="font-semibold text-body-md text-heading mb-1">Zero Cloud Uploads</h4>
                    <p className="text-body-sm text-body leading-relaxed">
                      Documents never travel across network cables. Fully compliant with strict corporate GDPR and HIPAA mandates.
                    </p>
                  </div>
                  <div className="mt-4 pt-2">
                    <span className="font-mono text-[11px] text-secondary font-semibold bg-secondary-container/30 px-2 py-0.5 rounded">
                      Air-gapped safety
                    </span>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center mb-3">
                      <Icon name="no_accounts" size={20} />
                    </div>
                    <h4 className="font-semibold text-body-md text-heading mb-1">No Account or Paywall</h4>
                    <p className="text-body-sm text-body leading-relaxed">
                      No email captures, no stealth subscriptions, and zero arbitrary daily page caps. Free forever.
                    </p>
                  </div>
                  <div className="mt-4 pt-2">
                    <span className="font-mono text-[11px] text-tertiary font-semibold bg-tertiary-fixed/50 px-2 py-0.5 rounded">
                      Frictionless utility
                    </span>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded-lg bg-primary-fixed text-primary flex items-center justify-center mb-3">
                      <Icon name="high_quality" size={20} />
                    </div>
                    <h4 className="font-semibold text-body-md text-heading mb-1">100% Vector Quality</h4>
                    <p className="text-body-sm text-body leading-relaxed">
                      Vectors, print-resolution typography, hyperlinks, and document bookmarks stay crisp without recompression.
                    </p>
                  </div>
                  <div className="mt-4 pt-2">
                    <span className="font-mono text-[11px] text-primary font-semibold bg-primary-fixed/50 px-2 py-0.5 rounded">
                      Zero lossy artifacts
                    </span>
                  </div>
                </div>

                <div className="bg-surface rounded-xl p-5 shadow-sm border border-slate-100/80 flex flex-col justify-between">
                  <div>
                    <div className="w-9 h-9 rounded-lg bg-surface-container-high text-heading flex items-center justify-center mb-3">
                      <Icon name="wifi_off" size={20} />
                    </div>
                    <h4 className="font-semibold text-body-md text-heading mb-1">Works Completely Offline</h4>
                    <p className="text-body-sm text-body leading-relaxed">
                      Cut your Wi-Fi or turn on Airplane mode. The cached client-side binary bundle processes tasks uninterrupted.
                    </p>
                  </div>
                  <div className="mt-4 pt-2">
                    <span className="font-mono text-[11px] text-body font-semibold bg-surface-container px-2 py-0.5 rounded">
                      Service-worker ready
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="mb-12 max-w-3xl mx-auto">
              <div className="text-center mb-8">
                <span className="font-mono text-code-sm uppercase tracking-wider text-outline font-semibold">Common Questions</span>
                <h2 className="text-headline-md md:text-headline-lg font-bold text-heading mt-1 tracking-tight">Frequently Asked Questions</h2>
              </div>
              <div className="space-y-3">
                {MERGE_FAQS.map((faq) => (
                  <details key={faq.q} className="group bg-surface rounded-xl shadow-sm border border-slate-100/80 overflow-hidden transition-all">
                    <summary className="w-full px-5 py-4 flex items-center justify-between text-left gap-3 cursor-pointer list-none select-none font-semibold text-body-md text-heading">
                      <span>{faq.q}</span>
                      <Icon name="expand_more" size={20} className="text-outline transition-transform duration-200 group-open:rotate-180 shrink-0" />
                    </summary>
                    <div className="px-5 pb-4 pt-1 text-body-sm text-body leading-relaxed">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>

            {/* Trust Footer Mini Banner */}
            <div className="max-w-3xl mx-auto p-5 rounded-xl bg-surface-low border border-slate-200/50 text-center flex flex-col items-center gap-1.5 shadow-inner">
              <div className="flex items-center gap-1.5 text-secondary font-mono text-code-sm font-semibold">
                <Icon name="verified" size={16} />
                <span>Client-Side Cryptographic Guarantee</span>
              </div>
              <p className="text-body-sm text-body max-w-md">
                All PDF operations run completely in WebAssembly sandboxed memory. Verify via your browser Developer Tools network inspector.
              </p>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
