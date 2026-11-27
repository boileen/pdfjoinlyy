import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hero } from '@/components/layout/Hero';
import { Icon } from '@/features/ui/Icon';
import { CATEGORIES, toolHref, type Tool } from '@/data/catalog';

export function ToolsPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATEGORIES.filter(
      (category) => activeCategory === 'All' || category.name === activeCategory
    )
      .map((category) => ({
        ...category,
        tools: category.tools.filter((tool) => {
          if (!q) return true;
          return [tool.title, tool.description, tool.id, tool.category].some((value) =>
            value.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((category) => category.tools.length > 0);
  }, [query, activeCategory]);

  const resultCount = groups.reduce((total, group) => total + group.tools.length, 0);
  const isFiltered = query.trim().length > 0 || activeCategory !== 'All';

  return (
    <main className="mx-auto max-w-6xl px-4 pt-5 pb-8 md:px-6">
      <Hero
        title="All PDF tools in one place"
        description="Browser-based tools for organising, converting, editing, and protecting PDFs. Search or browse by category."
      />

      <div className="mb-6">
        <div className="relative mx-auto max-w-xl">
          <Icon
            name="search"
            size={20}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools, e.g. rotate, watermark, split…"
            aria-label="Search PDF tools"
            className="w-full rounded-lg border border-border bg-surface py-3 pl-11 pr-10 text-body-md text-heading shadow-sm outline-none transition-colors placeholder:text-outline focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-outline hover:bg-surface-low hover:text-heading"
              aria-label="Clear search"
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
        {isFiltered && (
          <p className="text-code-sm mt-2 text-center text-outline">
            {resultCount} {resultCount === 1 ? 'tool' : 'tools'} found
          </p>
        )}
      </div>

      <div className="mb-8 flex flex-wrap justify-center gap-2">
        {['All', ...CATEGORIES.map((category) => category.name)].map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setActiveCategory(name)}
            className={`rounded-full px-3.5 py-1.5 text-body-sm transition-colors ${
              activeCategory === name
                ? 'bg-primary-container font-semibold text-white'
                : 'border border-border bg-surface text-body hover:border-primary hover:text-primary'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <Icon name="search_off" size={36} className="mx-auto text-outline" />
          <h2 className="text-headline-md mt-3 text-heading">No tools found</h2>
          <p className="text-body-md mt-1 text-body">Try a different search term or category.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveCategory('All');
            }}
            className="mt-4 rounded-md border border-border bg-surface-low px-4 py-2 text-body-sm font-semibold text-heading hover:bg-surface-container"
          >
            Reset filters
          </button>
        </div>
      ) : (
        groups.map((category) => (
          <section key={category.id} id={category.id} className="mb-10 scroll-mt-24">
            <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-border pb-2">
              <h2 className="text-headline-lg text-heading">{category.name}</h2>
              <span className="text-code-sm text-outline">
                {String(category.tools.length).padStart(2, '0')} tools
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {category.tools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </section>
        ))
      )}
    </main>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link
      to={toolHref(tool)}
      className="group flex h-full flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-low text-primary-container transition-colors group-hover:bg-primary-fixed">
          <Icon name={tool.icon} size={22} />
        </span>
        {tool.kind !== 'generic' && (
          <span className="text-code-sm rounded-full bg-primary-fixed/40 px-2 py-0.5 text-primary">
            {tool.kind === 'flagship' ? 'Full tool' : 'Alias'}
          </span>
        )}
      </div>
      <h3 className="text-headline-sm text-heading">{tool.title}</h3>
      <p className="text-body-sm flex-1 leading-relaxed text-body">{tool.description}</p>
      <span className="text-code-sm mt-1 inline-flex items-center gap-1 text-outline transition-colors group-hover:text-primary">
        Open tool
        <Icon name="arrow_forward" size={14} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
