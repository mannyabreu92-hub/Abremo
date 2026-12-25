// Museum mode (switch museum_mode). Pure rules for the Gallery Hall: which works hang on its
// walls and in what order. Only real member works with a picture; never samples.

/**
 * The works in the Gallery Hall: member works with an image, newest first.
 * @param {any[]} artworks
 * @param {{ hidden?: (w: any) => boolean }} [opts]
 */
export function hallWorks(artworks, { hidden = (_w) => false } = {}) {
  return artworks
    .filter((w) => w.member && !w.sample && w.image && !hidden(w))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0) || String(a.id).localeCompare(String(b.id)));
}

/** The next or previous position, going round at the ends. */
export function hallStep(index, total, dir) {
  if (!total) return 0;
  return (((index + dir) % total) + total) % total;
}

/** Where a work hangs in the hall (0 if it isn't there, so the hall still opens). */
export function hallIndexOf(works, id) {
  const i = works.findIndex((w) => w.id === id);
  return i < 0 ? 0 : i;
}
