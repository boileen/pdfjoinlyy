import { useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getTool } from '@/data/catalog';
import { getPostBySlug } from '@/content/blog';
import { getSEOForPath, type RouteSEO } from './routes';

export function Meta() {
  const location = useLocation();
  const pathname = location.pathname;

  const blogSlug = pathname.startsWith('/blog/') ? pathname.split('/')[2] : undefined;
  const post = blogSlug ? getPostBySlug(blogSlug) : undefined;

  const toolId = pathname.startsWith('/tools/') ? pathname.split('/')[2] : undefined;
  const tool = getTool(toolId);

  const seo: RouteSEO =
    getSEOForPath(pathname) ??
    (post
      ? {
          path: `/blog/${post.slug}`,
          title: `${post.title} | PDFJoinly`,
          description: post.description,
          h1: post.title,
          keyword: post.keyword,
        }
      : tool
        ? {
            path: pathname,
            title: `${tool.title} — PDFJoinly`,
            description: `${tool.description} Choose your options and download the result.`,
            h1: tool.title,
            keyword: `${tool.title.toLowerCase()} pdf tool`,
          }
        : getSEOForPath('/')!);

  const canonical = `https://pdfjoinly.com${seo.path}`;
  const ogType = post ? 'article' : 'website';

  const articleLd = post
    ? {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt || post.publishedAt,
        author: { '@type': 'Organization', name: 'PDFJoinly' },
        publisher: { '@type': 'Organization', name: 'PDFJoinly' },
        mainEntityOfPage: canonical,
        url: canonical,
      }
    : null;

  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      <meta name="keywords" content={seo.keyword} />
      <link rel="canonical" href={canonical} />
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonical} />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
      {articleLd && (
        <script type="application/ld+json">{JSON.stringify(articleLd)}</script>
      )}
    </Helmet>
  );
}
