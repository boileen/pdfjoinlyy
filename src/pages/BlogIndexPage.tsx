import { Link } from 'react-router-dom';
import { Hero } from '@/components/layout/Hero';
import { Icon } from '@/features/ui/Icon';
import { getAllPosts, getBlogCategories } from '@/content/blog';
import { getTool } from '@/data/catalog';

export function BlogIndexPage() {
  const posts = getAllPosts();
  const categories = getBlogCategories();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <Hero
        eyebrow="Guides & Tutorials"
        title="PDF guides that get to the point"
        description="Practical articles about merging, splitting, compressing, and managing PDF files. Each guide links to the tool it describes."
      />

      {categories.length > 0 && (
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {categories.map((category) => (
            <span
              key={category}
              className="rounded-full border border-border bg-surface px-3 py-1 text-code-sm text-body"
            >
              {category}
            </span>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {posts.map((post) => {
          const tool = getTool(post.primaryTool.replace('/tools/', ''));
          const toolLabel = post.primaryTool === '/merge-pdf'
            ? 'Merge PDF'
            : post.primaryTool === '/split-pdf'
              ? 'Split PDF'
              : tool?.title;

          return (
            <article
              key={post.slug}
              className="group rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-primary/40"
            >
              <div className="mb-3 flex items-center gap-2 text-code-sm text-outline">
                <span className="rounded bg-surface-low px-2 py-0.5">{post.category}</span>
                <span>{post.publishedAt}</span>
              </div>
              <h2 className="text-headline-sm text-heading">
                <Link to={`/blog/${post.slug}`} className="transition-colors group-hover:text-primary-container">
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-body-md leading-relaxed text-body">{post.description}</p>
              <div className="mt-4 flex items-center justify-between gap-3 text-body-sm">
                <Link
                  to={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1 font-medium text-primary-container hover:text-primary"
                >
                  Read guide
                  <Icon name="arrow_forward" size={16} />
                </Link>
                {toolLabel && (
                  <Link
                    to={post.primaryTool}
                    className="text-outline transition-colors hover:text-primary"
                  >
                    {toolLabel}
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {posts.length === 0 && (
        <div className="rounded-xl border border-border bg-surface p-8 text-center text-body">
          Guides are coming soon.
        </div>
      )}
    </main>
  );
}
