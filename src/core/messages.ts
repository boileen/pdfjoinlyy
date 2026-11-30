export const MESSAGES = {
  dropzone: {
    title: 'Drag & drop your PDF files here',
    subtitle: 'or click to browse',
    processing: 'Choose PDF files to continue.',
  },
  merge: {
    outputNamePlaceholder: 'pdfjoinly-merged.pdf',
    commitButton: 'Merge PDFs',
    clearAll: 'Clear All',
    queueHeader: 'Files to Merge',
  },
  split: {
    commitButton: 'Split & Download',
    singlePageGuard:
      'This document only contains 1 page. Switch to Merge PDF to combine it with other files.',
    rangePlaceholder: '1-3, 5, 8-12',
  },
  errors: {
    unsupportedFile: 'Unsupported file. Please select valid .PDF documents only.',
    passwordProtected:
      'This PDF is password-protected. Please unlock it before merging or splitting.',
    rangeOutOfBounds: 'Page number out of range for this document.',
    rangeMalformed: 'Invalid range format. Use examples like 1-3, 5, 8-12.',
  },
} as const;
