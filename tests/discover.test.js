import test from 'node:test';
import assert from 'node:assert/strict';
import { interestsOf, suggestArtists, freshWorks, discoverRows } from '../src/core/discover.js';

const artist = (id, country, extra = {}) => ({ id, name: id, country, member: true, ...extra });
const work = (id, artistId, category, style, createdAt) => ({ id, artistId, category, style, createdAt, member: true });

const artists = [
  artist('m_me', 'PT', { isMe: true }),
  artist('m_painter_pt', 'PT'),
  artist('m_painter_us', 'US'),
  artist('m_photo_pt', 'PT'),
  artist('m_sculptor_jp', 'JP'),
  artist('m_followed', 'PT'),
  artist('m_empty', 'PT'),
  artist('s_sample', 'PT', { member: false, sample: true }),
];
const artworks = [
  work('w0', 'm_me', 'painting', 'Abstract', 10),
  work('w1', 'm_painter_pt', 'painting', 'Abstract', 50),
  work('w2', 'm_painter_us', 'painting', 'Abstract', 40),
  work('w3', 'm_photo_pt', 'photography', 'Minimalism', 60),
  work('w4', 'm_sculptor_jp', 'sculpture', 'Surrealism', 70),
  work('w5', 'm_followed', 'painting', 'Abstract', 80),
  { ...work('w6', 's_sample', 'painting', 'Abstract', 90), member: false },
];

test('an artist is shown artists in their medium and country first, with the reasons', () => {
  const interests = interestsOf({ mine: artworks.filter((w) => w.artistId === 'm_me') });
  const list = suggestArtists({ artists, artworks, follows: { m_followed: 'artist' }, interests, country: 'PT', day: 1 });
  assert.deepEqual(list.map((x) => x.artist.id).slice(0, 3), ['m_painter_pt', 'm_painter_us', 'm_photo_pt']);
  assert.deepEqual(list[0].reasons.map((r) => r.kind), ['category', 'style', 'country']);
  assert.equal(list[0].cover.id, 'w1');
  const ids = list.map((x) => x.artist.id);
  assert.ok(!ids.includes('m_me'), 'never yourself');
  assert.ok(!ids.includes('m_followed'), 'not artists you already follow');
  assert.ok(!ids.includes('m_empty'), 'only artists with at least one work');
  assert.ok(!ids.includes('s_sample'), 'never sample artists');
});

test('fans get suggestions from what they admire', () => {
  const interests = interestsOf({ taste: { styles: { Surrealism: 4 }, categories: { sculpture: 2 } } });
  const list = suggestArtists({ artists, artworks, interests, country: 'US', day: 1 });
  assert.equal(list[0].artist.id, 'm_sculptor_jp');
});

test('popularity, followers, scores and plans never change the order', () => {
  const interests = interestsOf({ mine: [artworks[0]] });
  const base = suggestArtists({ artists, artworks, interests, country: 'PT', day: 3, limit: 10 }).map((x) => x.artist.id);
  const boosted = artists.map((a) => ({ ...a, plan: 'pro', followers: { fan: 9999 }, score: 1e6, sponsored: true }));
  const boostedWorks = artworks.map((w) => ({ ...w, counts: { likes: 9999 }, elo: 3000 }));
  boosted[4] = { ...boosted[4], plan: 'studio' };
  assert.deepEqual(suggestArtists({ artists: boosted, artworks: boostedWorks, interests, country: 'PT', day: 3, limit: 10 }).map((x) => x.artist.id), base);
});

test('ties rotate from day to day, fairly', () => {
  const many = Array.from({ length: 12 }, (_, i) => artist(`m_a${i}`, 'FR'));
  const works = many.map((a, i) => work(`x${i}`, a.id, 'drawing', 'Realism', i));
  const firsts = new Set(Array.from({ length: 10 }, (_, d) => suggestArtists({ artists: many, artworks: works, day: d, limit: 1 })[0].artist.id));
  assert.ok(firsts.size > 3, 'different artists lead on different days');
});

test('filters by medium and country', () => {
  const list = suggestArtists({ artists, artworks, filter: { category: 'painting', country: 'US' }, day: 1 });
  assert.deepEqual(list.map((x) => x.artist.id), ['m_painter_us']);
});

test('fresh work: newest first, from artists you don’t follow, never yours or samples', () => {
  const list = freshWorks({ artworks, artists, follows: { m_followed: 'fan' } });
  assert.deepEqual(list.map((w) => w.id), ['w4', 'w3', 'w1', 'w2']);
  assert.deepEqual(freshWorks({ artworks, artists, filter: { country: 'PT' } }).map((w) => w.id), ['w5', 'w3', 'w1']);
});

test('Discover shows many styles at once, styles you like first, each row a fair daily rotation', () => {
  const many = [];
  for (let i = 0; i < 6; i++) many.push(work(`a${i}`, `x${i}`, 'painting', 'Abstract', i));
  for (let i = 0; i < 4; i++) many.push(work(`s${i}`, `y${i}`, 'photography', 'Surrealism', i));
  for (let i = 0; i < 3; i++) many.push(work(`m${i}`, `z${i}`, 'sculpture', 'Minimalism', i));
  many.push(work('lone', 'q', 'painting', 'Cubism', 1));
  const rows = discoverRows({ artworks: many, day: 3 });
  assert.deepEqual(rows.styles.map((r) => r.style), ['Abstract', 'Surrealism', 'Minimalism'], 'most work first; a style needs 3 works');
  assert.deepEqual(rows.forYou, [], 'nothing “for you” until we know your taste');
  const liked = discoverRows({ artworks: many, day: 3, interests: { categories: {}, styles: { Minimalism: 2 } } });
  assert.equal(liked.styles[0].style, 'Minimalism', 'a style you like comes first');
  assert.ok(liked.forYou.every((w) => w.style === 'Minimalism'));
  assert.deepEqual(discoverRows({ artworks: many, day: 3 }), rows, 'stable within a day');
  const other = discoverRows({ artworks: many, day: 4 });
  assert.notDeepEqual(other.styles[0].works.map((w) => w.id), rows.styles[0].works.map((w) => w.id), 'rotates by day');
  const photo = discoverRows({ artworks: many, day: 3, category: 'photography' });
  assert.deepEqual(photo.styles.map((r) => r.style), ['Surrealism'], 'the medium filter applies to every row');
});

test('featured and subscriber rows are separate, and a paid plan never changes any other row', () => {
  const many = [];
  for (let i = 0; i < 8; i++) many.push(work(`a${i}`, `x${i}`, 'painting', 'Abstract', i));
  const plain = discoverRows({ artworks: many, day: 9 });
  const paid = discoverRows({ artworks: many, day: 9, paidArtists: ['x2', 'x5'], featuredArtists: ['x1'] });
  assert.deepEqual(paid.subscribers.map((w) => w.id).sort(), ['a2', 'a5']);
  assert.deepEqual(paid.featured.map((w) => w.id), ['a1']);
  assert.deepEqual(paid.styles, plain.styles, 'style rows are identical with or without paid plans');
  assert.deepEqual(paid.forYou, plain.forYou);
  assert.deepEqual(plain.subscribers, []);
  assert.deepEqual(plain.featured, []);
});

test('newFromArtists: real members’ newest works, at most two per artist, never popularity', async () => {
  const { newFromArtists } = await import('../src/core/discover.js');
  const artists = [{ id: 'a' }, { id: 'b' }, { id: 'me', isMe: true }, { id: 's', sample: true }];
  const w = (id, artistId, createdAt, extra = {}) => ({ id, artistId, createdAt, member: true, category: 'oil', ...extra });
  const artworks = [
    w('a1', 'a', 10), w('a2', 'a', 20), w('a3', 'a', 30, { score: 999 }), w('b1', 'b', 15, { category: 'digital' }),
    w('mine', 'me', 40), w('samp', 's', 50), w('orig', 'a', 60, { original: true }), w('old', 'b', 0),
    { id: 'nm', artistId: 'b', createdAt: 70, member: false },
  ];
  assert.deepEqual(newFromArtists({ artworks, artists }).map((x) => x.id), ['a3', 'a2', 'b1'], 'newest first, two per artist; no own, sample, Original or non-member works');
  assert.deepEqual(newFromArtists({ artworks, artists, category: 'digital' }).map((x) => x.id), ['b1']);
  assert.deepEqual(newFromArtists({ artworks, artists, limit: 1 }).map((x) => x.id), ['a3']);
  assert.deepEqual(newFromArtists({ artworks: [], artists }), []);
});
