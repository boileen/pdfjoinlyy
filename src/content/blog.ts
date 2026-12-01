export interface BlogPost {
  title: string;
  description: string;
  keyword: string;
  category: string;
  slug: string;
  primaryTool: string;
  related: string[];
  pilot: boolean;
  draft: boolean;
  publishedAt: string;
  updatedAt: string;
  body: string;
}

const rawPosts = import.meta.glob('/content/blog/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

function parseFrontmatter(raw: string): { data: Record<string, unknown>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw.trim() };
  const [, fm, body] = match;
  const data: Record<string, unknown> = {};

  for (const line of fm.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    const [, key, value] = m;
    if (value === 'true') data[key] = true;
    else if (value === 'false') data[key] = false;
    else if (value.startsWith('[') && value.endsWith(']')) {
      try {
        data[key] = JSON.parse(value);
      } catch {
        data[key] = [];
      }
    } else if (value.startsWith('"') && value.endsWith('"')) {
      try {
        data[key] = JSON.parse(value);
      } catch {
        data[key] = value.slice(1, -1);
      }
    } else {
      data[key] = value;
    }
  }

  return { data, body: body.trim() };
}

function toPost(raw: string): BlogPost | null {
  const { data, body } = parseFrontmatter(raw);
  const slug = String(data.slug || '').trim();
  const title = String(data.title || '').trim();
  if (!slug || !title) return null;
  return {
    title,
    description: String(data.description || '').trim(),
    keyword: String(data.keyword || '').trim(),
    category: String(data.category || '').trim(),
    slug,
    primaryTool: String(data.primaryTool || '/tools').trim(),
    related: Array.isArray(data.related) ? data.related.map(String) : [],
    pilot: Boolean(data.pilot),
    draft: Boolean(data.draft),
    publishedAt: String(data.publishedAt || '').trim(),
    updatedAt: String(data.updatedAt || '').trim(),
    body,
  };
}

const ALL_POSTS: BlogPost[] = Object.values(rawPosts)
  .map(toPost)
  .filter((p): p is BlogPost => p !== null)
  .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : a.slug.localeCompare(b.slug)));

export function getAllPosts(includeDrafts = false): BlogPost[] {
  return includeDrafts ? ALL_POSTS : ALL_POSTS.filter((p) => !p.draft);
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}

export function getRelatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  const published = getAllPosts();
  return post.related
    .map((slug) => published.find((p) => p.slug === slug))
    .filter((p): p is BlogPost => p !== undefined && p.slug !== post.slug)
    .slice(0, limit);
}

export function getBlogCategories(): string[] {
  return [...new Set(getAllPosts().map((p) => p.category).filter(Boolean))];
}
