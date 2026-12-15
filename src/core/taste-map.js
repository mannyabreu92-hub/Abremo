// Discovery loop and Taste Map (feature switches discovery_loop and taste_map; migration 0030).
// A pick is "winner over loser". The Taste Map counts, for each dimension that has real data on
// every work (medium and movement today), how often a value was picked when it was offered against
// something different. Colour, subject and mood are not tagged on works yet, so they are left out
// rather than guessed. Picks are personal: nothing here feeds rankings, battles or the Index.

export const MIN_CHOICES = 10;
export const DIMENSIONS = [
  { key: 'category', label: 'Medium' },
  { key: 'style', label: 'Movement' },
];

/**
 * @param {{winner: string, loser: string}[]} choices newest first or any order
 * @param {(id: string) => any} lookup artwork by id (unknown or removed works are skipped)
 */
export function tasteMap(choices = [], lookup = () => null) {
  const usable = choices.filter((c) => lookup(c.winner) && lookup(c.loser));
  const dims = DIMENSIONS.map(({ key, label }) => {
    const shown = {};
    const chosen = {};
    for (const c of usable) {
      const a = lookup(c.winner)[key];
      const b = lookup(c.loser)[key];
      if (!a || !b || a === b) continue; // the same on both sides: this pick says nothing about it
      shown[a] = (shown[a] || 0) + 1;
      shown[b] = (shown[b] || 0) + 1;
      chosen[a] = (chosen[a] || 0) + 1;
    }
    const rows = Object.keys(chosen)
      .map((value) => ({ value, chosen: chosen[value], shown: shown[value] }))
      .sort((x, y) => y.chosen - x.chosen || y.chosen / y.shown - x.chosen / x.shown || x.value.localeCompare(y.value));
    const evidence = Object.values(chosen).reduce((s, n) => s + n, 0);
    return { key, label, rows: rows.slice(0, 3), evidence };
  }).filter((d) => d.evidence > 0);
  return { total: usable.length, ready: usable.length >= MIN_CHOICES, dims };
}

/** Two works to compare: different from each other in medium or movement when possible, and not
 * among the works shown recently. Returns null when fewer than two works can be shown. */
export function pickPair(works = [], { recent = [], rng = Math.random } = {}) {
  const avoid = new Set(recent);
  const fresh = works.filter((w) => !avoid.has(w.id));
  const pool = fresh.length >= 2 ? fresh : works;
  if (pool.length < 2) return null;
  const a = pool[Math.floor(rng() * pool.length)];
  const rest = pool.filter((w) => w.id !== a.id && w.artistId !== a.artistId);
  const contrast = rest.filter((w) => w.category !== a.category || w.style !== a.style);
  const from = contrast.length ? contrast : rest.length ? rest : pool.filter((w) => w.id !== a.id);
  const b = from[Math.floor(rng() * from.length)];
  return rng() < 0.5 ? [a, b] : [b, a];
}

// ——— Guest picks, kept on this device until the person signs in ———
const GUEST_KEY = 'abremi:taste-guest';
export const GUEST_LIMIT = 100;
export function loadGuestChoices(storage = globalThis.localStorage) {
  try { const v = JSON.parse(storage.getItem(GUEST_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function saveGuestChoices(list, storage = globalThis.localStorage) {
  try { storage.setItem(GUEST_KEY, JSON.stringify(list.slice(0, GUEST_LIMIT))); } catch { /* private mode */ }
}
export function clearGuestChoices(storage = globalThis.localStorage) {
  try { storage.removeItem(GUEST_KEY); } catch { /* private mode */ }
}
