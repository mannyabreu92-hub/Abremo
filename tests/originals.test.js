// Abremi Originals (switch studio_originals, 0035): the starter catalog credited to Abremi's own studio,
// painted by the luminous renderer. Nothing here takes payment or changes the rankings math.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedWorld, STYLES, CATEGORIES } from '../src/core/seed.js';
import { sampleCatalog } from '../src/core/community.js';
import { createWorld } from '../src/core/world.js';
import { originalsCatalog, STUDIO_ID, STUDIO_NAME, STUDIO_MEDIUM, MOODS, moodOf, isRetiredSampleArtist } from '../src/core/originals.js';
import { luminousSVG } from '../src/ui/art-luminous.js';
import { artSVG } from '../src/ui/art.js';

const catalog = sampleCatalog(buildSeedWorld());
const originals = originalsCatalog(catalog);

test('every starter work is credited to the one real studio; no made-up artist remains', () => {
  assert.equal(originals.artists.length, 1);
  const [studio] = originals.artists;
  assert.equal(studio.id, STUDIO_ID);
  assert.equal(studio.name, STUDIO_NAME);
  assert.ok(studio.original && studio.sample);
  assert.equal(originals.artworks.length, catalog.artworks.length);
  const names = new Set(catalog.artists.map((a) => a.name));
  for (const w of originals.artworks) {
    assert.equal(w.artistId, STUDIO_ID);
    assert.ok(w.original && w.sample, 'kept out of the sitemap, reports and the Index like before');
    assert.equal(w.medium, STUDIO_MEDIUM, 'labelled honestly as generative digital work, never oil or bronze');
    assert.equal(w.price, null, 'no invented price: price on request');
    assert.equal(w.availability, 'on_request');
    assert.equal(w.mood, moodOf(w.style));
    assert.ok(!names.has(w.title));
  }
  // Ids and titles are unchanged, so admirations and treasures members already gave still apply.
  assert.deepEqual(originals.artworks.map((w) => [w.id, w.title]), catalog.artworks.map((w) => [w.id, w.title]));
  assert.ok(isRetiredSampleArtist('a12') && !isRetiredSampleArtist('studio') && !isRetiredSampleArtist('m_123'));
});

test('every movement has a mood', () => {
  for (const s of STYLES) assert.ok(MOODS[s], s);
});

test('rankings are counted exactly as before: only real members’ activity ranks a work', () => {
  const liked = originals.artworks[42];
  const state = {
    user: { name: 'T', role: 'fan', country: 'US', plan: 'free' }, follows: {}, uploads: [], elo: {},
    rankedOnly: true, followerDeltas: {}, memberArtists: [], memberArtworks: [],
    deltas: { [liked.id]: { likes: { fan: 2, artist: 0, critic: 0, collector: 0 }, saves: { fan: 0, artist: 0, critic: 0, collector: 0 }, reviews: { count: 0, ratingSum: 0 } } },
  };
  const before = createWorld(catalog, state), after = createWorld(originals, state);
  assert.deepEqual(after.topArtworks().filter((r) => r.rank != null).map((r) => [r.item.id, r.rank, r.score]),
    before.topArtworks().filter((r) => r.rank != null).map((r) => [r.item.id, r.rank, r.score]));
  assert.equal(after.influence[liked.id], before.influence[liked.id]);
});

test('the luminous renderer paints every movement and medium, deterministically', () => {
  const seen = new Set();
  for (const w of originals.artworks) {
    const key = `${w.category}|${w.style}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const svg = luminousSVG(w);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 300 400"/);
    assert.ok(svg.endsWith('</svg>'));
    assert.doesNotMatch(svg, /undefined|NaN|Infinity/, key);
    assert.ok(svg.length < 90_000, `${key} is ${svg.length} bytes`);
    assert.equal(artSVG(w), svg, 'Originals use the luminous renderer');
  }
  for (const c of CATEGORIES) assert.ok([...seen].some((k) => k.startsWith(`${c.id}|`)), c.id);
  // The same work always looks the same; a sample work keeps its old picture.
  const w = originals.artworks[3];
  assert.equal(luminousSVG({ ...w }), luminousSVG(w));
  assert.notEqual(artSVG(catalog.artworks[3]), luminousSVG(w));
});

test('no two Originals look alike: every work has its own palette and composition', () => {
  const svgs = originals.artworks.map((w) => luminousSVG(w));
  assert.equal(new Set(svgs).size, svgs.length);
  // Each work's colours are its own (the light colour in its halo differs from work to work).
  const lights = svgs.map((s) => s.match(/<radialGradient id="l[a-z0-9]+h"><stop offset="0%" stop-color="(#[0-9a-f]{6})"/)[1]);
  assert.ok(new Set(lights).size > svgs.length * 0.9, `${new Set(lights).size} distinct palettes`);
});
