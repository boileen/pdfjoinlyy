export interface RouteSEO {
  path: string;
  title: string;
  description: string;
  h1: string;
  keyword: string;
}

export const SEO_ROUTES: RouteSEO[] = [
  {
    path: '/',
    title: 'Merge & Split PDF Online — Free Tools | PDFJoinly',
    description:
      'Combine multiple PDFs or split PDF pages with browser-based tools. Choose a tool and download the result.',
    h1: 'Merge & Split PDF Files Online',
    keyword: 'merge and split pdf online',
  },
  {
    path: '/merge-pdf',
    title: 'Merge PDF Files Online | PDFJoinly',
    description:
      'Merge multiple PDF files into one clean file. Reorder before merging and download the result.',
    h1: 'Merge PDF Files Online',
    keyword: 'merge pdf combine pdf files',
  },
  {
    path: '/split-pdf',
    title: 'Split PDF Pages Online | PDFJoinly',
    description:
      'Split PDF pages by range, interval, or burst all pages. Download separate files or a ZIP.',
    h1: 'Split PDF Pages by Range or Interval',
    keyword: 'split pdf separate pdf pages',
  },
  {
    path: '/tools',
    title: 'All PDF Tools | PDFJoinly',
    description:
      'Browse PDF tools for organising, converting, editing, and protecting PDFs. Search or filter by category.',
    h1: 'All PDF tools in one place',
    keyword: 'pdf tools online browser',
  },
  {
    path: '/blog',
    title: 'PDF Guides & Tutorials | PDFJoinly',
    description:
      'Practical guides for merging, splitting, compressing, and managing PDF files with browser-based tools.',
    h1: 'PDF guides that get to the point',
    keyword: 'pdf guides pdf tutorials',
  },
  {
    path: '/about',
    title: 'About PDFJoinly',
    description: 'Learn about PDFJoinly and its owner, omegapitechnologies.',
    h1: 'About PDFJoinly',
    keyword: 'about PDFJoinly',
  },
  {
    path: '/contact',
    title: 'Contact | PDFJoinly',
    description: 'Contact omegapitechnologies with questions or feedback about PDFJoinly.',
    h1: 'Contact us',
    keyword: 'contact PDFJoinly',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy | PDFJoinly',
    description: 'Learn about privacy and website services when using PDFJoinly.',
    h1: 'Privacy Policy',
    keyword: 'PDFJoinly privacy policy',
  },
];

export function getSEOForPath(path: string): RouteSEO | undefined {
  return SEO_ROUTES.find((r) => r.path === path);
}
