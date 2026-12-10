// /sitemap.xml: the home page plus a share page for every published member work and its artist,
// so search engines can find them. Read with the public key: hidden and unreleased works are
// left out by the database. Sample works are not listed. Movement pages: the classic styles and
// every published founded movement. Foundations: the masters' pages and the museum.
import { resolveConfig } from '../scripts/write-config.js';
import { catalogReader, SITE, ID_RE } from './share.js';
import { CLASSIC_SLUGS } from '../src/core/movements.js';
import { MASTERS } from '../src/core/foundations.js';
import { TR_LANGS } from '../src/core/foundations-tr.js';
import { featuredList } from './share.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** works: [{ id, artist_id, updated_at }], movements: [{ slug }] → sitemap XML */
export function sitemapXML(works, movements = []) {
  const urls = [{ loc: `${SITE}/` }];
  const artists = new Map();
  for (const w of works) {
    if (!ID_RE.test(w.id || '') || !ID_RE.test(w.artist_id || '')) continue;
    const day = (w.updated_at || '').slice(0, 10);
    urls.push({ loc: `${SITE}/art/${encodeURIComponent(w.id)}`, lastmod: day });
    if (!artists.has(w.artist_id) || day > artists.get(w.artist_id)) artists.set(w.artist_id, day);
  }
  for (const [id, day] of artists) urls.push({ loc: `${SITE}/artist/${encodeURIComponent(id)}`, lastmod: day });
  for (const m of movements) if (ID_RE.test(m.slug || '')) urls.push({ loc: `${SITE}/movement/${encodeURIComponent(m.slug)}` });
  for (const slug of CLASSIC_SLUGS) urls.push({ loc: `${SITE}/movement/${slug}` });
  // Foundations: editorial pages from the book (never priced, never ranked).
  urls.push({ loc: `${SITE}/foundations` }, { loc: `${SITE}/museum` });
  for (const m of MASTERS) urls.push({ loc: `${SITE}/master/${m.slug}` });
  for (const l of TR_LANGS) { // the museum's Spanish and French translation of the same pages
    urls.push({ loc: `${SITE}/${l}/foundations` });
    for (const m of MASTERS) urls.push({ loc: `${SITE}/${l}/master/${m.slug}` });
  }
  // Featured artists from the book, in English and the museum's Spanish and French.
  for (const pre of ['', '/es', '/fr']) {
    urls.push({ loc: `${SITE}${pre}/featured` });
    for (const e of featuredList()) urls.push({ loc: `${SITE}${pre}/featured/${e.slug}` });
  }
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
      const [works, movements] = await Promise.all([
        db.get('artworks', 'owner_id=not.is.null&select=id,artist_id,updated_at&order=created_at.desc&limit=5000'),
        db.get('rpc/movements_list', '').catch(() => []), // before migration 0026: none
      ]);
      return sitemapXML(works, Array.isArray(movements) ? movements : []);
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
