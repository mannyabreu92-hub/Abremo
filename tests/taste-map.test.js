import test from 'node:test';
import assert from 'node:assert/strict';
import { tasteMap, pickPair, MIN_CHOICES, loadGuestChoices, saveGuestChoices, clearGuestChoices, GUEST_LIMIT } from '../src/core/taste-map.js';

const W = {
  o1: { id: 'o1', artistId: 'a1', category: 'oil', style: 'Abstract' },
  o2: { id: 'o2', artistId: 'a2', category: 'oil', style: 'Realism' },
  p1: { id: 'p1', artistId: 'a3', category: 'photography', style: 'Abstract' },
  p2: { id: 'p2', artistId: 'a4', category: 'photography', style: 'Minimalism' },
};
const lookup = (id) => W[id];
const pick = (winner, loser) => ({ winner, loser });

test('no Taste Map before the minimum number of picks: an honest count instead', () => {
  const map = tasteMap(Array(MIN_CHOICES - 1).fill(pick('o1', 'p2')), lookup);
  assert.equal(MIN_CHOICES, 10);
  assert.equal(map.total, 9);
  assert.equal(map.ready, false);
  assert.equal(tasteMap(Array(MIN_CHOICES).fill(pick('o1', 'p2')), lookup).ready, true);
});

test('every claim carries its evidence: chosen and offered counts per value', () => {
  const choices = [...Array(6).fill(pick('o1', 'p2')), ...Array(2).fill(pick('p2', 'o1')), ...Array(2).fill(pick('o1', 'o2'))];
  const map = tasteMap(choices, lookup);
  const medium = map.dims.find((d) => d.key === 'category');
  assert.deepEqual(medium.rows[0], { value: 'oil', chosen: 6, shown: 8 }, 'oil vs oil picks say nothing about medium');
  assert.deepEqual(medium.rows[1], { value: 'photography', chosen: 2, shown: 8 });
  const movement = map.dims.find((d) => d.key === 'style');
  assert.deepEqual(movement.rows.map((r) => [r.value, r.chosen, r.shown]), [['Abstract', 8, 10], ['Minimalism', 2, 8]]);
});

test('only dimensions with real data: medium and movement; no colour, subject or mood', () => {
  const map = tasteMap(Array(10).fill(pick('o1', 'p2')), lookup);
  assert.deepEqual(map.dims.map((d) => d.key), ['category', 'style']);
  const same = tasteMap(Array(10).fill(pick('o1', 'o1x')), (id) => (id === 'o1x' ? { ...W.o1, id: 'o1x' } : W[id]));
  assert.deepEqual(same.dims, [], 'identical medium and movement on both sides: nothing to claim');
});

test('picks of removed works are left out of the map', () => {
  const map = tasteMap([pick('o1', 'gone'), pick('o1', 'p2')], lookup);
  assert.equal(map.total, 1);
});

test('pairs: two different works, by different artists, contrasting when possible, avoiding recent ones', () => {
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const works = Object.values(W);
  for (let i = 0; i < 50; i++) {
    const [a, b] = pickPair(works, { rng });
    assert.notEqual(a.id, b.id);
    assert.notEqual(a.artistId, b.artistId);
    assert.ok(a.category !== b.category || a.style !== b.style);
  }
  for (let i = 0; i < 20; i++) {
    const pair = pickPair(works, { recent: ['o1', 'o2'], rng });
    assert.deepEqual(pair.map((w) => w.id).sort(), ['p1', 'p2']);
  }
  assert.equal(pickPair([W.o1]), null);
  assert.equal(pickPair([]), null);
});

test('guest picks stay on this device, capped, and clear on sign-in', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  assert.deepEqual(loadGuestChoices(storage), []);
  saveGuestChoices(Array.from({ length: GUEST_LIMIT + 20 }, (_, i) => ({ id: `g${i}`, winner: 'o1', loser: 'p2' })), storage);
  assert.equal(loadGuestChoices(storage).length, GUEST_LIMIT);
  clearGuestChoices(storage);
  assert.deepEqual(loadGuestChoices(storage), []);
  mem.set('abremi:taste-guest', 'not json');
  assert.deepEqual(loadGuestChoices(storage), []);
});
