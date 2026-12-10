// Zero-dependency static server for local development: `npm start` → http://localhost:5173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
// The same response headers as production (vercel.json), including the Content-Security-Policy,
// so local runs and the browser tests behave like the live site.
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const headerRules = (vercel.headers || []).map((r) => ({ re: new RegExp(`^${r.source}$`), headers: r.headers }));
const headersFor = (path) => Object.fromEntries(headerRules.filter((r) => r.re.test(path)).flatMap((r) => r.headers.map((h) => [h.key.toLowerCase(), h.value])));
const port = Number(process.env.PORT) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/api/badge') { // the badge function, without a database (an unranked badge)
    const { badgeSVG } = await import('../api/badge.js');
    res.writeHead(200, { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'no-store' }).end(badgeSVG(null));
    return;
  }
  if (path === '/api/unsubscribe') { // the weekly email's unsubscribe page, without a database
    const { createUnsubscribe } = await import('../api/unsubscribe.js');
    const { status, html } = await createUnsubscribe({ fetchImpl: fetch })(req.method, new URL(req.url, 'http://x').searchParams.get('t') || '');
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html);
    return;
  }
  const lang = (path.match(/^\/(es|fr)\//) || [])[1] || 'en';
  const bare = lang === 'en' ? path : path.slice(3);
  const share = bare.match(/^\/(art|artist|movement|master|featured)\/([^/]+)$/) || bare.match(/^\/(foundations|museum|featured)()$/);
  if (share || path === '/sitemap.xml') { // the share pages and sitemap, without a database (as on a fresh deploy)
    if (share) {
      const { createShare } = await import('../api/share.js');
      const { status, html } = await createShare({ fetchImpl: fetch })(share[1], share[2], lang);
      res.writeHead(status, { ...headersFor(path), 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html);
    } else {
      const { sitemapXML } = await import('../api/sitemap.js');
      res.writeHead(200, { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'no-store' }).end(sitemapXML([]));
    }
    return;
  }
  // Like production (vercel.json rewrites and 404.html): the app at its own addresses, and with a 404 status elsewhere.
  const appPage = path === '/' || ['/privacy', '/terms', '/contact'].includes(path.replace(/\/+$/, ''));
  const file = normalize(join(root, appPage ? 'index.html' : path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    let body = await readFile(file);
    const type = types[extname(file)] || 'application/octet-stream';
    // Compress text like Vercel does, so local measurements match the live site.
    const gzip = /^(text\/|application\/(json|manifest)|image\/svg)/.test(type) && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    if (gzip) body = gzipSync(body);
    res.writeHead(200, { ...headersFor(path), 'content-type': type, 'cache-control': 'no-store', ...(gzip ? { 'content-encoding': 'gzip', vary: 'Accept-Encoding' } : {}) });
    res.end(body);
  } catch {
    if (!extname(path)) { // an unknown page: the app, which shows "Page not found"
      res.writeHead(404, { ...headersFor(path), 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(await readFile(join(root, 'index.html')));
      return;
    }
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  }
}).listen(port, () => console.log(`Abremi running at http://localhost:${port}`));
