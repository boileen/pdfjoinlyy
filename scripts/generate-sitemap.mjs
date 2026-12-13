import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BLOG_DIR = path.join(ROOT, 'content', 'blog');
const OUT = path.join(ROOT, 'public', 'sitemap.xml');
const BASE = 'https://pdfjoinly.com';

const staticRoutes = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/merge-pdf', changefreq: 'weekly', priority: '0.9' },
  { path: '/split-pdf', changefreq: 'weekly', priority: '0.9' },
  { path: '/tools', changefreq: 'weekly', priority: '0.8' },
  { path: '/blog', changefreq: 'weekly', priority: '0.8' },
  { path: '/about', changefreq: 'monthly', priority: '0.3' },
  { path: '/contact', changefreq: 'monthly', priority: '0.3' },
  { path: '/privacy-policy', changefreq: 'monthly', priority: '0.3' },
];

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('"') && v.endsWith('"')) v = JSON.parse(v);
    if (v === 'true') v = true;
    if (v === 'false') v = false;
    data[kv[1]] = v;
  }
  return data;
}

const blogRoutes = [];
if (fs.existsSync(BLOG_DIR)) {
  for (const file of fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf8');
    const fm = parseFrontmatter(raw);
    if (fm.draft || !fm.slug) continue;
    blogRoutes.push({
      path: `/blog/${fm.slug}`,
      changefreq: 'monthly',
      priority: '0.7',
      lastmod: fm.updatedAt || fm.publishedAt || undefined,
    });
  }
}

blogRoutes.sort((a, b) => a.path.localeCompare(b.path));
const routes = [...staticRoutes, ...blogRoutes];

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes
  .map(
    (r) =>
      `  <url>\n    <loc>${BASE}${r.path}</loc>${r.lastmod ? `\n    <lastmod>${r.lastmod}</lastmod>` : ''}\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`,
  )
  .join('\n')}\n</urlset>\n`;

fs.writeFileSync(OUT, xml, 'utf8');
console.log(`wrote ${routes.length} URLs to ${path.relative(ROOT, OUT)}`);
