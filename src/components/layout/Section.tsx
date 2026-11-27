import type { ReactNode } from 'react';

interface SectionProps {
  eyebrow?: string;
  title: string;
  children: ReactNode;
  id?: string;
}

export function Section({ eyebrow, title, children, id }: SectionProps) {
  return (
    <section id={id} className="mb-10">
      <div className="mb-4">
        {eyebrow && (
          <div className="text-code-sm uppercase tracking-wider text-outline">{eyebrow}</div>
        )}
        <h2 className="text-headline-lg text-heading">{title}</h2>
      </div>
      {children}
    </section>
  );
}
