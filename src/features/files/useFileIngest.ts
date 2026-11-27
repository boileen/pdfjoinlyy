import { useCallback } from 'react';
import { isValidPDF } from './validate';

const MAX_FILES = 25;
const SOFT_MEMORY_LIMIT_MB = 150;

export function useFileIngest(
  onFilesValidated: (files: File[]) => void,
  onError: (message: string) => void
) {
  const validateAndQueue = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const totalSize = fileArray.reduce((acc, f) => acc + f.size, 0);

    if (fileArray.length > MAX_FILES) {
      onError(`Maximum ${MAX_FILES} files per session.`);
      return;
    }

    if (totalSize > SOFT_MEMORY_LIMIT_MB * 1024 * 1024) {
      onError(`Total size exceeds soft warning of ${SOFT_MEMORY_LIMIT_MB} MB.`);
    }

    const validFiles: File[] = [];
    for (const file of fileArray) {
      const isPdf = await isValidPDF(file);
      if (!isPdf) {
        onError(`"${file.name}" is not a valid PDF.`);
        continue;
      }
      validFiles.push(file);
    }

    onFilesValidated(validFiles);
  }, [onFilesValidated, onError]);

  return { validateAndQueue };
}
