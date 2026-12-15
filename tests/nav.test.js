import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSubPage, backTarget, isBackSwipe, arrangeDiscover, ROOT_VIEWS } from '../src/core/nav.js';

test('tab pages have no Back bar; every other page does', () => {
  for (const v of ROOT_VIEWS) assert.equal(isSubPage(v), false, v);
  assert.equal(isSubPage('art', 'w1'), true);
  assert.equal(isSubPage('artist', 'a1'), true);
  assert.equal(isSubPage('charts'), true);
  assert.equal(isSubPage('community', 'artists'), true, 'a page inside a tab');
});

test('Back goes one step back when there is app history, else up to the section', () => {
  const sections = { art: 'shop', artist: 'artists', artists: 'artists', post: 'community' };
  assert.deepEqual(backTarget('art', 'w1', 3, sections), { history: true });
  assert.deepEqual(backTarget('art', 'w1', 0, sections), { hash: 'shop' });
  assert.deepEqual(backTarget('post', 'p1', 0, sections), { hash: 'community' });
  assert.deepEqual(backTarget('community', 'artists', 0, sections), { hash: 'community' });
  assert.deepEqual(backTarget('artists', '', 0, sections), { hash: 'home' }, 'never loops to itself');
  assert.deepEqual(backTarget('privacy', '', 0, sections), { hash: 'home' });
});

test('only a rightward swipe from the left edge counts as Back', () => {
  assert.equal(isBackSwipe({ x: 8, y: 300 }, { x: 140, y: 320 }), true);
  assert.equal(isBackSwipe({ x: 120, y: 300 }, { x: 300, y: 300 }), false, 'not from the edge');
  assert.equal(isBackSwipe({ x: 8, y: 300 }, { x: 40, y: 300 }), false, 'too short');
  assert.equal(isBackSwipe({ x: 8, y: 300 }, { x: 120, y: 420 }), false, 'mostly a scroll');
  assert.equal(isBackSwipe(null, { x: 1, y: 1 }), false);
});

test('Featured sits lower on Discover, after your rows and the first styles', () => {
  const order = arrangeDiscover({ featured: 'F', subscribers: 'S', forYou: 'Y', styles: ['a', 'b', 'c', 'd'] });
  assert.deepEqual(order, ['Y', 'S', 'a', 'b', 'F', 'c', 'd']);
  assert.deepEqual(arrangeDiscover({ featured: 'F', styles: ['a'] }), ['a', 'F'], 'few styles: still shown, at the end');
  assert.deepEqual(arrangeDiscover({ featured: '', forYou: 'Y', styles: [] }), ['Y'], 'empty rows drop out');
});
