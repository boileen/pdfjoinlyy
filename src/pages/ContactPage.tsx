import { Hero } from '@/components/layout/Hero';

export function ContactPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 md:px-6">
      <Hero title="Contact us" description="Questions or feedback about PDFJoinly? Get in touch." />
      <div className="rounded-xl border border-border bg-surface p-6 text-body-md leading-relaxed text-body shadow-sm">
        <p>PDFJoinly is owned by omegapitechnologies, based in Nigeria.</p>
        <p className="mt-4">Email: <a className="break-all text-primary-container underline" href="mailto:omegapitechnologies@gmail.com">omegapitechnologies@gmail.com</a></p>
      </div>
    </main>
  );
}
