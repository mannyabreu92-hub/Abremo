import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artistWorks, siblings, moreByArtist } from '../src/core/artwork-details.js';

const works = [
  { id: 'a1', artistId: 'A', createdAt: 1 }, { id: 'a2', artistId: 'A', createdAt: 3 }, { id: 'a3', artistId: 'A', createdAt: 2 },
  { id: 'b1', artistId: 'B', createdAt: 9 }, { id: 'a4', artistId: 'A', createdAt: 4 },
];
const byId = (id) => works.find((w) => w.id === id);

test('the artist’s works, newest first, nobody else’s', () => {
  assert.deepEqual(artistWorks(works, byId('a1')).map((w) => w.id), ['a4', 'a2', 'a3', 'a1']);
  assert.deepEqual(artistWorks(works, null), []);
});

test('previous and next stop at the ends', () => {
  const first = siblings(works, byId('a4'));
  assert.equal(first.prev, null); assert.equal(first.next.id, 'a2'); assert.equal(first.index, 0); assert.equal(first.total, 4);
  const last = siblings(works, byId('a1'));
  assert.equal(last.prev.id, 'a3'); assert.equal(last.next, null);
  const alone = siblings(works, byId('b1'));
  assert.equal(alone.prev, null); assert.equal(alone.next, null); assert.equal(alone.total, 1);
});

test('more by this artist: never this work, goes round, at most n', () => {
  assert.deepEqual(moreByArtist(works, byId('a2')).map((w) => w.id), ['a3', 'a1', 'a4']);
  assert.deepEqual(moreByArtist(works, byId('a2'), 2).map((w) => w.id), ['a3', 'a1']);
  assert.deepEqual(moreByArtist(works, byId('b1')), []);
});
