// Artwork page upgrade (switch artwork_details). Pure rules for "this artist's works": the order
// used by Previous / Next, and the "More by this artist" row.

const newestFirst = (a, b) => (b.createdAt || 0) - (a.createdAt || 0) || String(a.id).localeCompare(String(b.id));

/** The artist's works in order (newest first), this one included. */
export function artistWorks(artworks, w) {
  if (!w) return [];
  return artworks.filter((x) => x.artistId === w.artistId).sort(newestFirst);
}

/** Where this work sits among its artist's works, and its neighbours (null at the ends). */
export function siblings(artworks, w) {
  const list = artistWorks(artworks, w);
  const index = list.findIndex((x) => x.id === w?.id);
  if (index < 0) return { index: 0, total: list.length, prev: null, next: null };
  return { index, total: list.length, prev: list[index - 1] || null, next: list[index + 1] || null };
}

/** Up to n other works by the same artist, starting after this one and going round. */
export function moreByArtist(artworks, w, n = 6) {
  const list = artistWorks(artworks, w);
  const i = list.findIndex((x) => x.id === w?.id);
  const rest = i < 0 ? list : [...list.slice(i + 1), ...list.slice(0, i)];
  return rest.slice(0, n);
}
