import { useEffect, useRef, useState } from 'react';
import { renderPageThumbnail } from '@/core/thumbs/pdfjs';
import { useIntersectionObserver } from '@/features/ui/useIntersectionObserver';

interface PdfThumbnailProps {
  file: File;
  className?: string;
}

export function PdfThumbnail({ file, className = '' }: PdfThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { ref: containerRef, isVisible } = useIntersectionObserver();
  const [rendered, setRendered] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isVisible || rendered || failed || !canvasRef.current) return;

    let cancelled = false;
    renderPageThumbnail(file, 1, canvasRef.current)
      .then(() => {
        if (!cancelled) setRendered(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => { cancelled = true; };
  }, [file, isVisible, rendered, failed]);

  return (
    <div
      ref={containerRef}
      className={`flex items-center justify-center overflow-hidden bg-slate-100 rounded ${className}`}
    >
      <canvas ref={canvasRef} className="max-w-full max-h-full" aria-label={`Preview of ${file.name}`} />
      {failed && <span className="text-xs text-body">No preview</span>}
    </div>
  );
}
