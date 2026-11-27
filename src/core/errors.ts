export const ERROR_MESSAGES: Record<string, string> = {
  ENCRYPTED:
    'This PDF is password-protected. Please unlock it before merging or splitting.',
  CORRUPT: 'Unsupported file. Please select valid .PDF documents only.',
  RANGE_OUT_OF_BOUNDS: 'Page number out of range for this document.',
  RANGE_MALFORMED: 'Invalid range format. Use examples like 1-3, 5, 8-12.',
  TOO_LARGE: 'Total file size exceeds the recommended 150 MB limit.',
  ZIP_FAILED: 'Could not package the split files. Please try again.',
  WORKER_CANCELLED: 'Operation cancelled.',
};

export function getErrorMessage(code: string): string {
  return ERROR_MESSAGES[code] || 'An unexpected error occurred.';
}
