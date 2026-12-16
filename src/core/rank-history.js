// Rank history (switch rank_history, 0041): the server records each ranked artist's worldwide rank
// once a day (artist_rank_history()). These helpers summarise and lay out those daily rows.

const DAY = 86400e3;
const dayMs = (d) => Date.parse(`${d}T00:00:00Z`);

/**
 * rows: [{ d: 'YYYY-MM-DD', r, c, s }] oldest first.
 * → null, or { latest, first, best, change } where change > 0 means moved up since the first day shown.
 */
export function summarizeRankHistory(rows) {
  const list = (rows || []).filter((x) => x && x.d && x.r > 0);
  if (!list.length) return null;
  const first = list[0], latest = list[list.length - 1];
  const best = list.reduce((b, x) => (x.r < b.r ? x : b), first);
  return { latest, first, best, change: first.r - latest.r, days: list.length };
}

/**
 * Plot geometry for an inverted rank line (No. 1 at the top). Returns points in a width × height box
 * with the given padding, plus 3 round-number y ticks. x is by real date, so missing days show as gaps in time.
 */
export function rankChartLayout(rows, { width = 600, height = 180, pad = { top: 16, right: 72, bottom: 28, left: 56 } } = {}) {
  const list = (rows || []).filter((x) => x && x.d && x.r > 0);
  if (!list.length) return { points: [], ticks: [], width, height, pad };
  const t0 = dayMs(list[0].d), t1 = dayMs(list[list.length - 1].d);
  let lo = Math.min(...list.map((x) => x.r)), hi = Math.max(...list.map((x) => x.r));
  if (hi - lo < 4) { const mid = (hi + lo) / 2; lo = Math.max(1, Math.floor(mid - 2)); hi = lo + 4; }
  const x = (d) => pad.left + (t1 === t0 ? (width - pad.left - pad.right) : ((dayMs(d) - t0) / (t1 - t0)) * (width - pad.left - pad.right));
  const y = (r) => pad.top + ((r - lo) / (hi - lo)) * (height - pad.top - pad.bottom);
  const ticks = [...new Set([lo, Math.round((lo + hi) / 2), hi])].map((r) => ({ r, y: y(r) }));
  const points = list.map((row) => ({ ...row, x: x(row.d), y: y(row.r) }));
  // A new segment after a gap of more than one day, so a missing day is never drawn as data.
  const segments = [];
  points.forEach((p, i) => {
    if (!i || dayMs(p.d) - dayMs(points[i - 1].d) > DAY) segments.push([p]);
    else segments[segments.length - 1].push(p);
  });
  return { points, segments, ticks, width, height, pad };
}
