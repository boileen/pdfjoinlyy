import { useCallback, useState } from 'react';
import { useAppStore } from '@/app/store';
import { useFileIngest } from './useFileIngest';
import { getPdfPageCount } from '@/core/thumbs/pdfjs';
import { MESSAGES } from '@/core/messages';

interface DropzoneProps {
  multiple?: boolean;
  active?: boolean;
  replace?: boolean;
}

export function Dropzone({ multiple = true, active = false, replace = false }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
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
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
        highlighted ? 'border-primary bg-primary-tint' : 'border-border bg-surface'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept="application/pdf,.pdf"
        multiple={multiple}
        onChange={handleChange}
        className="sr-only"
        id="pdf-dropzone-input"
      />
      <label htmlFor="pdf-dropzone-input" className="inline-block cursor-pointer">
        <span className="inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all bg-primary text-white hover:bg-primary-hover px-4 py-2 text-sm">
          {multiple ? 'Select PDF Files' : 'Select PDF File'}
        </span>
      </label>
      <p className="mt-3 text-sm text-body">
        {MESSAGES.dropzone.title} {MESSAGES.dropzone.subtitle}
      </p>
      <p className="mt-1 text-xs text-body">{MESSAGES.dropzone.processing}</p>
    </div>
  );
}
