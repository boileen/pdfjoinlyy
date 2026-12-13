import { Link } from 'react-router-dom';

const LICENSES = [
  { label: 'qpdf-run', href: '/licenses/qpdf-run.txt' },
  { label: 'Tesseract.js', href: '/licenses/tesseract.txt' },
  { label: 'Tesseract.js core', href: '/licenses/tesseract.js-core.txt' },
  { label: 'sRGB profile', href: '/licenses/srgb.txt' },
] as const;

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface-lowest">
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Link to="/" className="inline-flex items-center" aria-label="PDFJoinly home">
              <img
                src="/brand-logo.png"
                alt="PDFJoinly"
                className="h-8 w-auto object-contain flex-shrink-0"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            </Link>
            <p className="text-body-sm mt-3 leading-relaxed text-body">
              100% Client-side WebAssembly PDF engine.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-10 gap-y-6 text-body-sm"
          >
            <div className="flex flex-col gap-2">
              <span className="text-code-sm uppercase tracking-wider text-outline">Explore</span>
              <Link to="/tools" className="text-body transition-colors hover:text-primary">
                All PDF tools
              </Link>
              <Link to="/merge-pdf" className="text-body transition-colors hover:text-primary">
                Merge PDF
              </Link>
              <Link to="/split-pdf" className="text-body transition-colors hover:text-primary">
                Split PDF
              </Link>
              <Link to="/blog" className="text-body transition-colors hover:text-primary">
                Blog
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-code-sm uppercase tracking-wider text-outline">About & contact</span>
              <Link to="/about" className="text-body transition-colors hover:text-primary hover:underline">
                About
              </Link>
              <Link to="/contact" className="text-body transition-colors hover:text-primary hover:underline">
                Contact
              </Link>
              <Link
                to="/privacy-policy"
                className="text-body transition-colors hover:text-primary hover:underline"
              >
                Privacy Policy
              </Link>
            </div>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-4 text-code-sm text-outline sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} PDFJoinly</span>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>Third-party licences:</span>
            {LICENSES.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-primary"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
