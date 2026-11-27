import type { ReactNode } from 'react';

interface HeroProps {
  eyebrow?: string;
  title: ReactNode;
  description: string;
}

export function Hero({ eyebrow, title, description }: HeroProps) {
  return (
    <section className="mx-auto max-w-3xl pb-8 text-center">
      {eyebrow && (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-primary-fixed bg-primary-fixed/20 px-3.5 py-1 text-code-sm text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          {eyebrow}
        </div>
      )}
      <h1 className={`text-display text-heading ${eyebrow ? 'mt-4' : ''}`}>{title}</h1>
      <p className="text-body-lg mx-auto mt-4 max-w-2xl leading-relaxed text-body">{description}</p>
    </section>
  );
}
