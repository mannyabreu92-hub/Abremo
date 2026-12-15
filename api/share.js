// Share pages: abremi.app/art/ID, /artist/ID, /movement/SLUG, and the Foundations pages /foundations, /master/SLUG, /museum.
// Also /collection/ID for a member's public collection, while the collection_share switch is on (0029).
// The app lives behind "#" addresses, which link previews (WhatsApp, iMessage, Instagram, X) and
// search engines can't read. These small server pages carry the work's or artist's picture, title
// and description as preview tags and plain text, then send people on to the same page in the app.
// They read public catalogue data with the public key only; hidden and unreleased works stay
// invisible (row-level security), and nothing private is shown.
import { resolveConfig } from '../scripts/write-config.js';
import { classicBySlug, CLASSIC_BLURBS } from '../src/core/movements.js';
import { MASTERS, MUSEUM, BOOK, INTRO, masterBySlug } from '../src/core/foundations.js';
import { masterText, TR_LANGS, TR_NOTE, datesNote } from '../src/core/foundations-tr.js';
import { readFileSync } from 'node:fs';
import { textFor, headFor, isFeaturedSlug, FEATURED_LANGS } from '../src/core/featured.js';

export const SITE = 'https://abremi.app';
export const ID_RE = /^[A-Za-z0-9_@.-]{1,80}$/;
const DEFAULT_IMAGE = `${SITE}/icons/screenshot-wide.jpg`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
/** JSON for a <script type="application/ld+json"> block, safe inside HTML. */
const ld = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

/** deps: { fetchImpl, supabaseUrl, supabaseKey } → { get(table, query) } reading with the public key. */
export function catalogReader({ fetchImpl, supabaseUrl, supabaseKey }) {
  const base = (supabaseUrl || '').replace(/\/+$/, '');
  return {
    ready: Boolean(base && supabaseKey),
    storage: (path) => (path ? (/^https?:/.test(path) ? path : `${base}/storage/v1/object/public/artworks/${path.split('/').map(encodeURIComponent).join('/')}`) : ''),
    async get(table, query) {
      const res = await fetchImpl(`${base}/rest/v1/${table}?${query}`, { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, Accept: 'application/json' } });
      if (!res.ok) throw new Error(`catalog ${res.status}`);
      return res.json();
    },
  };
}

/**
 * The share page HTML. p: { kind, id, title, description, image, imageAlt, width, height, heading, sub, body, jsonld,
 *   paras?: string[], list?: { text: string, label?: string, url?: string }[], notes?: string[] }.
 * A page without an id lives at /kind (e.g. /foundations).
 */
export function sharePageHTML(p) {
  const path = p.id ? `${p.kind}/${encodeURIComponent(p.id)}` : p.kind;
  const lang = p.lang || 'en';
  const url = `${SITE}/${lang === 'en' ? '' : `${lang}/`}${path}`;
  const app = `/#${path}`;
  const image = p.image || DEFAULT_IMAGE;
  return `<!doctype html>
<html lang="${esc(lang)}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
${p.noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${esc(url)}">
${(p.alternates || []).map((l) => `<link rel="alternate" hreflang="${esc(l)}" href="${esc(`${SITE}/${l === 'en' ? '' : `${l}/`}${path}`)}">`).join('\n')}${p.alternates?.length ? `\n<link rel="alternate" hreflang="x-default" href="${esc(`${SITE}/${path}`)}">\n` : ''}<meta property="og:site_name" content="Abremi">
<meta property="og:type" content="${p.kind === 'artist' ? 'profile' : 'article'}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
${p.width && p.height && p.image ? `<meta property="og:image:width" content="${p.width}"><meta property="og:image:height" content="${p.height}">\n` : ''}<meta property="og:image:alt" content="${esc(p.imageAlt || p.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="theme-color" content="#0b0c0d">
<link rel="icon" href="/icons/icon-192.png">
${p.jsonld ? `<script type="application/ld+json">${ld(p.jsonld)}</script>\n` : ''}<script src="/src/share-open.js" defer data-to="${esc(app)}"></script>
<style>
body{margin:0;background:#0b0c0d;color:#f3efe7;font:16px/1.55 Inter,Helvetica,Arial,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px 20px 56px;display:grid;gap:14px}
.mark{color:#d6ad68;letter-spacing:.18em;font-size:12px;text-transform:uppercase;text-decoration:none}
figure{position:relative;margin:0;border-radius:14px;overflow:hidden;background:#151617 linear-gradient(110deg,transparent 30%,rgba(214,173,104,.16) 50%,transparent 70%) 0 0/220% 100%;animation:sheen 1.6s ease-in-out infinite}
figure::before{content:"Abremi";position:absolute;inset:0;display:grid;place-items:center;color:#d6ad68;letter-spacing:.32em;font-size:12px;text-transform:uppercase;opacity:.75}
figure img{position:relative;display:block;width:100%;height:auto;background:transparent}
@keyframes sheen{from{background-position:120% 0}to{background-position:-120% 0}}
@media (prefers-reduced-motion:reduce){figure{animation:none}}
h1{font:400 clamp(28px,5vw,40px)/1.15 Georgia,'Times New Roman',serif;margin:6px 0 0}
p{margin:0;color:#b9b3a8}
ul{margin:0;padding-left:20px;color:#b9b3a8;display:grid;gap:6px}
li a,.fine a{color:#d6ad68}
.fine{font-size:13px}
a.open{justify-self:start;margin-top:8px;padding:12px 22px;border-radius:999px;background:#d6ad68;color:#0b0c0d;font-weight:600;text-decoration:none}
</style>
</head><body><main>
<a class="mark" href="/">Abremi</a>
${p.image ? `<figure${p.width && p.height ? ` style="aspect-ratio:${Number(p.width)}/${Number(p.height)}"` : ''}><img src="${esc(p.image)}" alt="${esc(p.imageAlt || p.heading)}"${p.width && p.height ? ` width="${Number(p.width)}" height="${Number(p.height)}"` : ''} decoding="async"></figure>` : ''}
<h1>${esc(p.heading)}</h1>
${p.sub ? `<p>${esc(p.sub)}</p>` : ''}
${p.body ? `<p>${esc(p.body)}</p>` : ''}
${(p.paras || []).map((x) => `<p>${esc(x)}</p>`).join('\n')}
${p.list?.length ? `<ul>${p.list.map((x) => `<li>${x.label ? `${esc(x.text)} <a href="${esc(x.url)}" rel="noopener">${esc(x.label)}</a>` : x.url ? `<a href="${esc(x.url)}">${esc(x.text)}</a>` : esc(x.text)}</li>`).join('')}</ul>` : ''}
${(p.notes || []).map((x) => `<p class="fine">${esc(x)}</p>`).join('\n')}
<a class="open" href="${esc(app)}">${esc(p.openLabel || 'View on Abremi')}</a>
</main></body></html>`;
}

const BOOK_NOTES = ['These masters are not Abremi members: they are never ranked, and nothing here is for sale.'];
/** The "not members" note, in the page's language. */
const NOTES_TR = {
  es: { masters: 'Estos maestros no son miembros de Abremi: nunca se clasifican y nada aquí está a la venta.',
    artists: 'Estos artistas aparecen en el libro. No son miembros de Abremi a menos que se unan, nunca se clasifican y nada aquí está a la venta.' },
  fr: { masters: 'Ces maîtres ne sont pas membres d’Abremi : ils ne sont jamais classés et rien ici n’est à vendre.',
    artists: 'Ces artistes figurent dans le livre. Ils ne sont pas membres d’Abremi sauf s’ils s’inscrivent, ne sont jamais classés et rien ici n’est à vendre.' },
};
const bookNotes = (lang) => (NOTES_TR[lang] ? [NOTES_TR[lang].masters] : BOOK_NOTES);
const person = (m) => ({ '@type': 'Person', name: m.name, url: `${SITE}/master/${m.slug}`, birthDate: String(m.born), deathDate: String(m.died),
  ...(m.place ? { birthPlace: { '@type': 'Place', name: `${m.place}, Dominican Republic` } } : {}), nationality: { '@type': 'Country', name: 'Dominican Republic' }, jobTitle: 'Artist' });

/** Foundations pages in Spanish and French: the museum's translation of the book's text, and the notes; the sourced facts stay in English. */
const LANG_UI = {
  es: { masters: 'Maestros del arte dominicano', from: 'De', born: 'Nació en', open: 'Ver en Abremi', facts: 'Datos y fuentes' },
  fr: { masters: 'Maîtres de l’art dominicain', from: 'Extrait de', born: 'Né à', open: 'Voir sur Abremi', facts: 'Faits et sources' },
};
const ALT = ['en', ...TR_LANGS];

/** Foundations pages (/foundations, /master/SLUG, /museum, and /es/… /fr/… for the first two): editorial, from the book and sourced facts; no database. */
export function foundationsShare(kind, id, lang = 'en') {
  if (lang !== 'en' && (kind === 'museum' || !TR_LANGS.includes(lang))) return { status: 404, html: notFoundHTML() };
  const ui = LANG_UI[lang];
  if (kind === 'foundations') {
    const heading = ui ? ui.masters : 'Masters of Dominican art';
    const title = `${heading} — Abremi`;
    const pre = lang === 'en' ? '' : `/${lang}`;
    return { status: 200, html: sharePageHTML({ kind, id: '', lang, alternates: ALT, openLabel: ui?.open, title,
      description: clip(ui ? `${heading}: ${MASTERS.map((m) => m.name).join(', ')}. ${BOOK.title}, ${BOOK.author}.` : `The ${MASTERS.length} masters of Dominican art, from ${BOOK.title} by ${BOOK.author}, with sourced facts.`, 200),
      heading, sub: `${ui ? ui.from : 'From'} ${BOOK.title}`, paras: ui ? [] : [...INTRO],
      list: [...MASTERS.map((m) => ({ text: `${m.name} (${m.born}–${m.died})${ui ? ` — ${masterText(m.slug, lang).heading}` : ''}`, url: `${pre}/master/${m.slug}` })), { text: MUSEUM.name, url: '/museum' }],
      notes: ui ? [TR_NOTE[lang], ...bookNotes(lang)] : BOOK_NOTES,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Masters of Dominican art', url: `${SITE}/foundations`,
        isPartOf: { '@type': 'Book', name: BOOK.title, author: { '@type': 'Person', name: BOOK.author } }, hasPart: MASTERS.map(person) } }) };
  }
  if (kind === 'museum') {
    const m = MUSEUM;
    const facts = [...m.facts, ...m.founderFacts];
    return { status: 200, html: sharePageHTML({ kind, id: '', title: `${m.name} — Abremi`, description: clip(`${m.name}, ${m.place}. ${m.facts[0].text}`, 200),
      heading: m.name, sub: m.place, list: [...facts.map((f) => ({ text: f.text, label: f.source.label, url: f.source.url })), { text: 'The museum’s website', url: m.website }],
      notes: [`${m.name} was founded by ${m.founder}, the author of the book.`],
      jsonld: { '@context': 'https://schema.org', '@type': 'Museum', name: m.name, url: m.website, sameAs: [`${SITE}/museum`],
        address: { '@type': 'PostalAddress', addressLocality: 'Bávaro, Punta Cana', addressCountry: 'DO' }, founder: { '@type': 'Person', name: m.founder } } }) };
  }
  const m = masterBySlug(id);
  if (!m) return { status: 404, html: notFoundHTML() };
  const x = ui ? masterText(m.slug, lang) : m;
  return { status: 200, html: sharePageHTML({ kind: 'master', id: m.slug, lang, alternates: ALT, openLabel: ui?.open, title: `${m.name} — Abremi`,
    description: clip(`${m.name} (${m.born}–${m.died}). ${x.heading}. ${x.critique[0]}`, 200),
    heading: m.name, sub: [`${m.born}–${m.died}`, m.place ? `${ui ? ui.born : 'Born in'} ${m.place}` : ''].filter(Boolean).join(' · '),
    paras: [x.heading, ...x.critique, x.closing.join(' ')], list: m.facts.map((f) => ({ text: f.text, label: f.source.label, url: f.source.url })),
    notes: [...(ui ? [TR_NOTE[lang]] : []), ...(m.dates_note ? [datesNote(m, lang)] : []), ...bookNotes(lang)],
    jsonld: { '@context': 'https://schema.org', ...person(m), description: x.heading, subjectOf: { '@type': 'Book', name: BOOK.title, author: { '@type': 'Person', name: BOOK.author } } } }) };
}

// Featured artists from the book (/featured, /featured/SLUG, and /es/… /fr/…): read from src/data/featured/ (bundled
// with this function by vercel.json includeFiles). Editorial: no prices, no images, never ranked.
const readJSON = (name) => JSON.parse(readFileSync(new URL(`../src/data/featured/${name}.json`, import.meta.url), 'utf8'));
let featuredIndex = null;
export const featuredList = () => (featuredIndex ||= readJSON('index'));
const FEATURED_UI = {
  en: { title: 'Contemporary artists from the book', by: 'Critique by', open: 'View on Abremi', note: (l) => `Translation by Museo Abreu. The book prints this text in ${l}.`, langs: { en: 'English', es: 'Spanish', fr: 'French' },
    lead: (n) => `${n} artists, each with a critique by ${BOOK.author}.` },
  es: { title: 'Artistas contemporáneos del libro', by: 'Crítica de', open: 'Ver en Abremi', note: (l) => `Traducción del Museo Abreu. El libro publica este texto en ${l}.`, langs: { en: 'inglés', es: 'español', fr: 'francés' },
    lead: (n) => `${n} artistas, cada uno con una crítica de ${BOOK.author}.` },
  fr: { title: 'Artistes contemporains du livre', by: 'Critique de', open: 'Voir sur Abremi', note: (l) => `Traduction du Museo Abreu. Le livre publie ce texte en ${l}.`, langs: { en: 'anglais', es: 'espagnol', fr: 'français' },
    lead: (n) => `${n} artistes, chacun avec une critique de ${BOOK.author}.` },
};
const FEATURED_NOTES = ['These artists appear in the book. They are not Abremi members unless they join, they are never ranked, and nothing here is for sale.'];
const featuredNotes = (lang) => (NOTES_TR[lang] ? [NOTES_TR[lang].artists] : FEATURED_NOTES);

/** kind 'featured': id '' is the list, else an artist's slug. lang: en, es or fr. */
export function featuredShare(id, lang = 'en') {
  if (!FEATURED_LANGS.includes(lang)) return { status: 404, html: notFoundHTML() };
  const ui = FEATURED_UI[lang];
  const pre = lang === 'en' ? '' : `/${lang}`;
  const list = featuredList();
  if (!id) {
    return { status: 200, html: sharePageHTML({ kind: 'featured', id: '', lang, alternates: FEATURED_LANGS, openLabel: ui.open, title: `${ui.title} — Abremi`,
      description: clip(`${ui.lead(list.length)} ${BOOK.title}.`, 200), heading: ui.title, sub: BOOK.title,
      list: list.map((e) => ({ text: `${e.name} — ${headFor(e, lang)}`, url: `${pre}/featured/${e.slug}` })), notes: featuredNotes(lang),
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: ui.title, url: `${SITE}${pre}/featured`, inLanguage: lang,
        isPartOf: { '@type': 'Book', name: BOOK.title, author: { '@type': 'Person', name: BOOK.author } } } }) };
  }
  if (!isFeaturedSlug(id) || !list.some((e) => e.slug === id)) return { status: 404, html: notFoundHTML() };
  const a = readJSON(id);
  const x = textFor(a, lang);
  return { status: 200, html: sharePageHTML({ kind: 'featured', id: a.slug, lang, alternates: FEATURED_LANGS, openLabel: ui.open, title: `${a.name} — ${x.head} — Abremi`,
    description: clip(`${a.name}: ${x.head}. ${x.paras[0]}`, 200), heading: a.name, sub: `${ui.by} ${BOOK.author} · ${BOOK.title}`,
    paras: [x.head, ...x.paras], notes: [...(x.translated ? [ui.note(ui.langs[a.original])] : []), ...featuredNotes(lang)],
    jsonld: { '@context': 'https://schema.org', '@type': 'Review', name: x.head, inLanguage: x.lang, url: `${SITE}${pre}/featured/${a.slug}`,
      author: { '@type': 'Person', name: BOOK.author }, itemReviewed: { '@type': 'Person', name: a.name, jobTitle: 'Artist' },
      isPartOf: { '@type': 'Book', name: BOOK.title } } }) };
}

export function notFoundHTML() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found — Abremi</title><meta name="robots" content="noindex">
<style>body{margin:0;background:#0b0c0d;color:#f3efe7;font:16px/1.55 Inter,Helvetica,Arial,sans-serif}main{max-width:560px;margin:0 auto;padding:48px 20px}a{color:#d6ad68}</style>
</head><body><main><h1>Page not found</h1><p>The work may have been removed or isn’t released yet. <a href="/">Go to Abremi</a></p></main></body></html>`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A member's public collection (only while the collection_share switch is on). Private collections are never
 * returned by public_collection, so they are a not-found page. Not for search engines: it's a member's own curation. */
export async function collectionShare(db, id) {
  if (!UUID_RE.test(id)) return { status: 404, html: notFoundHTML() };
  if (!db.ready) return { status: 404, html: notFoundHTML() };
  try {
    const flags = await db.get('rpc/feature_flags', '');
    if (!flags?.collection_share) return { status: 404, html: notFoundHTML() };
    const c = await db.get('rpc/public_collection', `p_id=${encodeURIComponent(id)}`);
    if (!c?.id || c.is_private) return { status: 404, html: notFoundHTML() };
    const ids = (c.items || []).slice(0, 24);
    const works = ids.length ? await db.get('artworks', `id=in.(${ids.map((x) => `"${encodeURIComponent(String(x).replace(/"/g, ''))}"`).join(',')})&select=id,title,image_path,thumb_path,width,height,artist:artists(name)`) : [];
    const byId = Object.fromEntries(works.map((w) => [w.id, w]));
    const ordered = ids.map((x) => byId[x]).filter(Boolean);
    const cover = ordered.find((w) => w.image_path || w.thumb_path);
    const image = db.storage(cover?.image_path || cover?.thumb_path);
    const n = (c.items || []).length;
    const by = c.owner_name ? `A collection by ${c.owner_name}` : 'A collection';
    const count = `${n} work${n === 1 ? '' : 's'}`;
    return { status: 200, html: sharePageHTML({
      kind: 'collection', id: c.id, noindex: true, title: `${c.name} — Abremi`, description: clip(c.description || `${by} on Abremi: ${count}.`, 200),
      image, imageAlt: cover ? `${cover.title}${cover.artist?.name ? ` by ${cover.artist.name}` : ''}` : c.name, width: cover?.width, height: cover?.height,
      heading: c.name, sub: `${by} · ${count}`, body: clip(c.description, 600),
      list: ordered.map((w) => ({ text: `${w.title}${w.artist?.name ? ` — ${w.artist.name}` : ''}`, url: `/art/${encodeURIComponent(w.id)}` })),
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, url: `${SITE}/collection/${c.id}`, ...(c.description ? { description: clip(c.description, 600) } : {}), ...(image ? { image } : {}) },
    }) };
  } catch {
    return { status: 404, html: notFoundHTML() };
  }
}

/** deps as catalogReader → async (kind, id) => { status, html } */
export function createShare(deps) {
  const db = catalogReader(deps);
  return async function share(kind, id, lang = 'en') {
    if (['foundations', 'museum', 'master'].includes(kind)) return foundationsShare(kind, id || '', lang || 'en');
    if (kind === 'featured') return featuredShare(id || '', lang || 'en');
    if (kind === 'collection') return collectionShare(db, id || '');
    if (!['art', 'artist', 'movement'].includes(kind) || !ID_RE.test(id || '')) return { status: 404, html: notFoundHTML() };
    const classic = kind === 'movement' && classicBySlug(id);
    if (classic) {
      // A classic style: general art history, and the works on Abremi in that style.
      const body = CLASSIC_BLURBS[classic];
      return { status: 200, html: sharePageHTML({ kind, id: id.toLowerCase(), title: `${classic} — Abremi`, description: clip(`${classic}. ${body} Original works in this style on Abremi.`, 200),
        heading: classic, sub: 'Classic movement', body,
        jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: classic, url: `${SITE}/movement/${id.toLowerCase()}`, description: body } }) };
    }
    // Without a database (local runs), a plain page that still opens the right place in the app.
    if (!db.ready) return { status: 200, html: sharePageHTML({ kind, id, title: 'Abremi', description: 'Discover art. Shape culture.', heading: 'Abremi', sub: 'Discover art. Shape culture.' }) };
    try {
      const q = encodeURIComponent(id);
      if (kind === 'movement') {
        // Published founded movements only (the database returns null otherwise). Its text is the Abremi team's.
        const m = await db.get('rpc/movement_page', `p_slug=${encodeURIComponent(id.toLowerCase())}`);
        if (!m?.slug) return { status: 404, html: notFoundHTML() };
        const cover = (m.works || [])[0];
        const image = db.storage(cover?.image_path || cover?.thumb_path);
        const founded = [m.founder_name ? `Founded by ${m.founder_name}` : 'Art movement', m.founded_year].filter(Boolean).join(' · ');
        const n = (m.works || []).length;
        const description = clip(m.summary || `${m.name}: ${founded}. ${n} work${n === 1 ? '' : 's'} on Abremi.`, 200);
        return { status: 200, html: sharePageHTML({
          kind, id: m.slug, title: `${m.name} — Abremi`, description, image, imageAlt: cover ? `${cover.title} by ${cover.artist}` : m.name,
          width: cover?.width, height: cover?.height, heading: m.name, sub: founded, body: clip(m.summary, 600),
          jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: m.name, url: `${SITE}/movement/${m.slug}`, ...(m.summary ? { description: clip(m.summary, 600) } : {}),
            ...(image ? { image } : {}), ...(m.founder_name ? { creator: { '@type': 'Person', name: m.founder_name, ...(m.founder_artist_id ? { url: `${SITE}/artist/${m.founder_artist_id}` } : {}) } } : {}) },
        }) };
      }
      if (kind === 'art') {
        const [w] = await db.get('artworks', `id=eq.${q}&select=id,title,medium,year,description,dimensions,image_path,thumb_path,width,height,artist:artists(id,name,city,country)&limit=1`);
        if (!w) return { status: 404, html: notFoundHTML() };
        const artist = w.artist?.name || 'an artist';
        const facts = [w.medium, w.year, w.dimensions].filter(Boolean).join(' · ');
        const description = clip(w.description || `${w.title} by ${artist}${facts ? `, ${facts}` : ''}. See it on Abremi.`, 200);
        const image = db.storage(w.image_path || w.thumb_path);
        return { status: 200, html: sharePageHTML({
          kind, id, title: `${w.title} by ${artist} — Abremi`, description, image, imageAlt: `${w.title} by ${artist}`,
          width: w.width, height: w.height, heading: w.title, sub: [`by ${artist}`, facts].filter(Boolean).join(' · '), body: clip(w.description, 600),
          jsonld: { '@context': 'https://schema.org', '@type': 'VisualArtwork', name: w.title, url: `${SITE}/art/${id}`, ...(image ? { image } : {}),
            ...(w.medium ? { artMedium: w.medium } : {}), ...(w.year ? { dateCreated: String(w.year) } : {}), ...(w.description ? { description: clip(w.description, 600) } : {}),
            ...(w.artist ? { creator: { '@type': 'Person', name: w.artist.name, url: `${SITE}/artist/${w.artist.id}` } } : {}) },
        }) };
      }
      const [a] = await db.get('artists', `id=eq.${q}&select=id,name,city,country,bio,avatar_path&limit=1`);
      if (!a) return { status: 404, html: notFoundHTML() };
      const works = await db.get('artworks', `artist_id=eq.${q}&select=id,title,image_path,thumb_path,width,height&order=created_at.desc&limit=1`);
      const cover = works[0];
      const place = [a.city, a.country].filter(Boolean).join(', ');
      const description = clip(a.bio || `${a.name}${place ? `, ${place}` : ''}. Original art on Abremi.`, 200);
      const image = db.storage(cover?.image_path || cover?.thumb_path || a.avatar_path);
      return { status: 200, html: sharePageHTML({
        kind, id, title: `${a.name} — Abremi`, description, image, imageAlt: cover ? `${cover.title} by ${a.name}` : a.name,
        width: cover?.width, height: cover?.height, heading: a.name, sub: place ? `Artist · ${place}` : 'Artist', body: clip(a.bio, 600),
        jsonld: { '@context': 'https://schema.org', '@type': 'Person', name: a.name, url: `${SITE}/artist/${id}`, ...(a.bio ? { description: clip(a.bio, 600) } : {}), ...(image ? { image } : {}) },
      }) };
    } catch {
      return { status: 200, html: sharePageHTML({ kind, id, title: 'Abremi', description: 'Discover art. Shape culture.', heading: 'Abremi', sub: 'Discover art. Shape culture.' }) };
    }
  };
}

let share = null;
/** Vercel entry point: /art/:id, /artist/:id, /movement/:id, /master/:id, /foundations and /museum are rewritten to /api/share?kind=…&id=… */
export default async function handler(req, res) {
  let cfg = { url: '', key: '' };
  try { cfg = resolveConfig(process.env); } catch { /* a secret key is never used here */ }
  share ||= createShare({ fetchImpl: fetch, supabaseUrl: cfg.url, supabaseKey: cfg.key });
  const params = new URL(req.url, SITE).searchParams;
  const { status, html } = await share(params.get('kind'), params.get('id'), params.get('lang') || 'en');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', status === 200 ? 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400' : 'public, max-age=60');
  res.status(status).send(html);
}
