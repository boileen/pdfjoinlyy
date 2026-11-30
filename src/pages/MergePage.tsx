import { useAppStore } from '@/app/store';
import { Icon } from '@/features/ui/Icon';
import { Dropzone } from '@/features/files/Dropzone';
import { MergeQueue } from '@/features/merge/MergeQueue';
import { useMergeJob } from '@/features/merge/useMergeJob';
import { Button } from '@/features/ui/Button';
import { ProgressBar } from '@/features/ui/ProgressBar';
import { Meta } from '@/seo/Meta';
import { SEO_ROUTES } from '@/seo/routes';

const seo = SEO_ROUTES.find((r) => r.path === '/merge-pdf')!;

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
      <main className="max-w-workspace mx-auto px-4 pt-5 pb-8 md:px-6 lg:px-10">
        <section className="text-center mb-10">
          <h1 className="text-display text-heading">
            {seo.h1}
          </h1>
          <p className="text-body-md md:text-body-lg mt-4 max-w-2xl mx-auto text-body">
            Combine multiple PDFs into one clean file. Drag to reorder before you merge.
          </p>
        </section>

        <section className="bg-surface border border-border rounded-xl p-4 md:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-headline-sm flex items-center gap-2 text-heading">
              <Icon name="file_stack" size={20} className="text-primary" />
              Files to Merge
            </h2>
            <div className="flex gap-2">
              {files.length > 0 && (
                <>
                  <Button variant="ghost" size="sm" onClick={sortFilesAZ}>Sort A–Z</Button>
                  <Button variant="destructive" size="sm" onClick={clearFiles}>Clear All</Button>
                </>
              )}
            </div>
          </div>

          <Dropzone />

          {files.length > 0 && (
            <>
              <div className="mt-6">
                <MergeQueue />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-body">
                <span className="font-mono">
                  {files.length} file{files.length !== 1 ? 's' : ''} · {totalPages} pages
                </span>
                <span className="text-border">|</span>
                <span className="font-mono">{(totalSize / 1024 / 1024).toFixed(2)} MB</span>
              </div>

              {isRunning && (
                <div className="mt-4">
                  <ProgressBar progress={jobProgress} />
                  <p className="text-xs text-body font-mono mt-1">{Math.round(jobProgress)}%</p>
                </div>
              )}
            </>
          )}
        </section>

        {files.length > 0 && (
          <div className="sticky bottom-4 mt-6 bg-surface border border-border rounded-xl p-4 shadow-lg flex flex-col sm:flex-row gap-3 sm:items-center">
            <label className="flex-1 text-sm">
              <span className="block text-body mb-1">Output filename</span>
              <input
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                placeholder="pdfjoinly-merged.pdf"
                className="w-full px-3 py-2 border border-border rounded-md font-mono text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <Button onClick={merge} disabled={isRunning} className="px-6 py-3">
              <Icon name="download" size={18} />
              {isRunning ? 'Merging…' : `Merge ${files.length} PDF${files.length !== 1 ? 's' : ''}`}
            </Button>
          </div>
        )}
      </main>
    </>
  );
}
