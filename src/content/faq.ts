export const FAQS = [
  {
    question: 'Is there a page or file limit?',
    answer:
      'You can merge up to 25 PDFs per session. Very large files are limited by available browser memory.',
  },
  {
    question: 'Does merging reduce PDF quality?',
    answer:
      'No. Merging uses pdf-lib to arrange the original pages directly, preserving selectable text, links, and vector graphics.',
  },
  {
    question: 'Can I reorder files before combining?',
    answer:
      'Yes. Drag file cards to set the exact merge order, or use Move Up / Move Down / Sort A–Z.',
  },
  {
    question: 'Does it work on Mac, Windows, and mobile?',
    answer: 'Yes. PDFJoinly runs in a modern web browser on any of those platforms.',
  },
  {
    question: 'Do I need to be online?',
    answer:
      'Yes. The app files, fonts, and tool libraries are loaded from the web host each time you open the page.',
  },
  {
    question: 'Can I open password-protected PDFs?',
    answer:
      'Unlock the file with a PDF reader first, then add it here. The Unlock tool is for PDFs whose password you already know.',
  },
] as const;
