import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hallWorks, hallStep, hallIndexOf } from '../src/core/museum-mode.js';

const works = [
  { id: 'a', member: true, image: 'a.jpg', createdAt: 1 },
  { id: 'b', member: true, image: 'b.jpg', createdAt: 3 },
  { id: 'c', member: true, image: '', createdAt: 5 },
  { id: 'd', member: false, image: 'd.jpg', createdAt: 9 },
  { id: 'e', member: true, sample: true, image: 'e.jpg', createdAt: 7 },
  { id: 'f', member: true, image: 'f.jpg', createdAt: 2 },
];

test('only real member works with a picture, newest first', () => {
  assert.deepEqual(hallWorks(works).map((w) => w.id), ['b', 'f', 'a']);
  assert.deepEqual(hallWorks(works, { hidden: (w) => w.id === 'f' }).map((w) => w.id), ['b', 'a']);
});

test('walking goes round at the ends', () => {
  assert.equal(hallStep(0, 3, -1), 2);
  assert.equal(hallStep(2, 3, 1), 0);
  assert.equal(hallStep(1, 3, 1), 2);
  assert.equal(hallStep(0, 0, 1), 0);
});

test('a link to a work opens the hall at that work, or at the start', () => {
  const list = hallWorks(works);
  assert.equal(hallIndexOf(list, 'f'), 1);
  assert.equal(hallIndexOf(list, 'zzz'), 0);
});
