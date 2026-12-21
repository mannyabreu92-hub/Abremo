// "The Taste Map talks back" (feature switch taste_voice, migration 0047).
// After every 10th pick, one short, true sentence about the member's own last picks, with the exact
// counts, then one "test" pair built to confirm or challenge it. Only medium and movement are used:
// they are the only details every work really has (colour is assigned by a formula, so it is never
// presented as taste). If no rule below is met, nothing is said. Nothing here is stored, and picks
// still never feed rankings, battles or the Index.

import { DIMENSIONS } from './taste-map.js';

export const EVERY = 10;      // speak after every 10th pick
export const WINDOW = 10;     // ...about the last 10 picks
export const MIN_OFFERED = 5; // a value must have been offered at least 5 times in those 10
export const PULL_SHARE = 0.7;
export const SHIFT_MIN = 3;   // wins up by at least 3 compared with the 10 picks before
export const SHIFT_FLOOR = 4; // ...and at least 4 wins in the last 10

/** For one dimension over some picks: how often each value was offered against something different,
 * and how often it won. Picks where both works share the value say nothing and are skipped. */
function tally(picks, key, lookup) {
  const offered = {};
  const won = {};
  for (const c of picks) {
    const a = lookup(c.winner)?.[key];
    const b = lookup(c.loser)?.[key];
    if (!a || !b || a === b) continue;
    offered[a] = (offered[a] || 0) + 1;
    offered[b] = (offered[b] || 0) + 1;
    won[a] = (won[a] || 0) + 1;
  }
  return { offered, won };
}

/** Is it time to speak? After every 10th pick (10, 20, 30…). */
export const isVoiceTurn = (total) => total > 0 && total % EVERY === 0;

/**
 * One observation about the newest picks, or null when nothing true and clear can be said.
 * @param {{winner: string, loser: string}[]} choices newest first
 * @param {(id: string) => any} lookup artwork by id (unknown or removed works are skipped)
 * @returns {null | {kind: 'shift'|'pull'|'pass', key: string, value: string, won: number, offered: number, before?: number}}
 */
export function observe(choices = [], lookup = () => null) {
  const usable = choices.filter((c) => lookup(c.winner) && lookup(c.loser));
  if (usable.length < WINDOW) return null;
  const last = usable.slice(0, WINDOW);
  const prev = usable.slice(WINDOW, WINDOW * 2);
  const found = { shift: [], pull: [], pass: [] };
  for (const { key } of DIMENSIONS) {
    const now = tally(last, key, lookup);
    const then = prev.length === WINDOW ? tally(prev, key, lookup) : null;
    for (const value of Object.keys(now.offered)) {
      const offered = now.offered[value];
      const won = now.won[value] || 0;
      if (then) {
        const before = then.won[value] || 0;
        if (won >= SHIFT_FLOOR && won - before >= SHIFT_MIN) found.shift.push({ kind: 'shift', key, value, won, offered, before, weight: won - before });
      }
      if (offered >= MIN_OFFERED && won / offered >= PULL_SHARE) found.pull.push({ kind: 'pull', key, value, won, offered, weight: won / offered + offered / 100 });
      if (offered >= MIN_OFFERED && won === 0) found.pass.push({ kind: 'pass', key, value, won, offered, weight: offered });
    }
  }
  for (const kind of ['shift', 'pull', 'pass']) {
    const best = found[kind].sort((x, y) => y.weight - x.weight || x.key.localeCompare(y.key) || x.value.localeCompare(y.value))[0];
    if (best) { const { weight, ...rest } = best; return rest; }
  }
  return null;
}

/**
 * A pair that tests an observation: one work with the value, one without (a different artist),
 * avoiding works shown recently when possible. Null when the catalog can't make such a pair.
 */
export function testPair(obs, works = [], { recent = [], rng = Math.random } = {}) {
  if (!obs) return null;
  const avoid = new Set(recent);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const fresh = (list) => { const f = list.filter((w) => !avoid.has(w.id)); return f.length ? f : list; };
  const withIt = fresh(works.filter((w) => w[obs.key] === obs.value));
  if (!withIt.length) return null;
  const a = pick(withIt);
  const without = fresh(works.filter((w) => w[obs.key] && w[obs.key] !== obs.value && w.artistId !== a.artistId));
  if (!without.length) return null;
  const b = pick(without);
  return rng() < 0.5 ? [a, b] : [b, a];
}
