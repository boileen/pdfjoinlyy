import { useEffect, useRef, useState } from 'react';
import { renderPageThumbnail } from '@/core/thumbs/pdfjs';
import { Icon } from '@/features/ui/Icon';
import { useIntersectionObserver } from '@/features/ui/useIntersectionObserver';

interface PageGridProps {
  file: File;
  pageCount: number;
  selectedPages: Set<number>;
  onTogglePage: (page: number) => void;
  selectable?: boolean;
}

export function PageGrid({
  file,
  pageCount,
  selectedPages,
  onTogglePage,
  selectable = true,
}: PageGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 max-h-[520px] overflow-y-auto p-1">
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
        <PageTile
          key={`${file.name}-${page}`}
          file={file}
          page={page}
          selected={selectedPages.has(page)}
          onToggle={onTogglePage}
          selectable={selectable}
        />
      ))}
    </div>
  );
}

interface PageTileProps {
  file: File;
  page: number;
  selected: boolean;
  onToggle: (page: number) => void;
  selectable: boolean;
}

function PageTile({ file, page, selected, onToggle, selectable }: PageTileProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { ref: containerRef, isVisible } = useIntersectionObserver<HTMLButtonElement>({
    rootMargin: '120px',
  });
  const [rendered, setRendered] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isVisible || rendered || failed || !canvasRef.current) return;

    let cancelled = false;
    renderPageThumbnail(file, page, canvasRef.current)
      .then(() => {
        if (!cancelled) setRendered(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [file, page, isVisible, rendered, failed]);

  return (
    <button
      ref={containerRef}
      type="button"
      disabled={!selectable}
      onClick={() => selectable && onToggle(page)}
      aria-pressed={selectable ? selected : undefined}
      aria-label={`${selected ? 'Deselect' : 'Select'} page ${page}`}
      className={`relative block aspect-[3/4] rounded-lg overflow-hidden border-2 transition disabled:opacity-100 ${
        selected ? 'border-primary ring-2 ring-primary/30' : 'border-border'
      } ${selectable ? 'hover:border-primary cursor-pointer' : 'cursor-default'}`}
    >
      <span className="absolute inset-0 flex items-center justify-center bg-slate-100">
        <canvas
          ref={canvasRef}
          className={`max-w-full max-h-full ${rendered ? '' : 'invisible'}`}
        />
        {!rendered && !failed && (
          <span className="absolute text-xs text-body animate-pulse">Loading…</span>
        )}
        {failed && <span className="absolute text-xs text-body">No preview</span>}
      </span>

      <span className="absolute top-1 left-1 rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] text-heading">
        {page}
      </span>

      {selected && (
        <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
          <Icon name="check" size={12} />
        </span>
      )}
    </button>
  );
}
