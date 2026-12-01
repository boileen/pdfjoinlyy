import type { ReactNode } from 'react';

interface HeroProps {
  eyebrow?: string;
  title: ReactNode;
  description: string;
  trustBadges?: ReactNode;
}

export function Hero({ eyebrow, title, description, trustBadges }: HeroProps) {
  return (
    <section className="mx-auto max-w-3xl pt-8 pb-8 text-center md:pt-10">
      {eyebrow && (
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3.5 py-1 text-code-sm font-medium text-primary shadow-sm transition-transform active:scale-95 cursor-default">
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          <span>{eyebrow}</span>
        </div>
      )}
      <h1 className={`text-display text-heading tracking-tight ${eyebrow ? 'mt-4 mb-3' : 'mb-3'}`}>{title}</h1>
      <p className="text-body-md md:text-body-lg text-body leading-relaxed max-w-2xl mx-auto">{description}</p>
      {trustBadges && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-4 text-code-sm text-body">
          {trustBadges}
        </div>
      )}
    </section>
  );
}
