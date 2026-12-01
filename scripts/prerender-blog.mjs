import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const BLOG_DIR = path.join(ROOT, 'content', 'blog');
const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}`;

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

function blogRoutes() {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => parseFrontmatter(fs.readFileSync(path.join(BLOG_DIR, f), 'utf8')))
    .filter((fm) => fm.slug && !fm.draft)
    .map((fm) => `/blog/${fm.slug}`);
}

function assertPortFree(port) {
  return new Promise((resolve, reject) => {
    const tester = net.createServer();
    tester.once('error', () => reject(new Error(`Port ${port} is already in use. Stop the process using it before prerendering.`)));
    tester.once('listening', () => tester.close(() => resolve()));
    tester.listen(port, '127.0.0.1');
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server not ready at ${url}`);
}

function writeRouteHtml(route, html) {
  const rel = route.replace(/^\/+/, '');
  const file = path.join(DIST, rel, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html, 'utf8');
  console.log('prerendered', route);
}

async function main() {
  if (!fs.existsSync(DIST)) throw new Error('dist/ not found. Run vite build first.');

  const routes = ['/blog', ...blogRoutes()];
  if (routes.length === 0) {
    console.log('No blog routes to prerender.');
    return;
  }

  await assertPortFree(PORT);

  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const preview = spawn(
    npmCmd,
    ['run', 'preview', '--', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'pipe', shell: process.platform === 'win32' },
  );

  preview.stdout.on('data', (d) => process.stdout.write(d));
  preview.stderr.on('data', (d) => process.stderr.write(d));

  let prerendered = 0;
  try {
    await waitForServer(BASE);
    let browser;
    try {
      browser = await chromium.launch({ headless: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('Prerender skipped: Chromium could not launch in this environment.');
      console.warn(msg);
      console.warn('The build will continue without prerendered blog HTML.');
      browser = null;
    }

    if (browser) {
      const page = await browser.newPage();

      for (const route of routes) {
        await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(250); // allow Helmet to settle
        let html = await page.content();
        if (!html.includes('PDFJoinly')) {
          throw new Error(`Unexpected content for ${route}: does not include PDFJoinly marker`);
        }
        // Keep only the last <title> (Helmet) when duplicates exist
        const titles = html.match(/<title[^>]*>[\s\S]*?<\/title>/gi) || [];
        if (titles.length > 1) {
          const keep = titles[titles.length - 1];
          let first = true;
          html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/gi, (m) => {
            if (m === keep && first) { first = false; return m; }
            if (m === keep && !first) return '';
            return '';
          });
        }
        // Drop react-markdown node attr artifacts
        html = html.replace(/ node="\[object Object\]"/g, '');
        writeRouteHtml(route, html);
        prerendered += 1;
      }

      await browser.close();
    }
  } finally {
    preview.kill();
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(preview.pid), '/T', '/F'], { stdio: 'ignore' });
    }
  }

  if (prerendered > 0) {
    console.log(`Prerendered ${prerendered} routes.`);
  } else {
    console.log('Prerender skipped.');
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
