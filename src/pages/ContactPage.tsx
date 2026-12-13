import { Hero } from '@/components/layout/Hero';
import { Icon } from '@/features/ui/Icon';

export function ContactPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 md:px-6">
      <Hero title="Contact us" description="Questions or feedback about PDFJoinly? Get in touch." />
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm" aria-labelledby="contact-heading">
        <div className="p-6 sm:p-8">
          <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-primary">
            <Icon name="mail" size={24} />
          </span>
          <h2 id="contact-heading" className="text-headline-md text-heading">Send us a message</h2>
          <p className="mt-2 max-w-xl text-body-md leading-relaxed text-body">
            Whether you need help with a tool or have feedback about PDFJoinly, we'd be glad to hear from you.
          </p>
          <div className="mt-6 rounded-xl border border-border bg-surface-low p-4 sm:p-5">
            <p className="text-body-sm font-medium text-heading">Email</p>
            <a href="mailto:omegapitechnologies@gmail.com" className="mt-1 inline-block break-all text-body-md text-primary-container hover:underline">
              omegapitechnologies@gmail.com
            </a>
          </div>
          <a href="mailto:omegapitechnologies@gmail.com" className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-5 py-3 text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary">
            Email us
            <Icon name="arrow_forward" size={16} />
          </a>
        </div>
        <div className="border-t border-border bg-surface-low px-6 py-4 text-body-sm text-body sm:px-8">
          PDFJoinly is owned by omegapitechnologies, based in Nigeria.
        </div>
      </section>
    </main>
  );
}
