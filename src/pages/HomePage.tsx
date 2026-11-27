import { Link } from 'react-router-dom';
import { Hero } from '@/components/layout/Hero';
import { Section } from '@/components/layout/Section';
import { Faq } from '@/components/layout/Faq';
import { Icon } from '@/features/ui/Icon';
import { BENEFITS } from '@/content/benefits';
import { STEPS } from '@/content/steps';
import { COMPARISON } from '@/content/comparison';
import { FAQS } from '@/content/faq';
import { CATEGORIES, CATEGORY_COUNT, TOOL_COUNT } from '@/data/catalog';

const FLAGSHIPS = [
  {
    to: '/merge-pdf',
    icon: 'call_merge',
    title: 'Merge PDF',
    description: 'Combine multiple PDFs into one file. Drag to reorder before you merge.',
    meta: 'Up to 25 files',
  },
  {
    to: '/split-pdf',
    icon: 'call_split',
    title: 'Split PDF',
    description: 'Pull out page ranges, split every page, or choose the pages you want.',
    meta: 'By range or burst',
  },
] as const;

export function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-8 md:px-6">
      <Hero
        eyebrow={`${TOOL_COUNT} PDF TOOLS · ONE PLACE`}
        title={
          <>
            Every PDF tool you need.
            <br />
            <span className="text-primary-container">Pick one and get started.</span>
          </>
        }
        description="Merge, split, convert, edit, and organise PDFs from a single directory. Choose a tool, set your options, and download the result."
      />

      <div className="mb-12 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/merge-pdf"
          className="inline-flex items-center gap-2 rounded-md bg-primary-container px-6 py-3 text-body-md font-semibold text-white shadow-sm transition-colors hover:bg-primary"
        >
          <Icon name="call_merge" size={18} />
          Merge PDFs
          <Icon name="arrow_forward" size={16} />
        </Link>
        <Link
          to="/tools"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-6 py-3 text-body-md font-semibold text-heading transition-colors hover:bg-surface-low"
        >
          Browse all {TOOL_COUNT} tools
        </Link>
      </div>

      <Section eyebrow="Popular tools" title="Start with the two most-used tools">
        <div className="grid gap-4 md:grid-cols-2">
          {FLAGSHIPS.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="group flex gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                <Icon name={tool.icon} size={26} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-headline-md text-heading">{tool.title}</span>
                  <Icon
                    name="arrow_forward"
                    size={18}
                    className="text-outline transition-transform group-hover:translate-x-1 group-hover:text-primary"
                  />
                </span>
                <span className="text-body-md mt-1 block text-body">{tool.description}</span>
                <span className="text-code-sm mt-3 inline-block rounded bg-surface-low px-2 py-1 text-outline">
                  {tool.meta}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <Section eyebrow="How it works" title="Three steps, no learning curve">
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((item) => (
            <div key={item.step} className="rounded-xl border border-border bg-surface p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-code-md flex h-9 w-9 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                  {item.step}
                </span>
                <Icon name={item.icon} size={22} className="text-outline" />
              </div>
              <h3 className="text-headline-sm text-heading">{item.title}</h3>
              <p className="text-body-md mt-1.5 text-body">{item.description}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Benefits" title="Built for everyday PDF work">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => (
            <div
              key={benefit.title}
              className="rounded-xl border border-border bg-surface p-4 shadow-sm"
            >
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface-low text-primary-container">
                <Icon name={benefit.icon} size={22} />
              </span>
              <h3 className="text-headline-sm text-heading">{benefit.title}</h3>
              <p className="text-body-sm mt-1.5 leading-relaxed text-body">{benefit.description}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        eyebrow="Full tool catalog"
        title={`${TOOL_COUNT} tools across ${CATEGORY_COUNT} categories`}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category) => (
            <div
              key={category.id}
              className="rounded-lg border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-headline-sm text-heading">{category.name}</span>
                <span className="text-code-sm rounded bg-surface-low px-2 py-0.5 text-outline">
                  {String(category.tools.length).padStart(2, '0')}
                </span>
              </div>
              <p className="text-body-sm mt-2 leading-relaxed text-body">
                {category.tools.slice(0, 4).map((tool) => tool.title).join(' · ')}
                {category.tools.length > 4 ? ' · more' : ''}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 text-center">
          <Link
            to="/tools"
            className="text-body-md inline-flex items-center gap-1.5 font-semibold text-primary-container hover:underline"
          >
            Explore the full tool directory
            <Icon name="arrow_forward" size={16} />
          </Link>
        </div>
      </Section>

      <Section eyebrow="Comparison" title="How PDFSeam compares">
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <table className="w-full text-left">
            <thead className="bg-surface-low">
              <tr>
                <th className="text-code-sm px-4 py-3 uppercase tracking-wider text-outline">
                  Feature
                </th>
                <th className="text-code-sm px-4 py-3 uppercase tracking-wider text-primary">
                  PDFSeam
                </th>
                <th className="text-code-sm px-4 py-3 uppercase tracking-wider text-outline">
                  Typical online tool
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPARISON.map((row) => (
                <tr key={row.feature}>
                  <td className="text-body-md px-4 py-3 text-heading">{row.feature}</td>
                  <td className="text-body-sm px-4 py-3 font-medium text-primary">{row.PDFSeam}</td>
                  <td className="text-body-sm px-4 py-3 text-body">{row.Competitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section eyebrow="Questions" title="Frequently asked questions">
        <Faq items={FAQS} />
      </Section>

      <div className="mb-12 rounded-xl border border-primary-fixed bg-primary-fixed/25 p-6 text-center">
        <h2 className="text-headline-lg text-heading">Need to work on a PDF?</h2>
        <p className="text-body-md mx-auto mt-2 max-w-xl text-body">
          Pick a tool from the directory and start with your file.
        </p>
        <Link
          to="/tools"
          className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary-container px-5 py-2.5 text-body-md font-semibold text-white transition-colors hover:bg-primary"
        >
          See all tools
          <Icon name="arrow_forward" size={16} />
        </Link>
      </div>
    </main>
  );
}
