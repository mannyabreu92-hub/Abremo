// "The Taste Map talks back" (switch taste_voice): one true sentence from the member's own last picks,
// with exact counts, or nothing; and a test pair for it. Medium and movement only, never colour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observe, testPair, isVoiceTurn, WINDOW } from '../src/core/taste-voice.js';
import { DIMENSIONS } from '../src/core/taste-map.js';

// Works: id -> { category, style, artistId, color }
const W = {};
const work = (id, category, style, artistId = `a-${id}`) => (W[id] = { id, category, style, artistId, color: 'red' });
['o1', 'o2', 'o3', 'o4', 'o5', 'o6'].forEach((id) => work(id, 'oil', 'Realism'));
['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].forEach((id) => work(id, 'photography', 'Realism'));
['x1', 'x2', 'x3'].forEach((id) => work(id, 'oil', 'Abstract'));
['y1', 'y2', 'y3'].forEach((id) => work(id, 'photography', 'Abstract'));
const lookup = (id) => W[id] || null;
const pick = (winner, loser) => ({ winner, loser });

test('speaks only after every 10th pick', () => {
  assert.deepEqual([0, 1, 9, 10, 11, 20, 30].map(isVoiceTurn), [false, false, false, true, false, true, true]);
});

test('fewer than 10 usable picks: says nothing', () => {
  assert.equal(observe([pick('o1', 'p1')], lookup), null);
  const unknown = Array.from({ length: 12 }, () => pick('o1', 'gone'));
  assert.equal(observe(unknown, lookup), null, 'removed works are skipped, not counted');
});

test('strong pull: counts are exactly the picks where the medium was offered against a different one', () => {
  // 8 picks oil over photo, 2 photo over oil — all Realism vs Realism, so movement says nothing.
  const choices = [...Array.from({ length: 8 }, (_, i) => pick(`o${(i % 6) + 1}`, `p${(i % 6) + 1}`)),
    pick('p1', 'o1'), pick('p2', 'o2')];
  const obs = observe(choices, lookup);
  assert.deepEqual(obs, { kind: 'pull', key: 'category', value: 'oil', won: 8, offered: 10 });
});

test('pass: offered at least 5 times and never chosen (when nothing stronger is true)', () => {
  // Photography loses to five different mediums, once each; no single medium is offered 5 times.
  ['w1', 'd1', 's1', 'i1', 'c1'].forEach((id, i) => work(id, ['watercolor', 'digital', 'sculpture', 'ink', 'collage'][i], 'Realism'));
  const choices = [pick('w1', 'p1'), pick('d1', 'p2'), pick('s1', 'p3'), pick('i1', 'p4'), pick('c1', 'p5'),
    pick('o1', 'o2'), pick('o3', 'o4'), pick('o5', 'o6'), pick('o2', 'o3'), pick('o4', 'o5')];
  assert.deepEqual(observe(choices, lookup), { kind: 'pass', key: 'category', value: 'photography', won: 0, offered: 5 });
});

test('shift: wins in the last 10 at least 3 more than the 10 before', () => {
  const last = [...Array.from({ length: 6 }, (_, i) => pick(`x${(i % 3) + 1}`, `o${i + 1}`)),
    ...Array.from({ length: 4 }, (_, i) => pick(`o${i + 1}`, `x${(i % 3) + 1}`))];
  const before = [...Array.from({ length: 2 }, (_, i) => pick(`x${i + 1}`, `o${i + 1}`)),
    ...Array.from({ length: 8 }, (_, i) => pick(`o${(i % 6) + 1}`, `x${(i % 3) + 1}`))];
  const obs = observe([...last, ...before], lookup);
  assert.deepEqual(obs, { kind: 'shift', key: 'style', value: 'Abstract', won: 6, offered: 10, before: 2 });
});

test('mixed, even picks: says nothing rather than guessing', () => {
  const choices = [pick('o1', 'p1'), pick('p2', 'o2'), pick('x1', 'y1'), pick('y2', 'x2'), pick('o3', 'y3'),
    pick('y1', 'o4'), pick('p3', 'x3'), pick('x1', 'p4'), pick('o5', 'p5'), pick('p6', 'o6')];
  assert.equal(observe(choices, lookup), null);
});

test('only medium and movement: colour is never used', () => {
  assert.deepEqual(DIMENSIONS.map((d) => d.key), ['category', 'style']);
  const choices = Array.from({ length: WINDOW }, (_, i) => pick(`o${(i % 6) + 1}`, `p${(i % 6) + 1}`));
  assert.notEqual(observe(choices, lookup)?.key, 'color');
});

test('test pair: one work with the value, one without, from different artists, avoiding recent works', () => {
  const works = Object.values(W);
  const obs = { kind: 'pull', key: 'category', value: 'oil', won: 8, offered: 10 };
  for (let i = 0; i < 30; i++) {
    const pair = testPair(obs, works, { recent: ['o1', 'o2', 'p1'] });
    const vals = pair.map((w) => w.category);
    assert.ok(vals.includes('oil') && vals.some((v) => v !== 'oil'));
    assert.notEqual(pair[0].artistId, pair[1].artistId);
    assert.ok(!pair.some((w) => ['o1', 'o2', 'p1'].includes(w.id)));
  }
  assert.equal(testPair(obs, works.filter((w) => w.category === 'oil')), null, 'no contrast possible: no test');
  assert.equal(testPair(null, works), null);
});
