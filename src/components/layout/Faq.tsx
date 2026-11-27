import { Icon } from '@/features/ui/Icon';

export interface FaqItem {
  question: string;
  answer: string;
}

export function Faq({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-surface px-5">
      {items.map((item) => (
        <details key={item.question} className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-headline-sm text-heading">
            {item.question}
            <Icon name="expand_more" size={20} className="shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="text-body-md mt-3 leading-relaxed text-body">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
