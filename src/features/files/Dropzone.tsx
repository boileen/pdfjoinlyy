import { useCallback, useState, useRef } from 'react';
import { useAppStore } from '@/app/store';
import { useFileIngest } from './useFileIngest';
import { getPdfPageCount } from '@/core/thumbs/pdfjs';
import { MESSAGES } from '@/core/messages';
import { Icon } from '@/features/ui/Icon';

interface DropzoneProps {
  multiple?: boolean;
  active?: boolean;
  replace?: boolean;
}

export function Dropzone({ multiple = true, active = false, replace = false }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addFiles = useAppStore((s) => s.addFiles);
  const clearFiles = useAppStore((s) => s.clearFiles);
  const addToast = useAppStore((s) => s.addToast);

  const handleValidated = useCallback(async (files: File[]) => {
    const accepted = multiple ? files : files.slice(0, 1);
    if (accepted.length === 0) return;

    if (replace) clearFiles();

    for (const file of accepted) {
      try {
        const pages = await getPdfPageCount(file);
        addFiles([file], pages);
      } catch {
        addFiles([file], 0);
        addToast(MESSAGES.errors.unsupportedFile, 'error');
      }
    }
  }, [addFiles, addToast, clearFiles, multiple, replace]);

  const { validateAndQueue } = useFileIngest(
    handleValidated,
    useCallback((msg) => addToast(msg, 'error'), [addToast])
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      validateAndQueue(e.dataTransfer.files);
    },
    [validateAndQueue]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        validateAndQueue(e.target.files);
        e.target.value = ''; // allow re-selecting the same file
      }
    },
    [validateAndQueue]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }, []);

  const highlighted = active || isDragging;

  return (
    <div
      className={`group relative rounded-xl border border-dashed py-8 px-6 text-center shadow-inner transition-all cursor-pointer ${
        highlighted
          ? 'border-primary-container bg-primary-fixed/35 ring-2 ring-primary/20'
          : 'border-outline-variant/60 bg-primary-fixed/20 hover:bg-primary-fixed/30'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={(e) => {
        // Prevent re-triggering if the button was clicked
        if ((e.target as HTMLElement).closest('button, label')) return;
        fileInputRef.current?.click();
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple={multiple}
        onChange={handleChange}
        className="sr-only"
        id="pdf-dropzone-input"
      />
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-fixed text-primary-container shadow-sm transition-transform group-hover:scale-105">
        <Icon name="library_add" size={26} />
      </div>
      <div className="mb-2 text-body-md font-semibold text-heading">
        {MESSAGES.dropzone.title} {MESSAGES.dropzone.subtitle}
      </div>
      <label htmlFor="pdf-dropzone-input" className="inline-block cursor-pointer">
        <span className="inline-flex items-center gap-2 rounded-xl bg-primary-container px-5 py-2.5 text-body-sm font-semibold text-on-primary shadow-sm transition-all hover:bg-primary active:scale-95">
          <Icon name="add_circle" size={18} />
          <span>{multiple ? 'Select PDF Files' : 'Select PDF File'}</span>
        </span>
      </label>
      <div className="mt-2 text-code-sm font-medium text-outline">
        {MESSAGES.dropzone.processing}
      </div>
    </div>
  );
}
