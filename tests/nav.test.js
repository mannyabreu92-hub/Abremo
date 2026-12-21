import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSubPage, backTarget, isBackSwipe, arrangeDiscover, heroArtwork, isHeroWorthy, heroOriginal, HERO_SCENES, ROOT_VIEWS } from '../src/core/nav.js';
import { originalsCatalog } from '../src/core/originals.js';
import { sampleCatalog } from '../src/core/community.js';
import { buildSeedWorld } from '../src/core/seed.js';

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
  assert.deepEqual(arrangeDiscover({ featured: 'F', forYou: 'Y', life: 'L', styles: ['a', 'b', 'c'] }), ['Y', 'L', 'a', 'b', 'F', 'c'], 'A Life in Pictures comes before the style rows');
});

test('the homepage leads with a strong work: a real photo or a finished Original, never a street mural', () => {
  const photo = { id: 'p', image: 'x.jpg' };
  const sample = { id: 's', image: 'x.jpg', sample: true };
  const orig = { id: 'o', original: true, category: 'oil' };
  const mural = { id: 'm', original: true, category: 'street' };
  const gen = { id: 'g' };
  assert.equal(isHeroWorthy(photo), true);
  assert.equal(isHeroWorthy(orig), true);
  for (const w of [sample, mural, gen, null]) assert.equal(isHeroWorthy(w), false);

  assert.equal(heroArtwork({ ranked: [gen, photo], masterpiece: orig, day: 3 }), orig, 'a strong masterpiece stays');
  assert.equal(heroArtwork({ ranked: [gen, mural, photo, orig], masterpiece: gen, day: 0 }), photo, 'ranking order');
  assert.equal(heroArtwork({ ranked: [gen, mural, photo, orig], masterpiece: gen, day: 1 }), orig, 'changes by day');
  const land = { id: 'l', style: 'Impressionism', category: 'oil' };
  const field = { id: 'f', style: 'Minimalism', category: 'oil' };
  const wall = { id: 'w', style: 'Expressionism', category: 'street' };
  assert.equal(heroArtwork({ ranked: [field, wall, land], masterpiece: wall, day: 1 }), land, 'only samples: a style that paints well');
  assert.equal(heroArtwork({ ranked: [field, wall], masterpiece: wall }), wall, 'nothing better: unchanged');
  assert.equal(heroArtwork({ ranked: [], masterpiece: null }), null);
});

test('the home page hangs one painting from A Life in Pictures a day, never a member photo', () => {
  const works = originalsCatalog(sampleCatalog(buildSeedWorld())).artworks;
  const seen = new Set();
  for (let day = 0; day < HERO_SCENES.length; day++) {
    const w = heroOriginal(works, day);
    assert.equal(w.series, 'life');
    assert.ok(!w.image, 'a painted Original, not a photo');
    seen.add(w.scene);
  }
  assert.equal(seen.size, HERO_SCENES.length, 'each of the six in turn');
  assert.equal(heroOriginal(works, HERO_SCENES.length).id, heroOriginal(works, 0).id);
  assert.equal(heroOriginal(works, -1).scene, HERO_SCENES.at(-1));
  assert.equal(heroOriginal([{ id: 'm1', image: 'x.jpg' }], 0), null, 'without the series: none (Today’s Masterpiece leads)');
});

test('arrangeDiscover: New from our artists comes right after your own row', () => {
  assert.deepEqual(arrangeDiscover({ forYou: 'Y', fresh: 'N', subscribers: 'S', featured: 'F', styles: ['a', 'b', 'c'] }), ['Y', 'N', 'S', 'a', 'b', 'F', 'c']);
  assert.deepEqual(arrangeDiscover({ fresh: 'N', styles: ['a'] }), ['N', 'a']);
});
