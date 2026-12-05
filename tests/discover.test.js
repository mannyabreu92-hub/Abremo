import test from 'node:test';
import assert from 'node:assert/strict';
import { interestsOf, suggestArtists, freshWorks } from '../src/core/discover.js';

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
