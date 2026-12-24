// Shop filter panel (switch shop_filters). Pure rules, so the count on "Show N artworks" is always
// the real number of works the grid will show.

/** Price bands, in US dollars (prices are what artists listed; nothing is bought on this page). */
export const PRICE_BANDS = Object.freeze([
  { id: 'u500', label: 'Under $500', min: 0, max: 500 },
  { id: '500-2k', label: '$500 to $2,000', min: 500, max: 2000 },
  { id: '2k-5k', label: '$2,000 to $5,000', min: 2000, max: 5000 },
  { id: 'o5k', label: 'Over $5,000', min: 5000, max: Infinity },
]);

export const emptyFilters = () => ({ categories: [], styles: [], prices: [] });

/** How many filter choices are on (for the badge on the Filters button). */
export const activeCount = (f) => (f?.categories?.length || 0) + (f?.styles?.length || 0) + (f?.prices?.length || 0);

/** Turn one choice on or off. Returns a new filters object. */
export function toggle(f, group, value) {
  const list = f[group] || [];
  return { ...f, [group]: list.includes(value) ? list.filter((x) => x !== value) : [...list, value] };
}

/**
 * The works that match. Within a group any choice matches (Oil or Sculpture); across groups all
 * must match (Oil AND Abstract AND under $500). An empty group matches everything.
 * @param {any[]} works
 * @param {{ categories: string[], styles: string[], prices: string[] }} f
 * @param {(w: any) => number | null} priceOf
 */
export function filterWorks(works, f, priceOf) {
  const bands = PRICE_BANDS.filter((b) => f.prices.includes(b.id));
  return works.filter((w) => (!f.categories.length || f.categories.includes(w.category))
    && (!f.styles.length || f.styles.includes(w.style))
    && (!bands.length || bands.some((b) => { const p = priceOf(w); return p != null && p >= b.min && p < b.max; })));
}
