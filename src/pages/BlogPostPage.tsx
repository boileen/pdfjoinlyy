import { Link, Navigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import { Icon } from '@/features/ui/Icon';
import { getPostBySlug, getRelatedPosts } from '@/content/blog';
import { getTool } from '@/data/catalog';

function toolLabel(route: string): string {
  if (route === '/merge-pdf') return 'Merge PDF';
  if (route === '/split-pdf') return 'Split PDF';
  const id = route.replace('/tools/', '');
  return getTool(id)?.title ?? 'Open tool';
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? getPostBySlug(slug) : undefined;

  if (!post) {
    return <Navigate to="/blog" replace />;
  }

  const related = getRelatedPosts(post);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <nav aria-label="Breadcrumb" className="mb-6 text-body-sm text-outline">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-primary">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link to="/blog" className="hover:text-primary">Blog</Link></li>
          <li aria-hidden="true">/</li>
          <li className="text-body" aria-current="page">{post.category}</li>
        </ol>
      </nav>

      <header className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-code-sm text-outline">
          <span className="rounded bg-surface-low px-2 py-0.5 text-body">{post.category}</span>
          <span>Updated {post.updatedAt}</span>
        </div>
        <h1 className="text-display text-heading tracking-tight">{post.title}</h1>
        <p className="mt-4 text-body-lg leading-relaxed text-body">{post.description}</p>
      </header>

      <article className="blog-content">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeSlug]}
          components={{
            h2: ({ children, node: _node, ...props }) => <h2 className="mt-10 mb-3 text-headline-sm font-bold text-heading" {...props}>{children}</h2>,
            h3: ({ children, node: _node, ...props }) => <h3 className="mt-6 mb-2 text-title-sm font-semibold text-heading" {...props}>{children}</h3>,
            p: ({ children, node: _node, ...props }) => <p className="mb-4 text-body-md leading-relaxed text-body" {...props}>{children}</p>,
            ul: ({ children, node: _node, ...props }) => <ul className="mb-4 list-disc space-y-2 pl-6 text-body-md text-body" {...props}>{children}</ul>,
            ol: ({ children, node: _node, ...props }) => <ol className="mb-4 list-decimal space-y-2 pl-6 text-body-md text-body" {...props}>{children}</ol>,
            li: ({ children, node: _node, ...props }) => <li className="leading-relaxed" {...props}>{children}</li>,
            a: ({ children, node: _node, href, ...props }) => <a href={href} className="text-primary-container underline decoration-primary/30 hover:text-primary" {...props}>{children}</a>,
            strong: ({ children, node: _node, ...props }) => <strong className="font-semibold text-heading" {...props}>{children}</strong>,
          }}
        >
          {post.body}
        </ReactMarkdown>
      </article>

      <div className="mt-10 rounded-xl border border-border bg-surface-low p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-body-sm font-medium text-heading">Try the tool mentioned in this guide</p>
            <p className="text-body-sm text-body">Your files stay in your browser.</p>
          </div>
          <Link
            to={post.primaryTool}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2.5 text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary"
          >
            <Icon name="arrow_forward" size={16} />
            {toolLabel(post.primaryTool)}
          </Link>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-10" aria-labelledby="related-guides">
          <h2 id="related-guides" className="mb-4 text-headline-sm font-bold text-heading">Related guides</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {related.map((r) => (
              <Link
                key={r.slug}
                to={`/blog/${r.slug}`}
                className="rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary/40"
              >
                <p className="text-body-sm font-medium text-heading">{r.title}</p>
                <p className="mt-1 text-code-sm text-body">{r.category}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
