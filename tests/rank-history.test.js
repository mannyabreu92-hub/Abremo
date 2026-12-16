import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeRankHistory, rankChartLayout } from '../src/core/rank-history.js';

const rows = [
  { d: '2026-12-01', r: 9, c: 3, s: 40 },
  { d: '2026-12-02', r: 7, c: 2, s: 52 },
  { d: '2026-12-05', r: 4, c: 1, s: 80 }, // two days missing
  { d: '2026-12-06', r: 5, c: 1, s: 78 },
];

test('summary: latest, best and the change since the first day (positive = moved up)', () => {
  const s = summarizeRankHistory(rows);
  assert.equal(s.latest.r, 5);
  assert.equal(s.first.r, 9);
  assert.equal(s.best.r, 4);
  assert.equal(s.change, 4);
  assert.equal(s.days, 4);
  assert.equal(summarizeRankHistory([]), null);
  assert.equal(summarizeRankHistory(null), null);
  assert.equal(summarizeRankHistory([{ d: '2026-12-01', r: 3 }]).change, 0);
});

test('chart: No. 1 is at the top, x follows real dates, and a missing day breaks the line', () => {
  const L = rankChartLayout(rows, { width: 600, height: 180, pad: { top: 10, right: 50, bottom: 20, left: 50 } });
  const [a, b, c, d] = L.points;
  assert.ok(c.y < a.y, 'a better rank is drawn higher');
  assert.equal(a.x, 50);
  assert.equal(d.x, 550);
  assert.ok(Math.abs((b.x - a.x) - (550 - 50) / 5) < 1e-9, 'one day is one fifth of five days');
  assert.deepEqual(L.segments.map((s) => s.map((p) => p.d)), [['2026-12-01', '2026-12-02'], ['2026-12-05', '2026-12-06']]);
  assert.ok(L.ticks.length >= 2 && L.ticks.every((k) => k.y >= 10 && k.y <= 160));
});

test('chart: a flat or tiny range still has room, never ranks below 1', () => {
  const L = rankChartLayout([{ d: '2026-12-01', r: 1 }, { d: '2026-12-02', r: 1 }]);
  assert.ok(L.ticks.every((k) => k.r >= 1));
  assert.ok(Number.isFinite(L.points[0].y));
  assert.deepEqual(rankChartLayout([]).points, []);
});
