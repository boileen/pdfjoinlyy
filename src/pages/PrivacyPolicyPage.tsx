import { Link } from 'react-router-dom';
import { Hero } from '@/components/layout/Hero';

export function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 md:px-6">
      <Hero
        eyebrow="Legal"
        title="Privacy Policy"
        description="The full privacy policy will be published here."
      />

      <div className="rounded-xl border border-border bg-surface p-6 text-center shadow-sm">
        <p className="text-body-md text-body">
          This page is being prepared. Please check back later for the complete policy.
        </p>
        <Link
          to="/tools"
          className="mt-4 inline-flex rounded-md bg-primary px-4 py-2 text-body-sm font-semibold text-white transition-colors hover:bg-primary/90"
        >
          Browse PDF tools
        </Link>
      </div>
    </main>
  );
}
