import { test } from 'node:test';
import assert from 'node:assert/strict';
import { showWorks, showStep, visibleShows, showProblem } from '../src/core/curated-shows.js';

const byId = { a: { id: 'a', image: 'x' }, b: { id: 'b', image: 'y' }, c: { id: 'c', image: 'z' } };

test('works come in the show’s order; missing and hidden works are skipped', () => {
  assert.deepEqual(showWorks({ artwork_ids: ['c', 'gone', 'a', 'b'] }, byId, (w) => w.id === 'b').map((w) => w.id), ['c', 'a']);
  assert.deepEqual(showWorks(null, byId), []);
});

test('a walk has an opening wall, the works, and a closing wall, and stops at both ends', () => {
  assert.equal(showStep(0, -1, 3), 0);
  assert.equal(showStep(0, 1, 3), 1);
  assert.equal(showStep(3, 1, 3), 4, 'after the last work: the closing wall');
  assert.equal(showStep(4, 1, 3), 4);
  assert.equal(showStep(NaN, 1, 3), 1);
});

test('members only see published shows that have a work they can see', () => {
  const list = [{ id: 1, published: true, artwork_ids: ['a'] }, { id: 2, published: false, artwork_ids: ['a'] }, { id: 3, published: true, artwork_ids: ['gone'] }];
  assert.deepEqual(visibleShows(list, byId).map((s) => s.id), [1]);
});

test('the same checks as the server', () => {
  assert.match(showProblem({ title: '  ' }), /title/);
  assert.match(showProblem({ title: 'x'.repeat(81) }), /title/);
  assert.match(showProblem({ title: 'A', intro: 'x'.repeat(801) }), /800/);
  assert.match(showProblem({ title: 'A', ids: ['a', 'a'] }), /only once/);
  assert.match(showProblem({ title: 'A', published: true }), /at least one/);
  assert.match(showProblem({ title: 'A', ids: Array.from({ length: 61 }, (_, i) => `w${i}`) }), /60/);
  assert.equal(showProblem({ title: 'Blue Hours', ids: ['a'], published: true }), '');
});
