import { Hero } from '@/components/layout/Hero';

export function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 md:px-6">
      <Hero
        eyebrow="Legal"
        title="Privacy Policy"
        description="Information about privacy when using PDFJoinly."
      />

      <div className="space-y-6 rounded-xl border border-border bg-surface p-6 text-body-md leading-relaxed text-body shadow-sm">
        <section><h2 className="text-headline-sm text-heading">Who operates PDFJoinly</h2>
          <p className="mt-2">PDFJoinly is owned by omegapitechnologies, based in Nigeria. For privacy questions, email <a className="break-all text-primary-container underline" href="mailto:omegapitechnologies@gmail.com">omegapitechnologies@gmail.com</a>.</p>
        </section>
        <section><h2 className="text-headline-sm text-heading">Your documents</h2>
          <p className="mt-2">PDFJoinly is designed to process files in your browser. Your browser downloads the resources needed to run the site and its tools.</p>
        </section>
        <section><h2 className="text-headline-sm text-heading">Website services and measurement</h2>
          <p className="mt-2">The website loads Google Tag Manager, which can be used to run analytics or other third-party tags. Depending on how those tags are configured, they may use cookies or collect information about your device or visits. Our hosting provider and other services involved in delivering the site may also receive technical information such as your IP address.</p>
        </section>
        <section><h2 className="text-headline-sm text-heading">Contacting us</h2>
          <p className="mt-2">If you email us, we receive your email address and the contents of your message so that we can respond. Please avoid sending sensitive documents unless necessary.</p>
        </section>
        <section><h2 className="text-headline-sm text-heading">Questions</h2>
          <p className="mt-2">Contact us at the address above with questions about privacy or your information.</p>
        </section>
      </div>
    </main>
  );
}
