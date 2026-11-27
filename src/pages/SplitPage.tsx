import { useCallback, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/app/store';
import { Icon } from '@/features/ui/Icon';
import { Dropzone } from '@/features/files/Dropzone';
import { formatFileSize } from '@/features/files/validate';
import { SplitModePicker } from '@/features/split/SplitModePicker';
import { RangeInput } from '@/features/split/RangeInput';
import { PageGrid } from '@/features/split/PageGrid';
import { useSplitJob } from '@/features/split/useSplitJob';
import { pagesFromRanges } from '@/features/split/rangeUtils';
import { parseRanges } from '@/core/parse/ranges';
import { MESSAGES } from '@/core/messages';
import { Button } from '@/features/ui/Button';
import { ProgressBar } from '@/features/ui/ProgressBar';
import { Meta } from '@/seo/Meta';
import { SEO_ROUTES } from '@/seo/routes';

const seo = SEO_ROUTES.find((route) => route.path === '/split-pdf');

export function SplitPage() {
  const files = useAppStore((s) => s.files);
  const file = files[0];
  const fileId = file?.id;

  const mode = useAppStore((s) => s.split.mode);
  const selectedPages = useAppStore((s) => s.split.selectedPages);
  const rangeInput = useAppStore((s) => s.split.rangeInput);
  const interval = useAppStore((s) => s.split.interval);
  const status = useAppStore((s) => s.split.status);
  const progress = useAppStore((s) => s.split.progress);

  const setSplitMode = useAppStore((s) => s.setSplitMode);
  const togglePage = useAppStore((s) => s.togglePage);
  const selectPages = useAppStore((s) => s.selectPages);
  const clearSelectedPages = useAppStore((s) => s.clearSelectedPages);
  const setRangeInput = useAppStore((s) => s.setRangeInput);
  const setInterval = useAppStore((s) => s.setInterval);
  const resetSplitJob = useAppStore((s) => s.resetSplitJob);
  const removeFile = useAppStore((s) => s.removeFile);

  const { split } = useSplitJob();

  // A new file invalidates any page selection or range from the previous one.
  useEffect(() => {
    if (!fileId) return;
    clearSelectedPages();
    setRangeInput('');
    setSplitMode('extract');
    resetSplitJob();
  }, [fileId, clearSelectedPages, setRangeInput, setSplitMode, resetSplitJob]);

  const parsed = useMemo(
    () => (file && file.pages > 0 ? parseRanges(rangeInput, file.pages) : { ranges: [], errors: [] }),
    [file, rangeInput]
  );

  const highlightedPages = useMemo(() => {
    if (mode === 'extract') return selectedPages;
    if (mode === 'range') return pagesFromRanges(parsed.ranges);
    return new Set<number>();
  }, [mode, selectedPages, parsed.ranges]);

  const handleTogglePage = useCallback(
    (page: number) => {
      if (mode === 'extract') {
        togglePage(page);
        return;
      }
      if (mode === 'range' && file) {
        const current = pagesFromRanges(parseRanges(rangeInput, file.pages).ranges);
        if (current.has(page)) current.delete(page);
        else current.add(page);
        setRangeInput([...current].sort((a, b) => a - b).join(', '));
      }
    },
    [mode, togglePage, rangeInput, file, setRangeInput]
  );

  const validInterval =
    Number.isInteger(interval) && interval >= 1 && Boolean(file && interval <= file.pages);
  const canSplit = Boolean(
    file &&
      file.pages > 1 &&
      status !== 'running' &&
      (mode === 'burst' ||
        (mode === 'interval' && validInterval) ||
        (mode === 'extract' && selectedPages.size > 0) ||
        (mode === 'range' && parsed.ranges.length > 0))
  );

  const isRunning = status === 'running';
  const selectionHint =
    mode === 'burst'
      ? 'Creates one PDF per page, packaged in a ZIP.'
      : mode === 'interval'
        ? `Groups pages into chunks of ${interval} page${interval === 1 ? '' : 's'}.`
        : `${highlightedPages.size} page${highlightedPages.size === 1 ? '' : 's'} selected — multiple outputs download as a ZIP.`;

  return (
    <>
      <Meta />
      <main className="max-w-workspace mx-auto px-4 pt-5 pb-8 md:px-6 lg:px-10">
        <section className="text-center mb-10">
          <h1 className="text-display text-heading">
            {seo?.h1 ?? 'Split PDF Pages by Range or Interval'}
          </h1>
          <p className="text-body-md md:text-body-lg mt-4 max-w-2xl mx-auto text-body">
            Extract pages, split by range or interval, or burst every page into its own PDF.
          </p>
        </section>

        <section className="bg-surface border border-border rounded-xl p-4 md:p-6 shadow-sm">
          <h2 className="text-headline-sm mb-4 flex items-center gap-2 text-heading">
            <Icon name="description" size={20} className="text-primary" />
            PDF to Split
          </h2>

          <Dropzone multiple={false} replace />

          {file && (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-canvas px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-heading" title={file.name}>
                  {file.name}
                </span>
                <span className="font-mono text-xs text-body">
                  {file.pages > 0 ? `${file.pages} pages` : 'Page count unavailable'} ·{' '}
                  {formatFileSize(file.size)}
                </span>
                <Button variant="ghost" size="sm" onClick={() => removeFile(file.id)}>
                  Remove
                </Button>
              </div>

              {file.pages === 1 && (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm text-heading">{MESSAGES.split.singlePageGuard}</p>
                  <Link to="/merge-pdf" className="mt-3 inline-block">
                    <Button variant="primary" size="sm">
                      Switch to Merge PDF
                    </Button>
                  </Link>
                </div>
              )}

              {file.pages === 0 && (
                <p className="mt-4 text-sm text-error">
                  Could not read this PDF. Please remove it and choose a valid file.
                </p>
              )}

              {file.pages > 1 && (
                <>
                  <div className="mt-6">
                    <SplitModePicker mode={mode} onChange={setSplitMode} />
                  </div>

                  {(mode === 'extract' || mode === 'range') && (
                    <div className="mt-5">
                      {mode === 'extract' ? (
                        <>
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm text-body">
                              Click pages to select the ones you want to keep.
                            </p>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  selectPages(Array.from({ length: file.pages }, (_, i) => i + 1))
                                }
                              >
                                Select All
                              </Button>
                              <Button variant="ghost" size="sm" onClick={clearSelectedPages}>
                                Clear
                              </Button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="mb-3 max-w-xl">
                          <RangeInput
                            value={rangeInput}
                            onChange={setRangeInput}
                            pageCount={file.pages}
                            errors={parsed.errors}
                            disabled={isRunning}
                          />
                          <p className="mt-1 text-xs text-body">
                            Tip: click a page thumbnail below to add or remove it.
                          </p>
                        </div>
                      )}

                      <PageGrid
                        file={file.file}
                        pageCount={file.pages}
                        selectedPages={highlightedPages}
                        onTogglePage={handleTogglePage}
                        selectable={!isRunning}
                      />
                    </div>
                  )}

                  {mode === 'interval' && (
                    <div className="mt-5 max-w-sm">
                      <label className="block text-sm font-medium text-heading mb-2" htmlFor="split-interval">
                        Pages per PDF
                      </label>
                      <input
                        id="split-interval"
                        type="number"
                        min={1}
                        max={file.pages}
                        value={interval}
                        onChange={(e) => setInterval(Number(e.target.value))}
                        disabled={isRunning}
                        className="w-full px-3 py-2 border border-border rounded-md font-mono text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                      />
                      <p className="mt-1.5 text-xs text-body">
                        Pages are grouped in order: 1–{interval}, {interval + 1}–{interval * 2}, and so on.
                      </p>
                      <div className="mt-4">
                        <PageGrid
                          file={file.file}
                          pageCount={file.pages}
                          selectedPages={highlightedPages}
                          onTogglePage={handleTogglePage}
                          selectable={false}
                        />
                      </div>
                    </div>
                  )}

                  {mode === 'burst' && (
                    <div className="mt-5">
                      <div className="rounded-lg border border-border bg-canvas p-4 text-sm text-body">
                        Every page becomes its own PDF. All generated files are packaged into one ZIP.
                      </div>
                      <div className="mt-4">
                        <PageGrid
                          file={file.file}
                          pageCount={file.pages}
                          selectedPages={highlightedPages}
                          onTogglePage={handleTogglePage}
                          selectable={false}
                        />
                      </div>
                    </div>
                  )}

                  {isRunning && (
                    <div className="mt-5">
                      <ProgressBar progress={progress} />
                      <p className="mt-1 text-xs font-mono text-body">{Math.round(progress)}%</p>
                    </div>
                  )}

                  <div className="sticky bottom-4 mt-6 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-lg sm:flex-row sm:items-center">
                    <div className="flex-1 text-sm text-body">{selectionHint}</div>
                    <Button onClick={split} disabled={!canSplit} className="px-6 py-3">
                      <Icon name="content_cut" size={18} />
                      {isRunning ? 'Splitting…' : MESSAGES.split.commitButton}
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </main>
    </>
  );
}
