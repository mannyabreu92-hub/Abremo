// /sitemap.xml: the home page plus a share page for every published member work and its artist,
// so search engines can find them. Read with the public key: hidden and unreleased works are
// left out by the database. Sample works are not listed.
import { resolveConfig } from '../scripts/write-config.js';
import { catalogReader, SITE, ID_RE } from './share.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** works: [{ id, artist_id, updated_at }] → sitemap XML */
export function sitemapXML(works) {
  const urls = [{ loc: `${SITE}/` }];
  const artists = new Map();
  for (const w of works) {
    if (!ID_RE.test(w.id || '') || !ID_RE.test(w.artist_id || '')) continue;
    const day = (w.updated_at || '').slice(0, 10);
    urls.push({ loc: `${SITE}/art/${encodeURIComponent(w.id)}`, lastmod: day });
    if (!artists.has(w.artist_id) || day > artists.get(w.artist_id)) artists.set(w.artist_id, day);
  }
  for (const [id, day] of artists) urls.push({ loc: `${SITE}/artist/${encodeURIComponent(id)}`, lastmod: day });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

/** deps as catalogReader → async () => xml */
export function createSitemap(deps) {
  const db = catalogReader(deps);
  return async function sitemap() {
    if (!db.ready) return sitemapXML([]);
    try {
      return sitemapXML(await db.get('artworks', 'owner_id=not.is.null&select=id,artist_id,updated_at&order=created_at.desc&limit=5000'));
    } catch {
      return sitemapXML([]);
    }
  };
}

let sitemap = null;
export default async function handler(req, res) {
  let cfg = { url: '', key: '' };
  try { cfg = resolveConfig(process.env); } catch { /* a secret key is never used here */ }
  sitemap ||= createSitemap({ fetchImpl: fetch, supabaseUrl: cfg.url, supabaseKey: cfg.key });
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
  res.status(200).send(await sitemap());
}
