import { Link } from 'react-router-dom';
import { Hero } from '@/components/layout/Hero';

export function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 md:px-6">
      <Hero title="About PDFJoinly" description="PDF tools for everyday document tasks." />
      <div className="rounded-xl border border-border bg-surface p-6 text-body-md leading-relaxed text-body shadow-sm">
        <p>PDFJoinly is a collection of browser-based tools for working with PDF documents, including merging and splitting files.</p>
        <p className="mt-4">PDFJoinly is owned by omegapitechnologies, based in Nigeria.</p>
        <p className="mt-4">Have a question or feedback? Visit our <Link to="/contact" className="text-primary-container underline">contact page</Link>.</p>
      </div>
    </main>
  );
}
