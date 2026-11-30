import { useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getTool } from '@/data/catalog';
import { getSEOForPath, type RouteSEO } from './routes';

export function Meta() {
  const location = useLocation();
  const toolId = location.pathname.startsWith('/tools/')
    ? location.pathname.split('/')[2]
    : undefined;
  const tool = getTool(toolId);
  const seo: RouteSEO =
    getSEOForPath(location.pathname) ??
    (tool
      ? {
          path: location.pathname,
          title: `${tool.title} — PDFJoinly`,
          description: `${tool.description} Choose your options and download the result.`,
          h1: tool.title,
          keyword: `${tool.title.toLowerCase()} pdf tool`,
        }
      : getSEOForPath('/')!);

  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      <meta name="keywords" content={seo.keyword} />
      <link rel="canonical" href={`https://pdfjoinly.com${seo.path}`} />
    </Helmet>
  );
}
