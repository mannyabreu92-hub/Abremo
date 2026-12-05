// Artist discovery: helping members (artists above all) find other member artists to follow.
//
// The order here is about relevance to you, never popularity or money: nothing reads scores,
// followers, sales or plans. An artist is suggested because they work in a medium or style
// you make or admire, or live in your country. Ties rotate fairly once a day so the same few
// artists aren't always first. Sample artists are never suggested.

import { hashString } from './random.js';

const DAY = 864e5;
/** @typedef {{ category?: string | null, country?: string | null }} Filter */

/**
 * What you make and admire: categories and styles with weights.
 * mine: your own works; taste: { styles, categories } from Discover (admirations, treasures).
 */
export function interestsOf({ mine = [], taste = { styles: {}, categories: {} } } = {}) {
  const categories = {}, styles = {};
  for (const w of mine) {
    categories[w.category] = Math.max(categories[w.category] || 0, 3);
    styles[w.style] = Math.max(styles[w.style] || 0, 2);
  }
  const norm = (o) => { const max = Math.max(0, ...Object.values(o || {})); return max > 0 ? max : 1; };
  const cMax = norm(taste.categories), sMax = norm(taste.styles);
  for (const [k, v] of Object.entries(taste.categories || {})) if (v > 0) categories[k] = Math.max(categories[k] || 0, (2 * v) / cMax);
  for (const [k, v] of Object.entries(taste.styles || {})) if (v > 0) styles[k] = Math.max(styles[k] || 0, (1.5 * v) / sMax);
  return { categories, styles };
}

/**
 * Member artists you don't follow yet, most relevant first.
 * Returns [{ artist, cover (their newest work), works (count), reasons: [{ kind: 'category'|'style'|'country', value }] }]
 * @param {{ artists: any[], artworks: any[], follows?: Record<string, string>, interests?: { categories: Record<string, number>, styles: Record<string, number> }, country?: string, filter?: Filter, day?: number, limit?: number }} o
 */
export function suggestArtists({ artists, artworks, follows = {}, interests = { categories: {}, styles: {} }, country = '',
  filter = {}, day = Math.floor(Date.now() / DAY), limit = 6 }) {
  const byArtist = new Map();
  for (const w of artworks) if (w.member) (byArtist.get(w.artistId) || byArtist.set(w.artistId, []).get(w.artistId)).push(w);
  const out = [];
  for (const a of artists) {
    if (!a.member || a.sample || a.isMe || follows[a.id]) continue;
    if (filter.country && a.country !== filter.country) continue;
    const works = (byArtist.get(a.id) || []).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
    if (!works.length) continue;
    if (filter.category && !works.some((w) => w.category === filter.category)) continue;
    const cats = [...new Set(works.map((w) => w.category))];
    const sty = [...new Set(works.map((w) => w.style))];
    const reasons = [];
    let score = 0;
    const bestCat = cats.filter((c) => interests.categories[c]).sort((x, y) => interests.categories[y] - interests.categories[x])[0];
    if (bestCat) { score += interests.categories[bestCat]; reasons.push({ kind: 'category', value: bestCat }); }
    const bestStyle = sty.filter((s) => interests.styles[s]).sort((x, y) => interests.styles[y] - interests.styles[x])[0];
    if (bestStyle) { score += interests.styles[bestStyle]; reasons.push({ kind: 'style', value: bestStyle }); }
    if (country && a.country === country) { score += 2; reasons.push({ kind: 'country', value: country }); }
    out.push({ artist: a, cover: works[0], works: works.length, reasons, score, turn: hashString(`${day}:${a.id}`) });
  }
  return out.sort((x, y) => y.score - x.score || x.turn - y.turn).slice(0, limit)
    .map(({ score, turn, ...rest }) => rest);
}

/** The newest member works from artists you don't follow (and not your own), newest first.
 * @param {{ artworks: any[], artists: any[], follows?: Record<string, string>, filter?: Filter, limit?: number }} o
 */
export function freshWorks({ artworks, artists, follows = {}, filter = {}, limit = 24 }) {
  const artist = Object.fromEntries(artists.map((a) => [a.id, a]));
  return artworks.filter((w) => {
    const a = artist[w.artistId];
    return w.member && a && !a.sample && !a.isMe && !follows[a.id]
      && (!filter.category || w.category === filter.category) && (!filter.country || a.country === filter.country);
  }).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0)).slice(0, limit);
}
