// Featured artists: the contemporary artists in "Top 100 Artists: ART GABANGI 2026", each with Oscar Abreu's
// critique from the book (used with the author's permission) and the museum's Spanish and French translation
// (Museo Abreu). The texts live in src/data/featured/ (one JSON file per artist, plus index.json), loaded only
// when a page needs them. These are editorial pages: the artists are not Abremi members unless they join, are
// never ranked, never priced, and nothing here is for sale.

export const FEATURED_DIR = 'src/data/featured';
export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const FEATURED_LANGS = Object.freeze(['en', 'es', 'fr']);

/**
 * @typedef {{ head: string, paras: string[] }} Text
 * @typedef {{ slug: string, name: string, original: string, text: Record<string, Text> }} Featured
 * @typedef {{ slug: string, name: string, original: string, head: Record<string, string> }} FeaturedIndexEntry
 */

/** The language to show for a viewer: theirs when the book or the museum has it, else English, else the original. */
export function shownLang(available, lang) {
  if (available.includes(lang)) return lang;
  return available.includes('en') ? 'en' : available[0];
}

/** An artist's text for a viewer: { lang, head, paras, translated } (translated: not the book's own language). */
export function textFor(/** @type {Featured} */ a, lang) {
  const l = shownLang(Object.keys(a.text), lang);
  return { lang: l, ...a.text[l], translated: l !== a.original };
}

/** The index entry's headline for a viewer. */
export const headFor = (/** @type {FeaturedIndexEntry} */ e, lang) => e.head[shownLang(Object.keys(e.head), lang)];

/** A safe artist address (letters, digits and dashes). */
export const isFeaturedSlug = (s) => SLUG_RE.test(String(s || '')) && String(s).length <= 80;
