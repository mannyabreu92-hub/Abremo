// Abremi Originals (switch studio_originals, 0035): the starter catalog credited to Abremi's own studio,
// painted stroke by stroke by the Originals painter. Nothing here takes payment or changes the rankings math.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedWorld, STYLES, CATEGORIES } from '../src/core/seed.js';
import { sampleCatalog } from '../src/core/community.js';
import { createWorld } from '../src/core/world.js';
import { originalsCatalog, STUDIO_ID, STUDIO_NAME, STUDIO_MEDIUM, MOODS, moodOf, isRetiredSampleArtist } from '../src/core/originals.js';
import { paintedSVG, handFor } from '../src/ui/art-painted.js';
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

test('the painter paints every movement and medium, deterministically', () => {
  const seen = new Set();
  for (const w of originals.artworks) {
    const key = `${w.category}|${w.style}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const svg = paintedSVG(w);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 300 400"/);
    assert.ok(svg.endsWith('</svg>'));
    assert.doesNotMatch(svg, /undefined|NaN|Infinity/, key);
    assert.ok(svg.length < 140_000, `${key} is ${svg.length} bytes`);
    assert.equal(artSVG(w), svg, 'Originals use the painter');
  }
  for (const c of CATEGORIES) assert.ok([...seen].some((k) => k.startsWith(`${c.id}|`)), c.id);
  // The same work always looks the same; a sample work keeps its old picture.
  const w = originals.artworks[3];
  assert.equal(paintedSVG({ ...w }), paintedSVG(w));
  assert.notEqual(artSVG(catalog.artworks[3]), paintedSVG(w));
});

test('Originals are painted, not airbrushed: strokes, one light, a canvas, no glows', () => {
  for (const w of originals.artworks.slice(0, 60)) {
    const svg = paintedSVG(w);
    assert.ok((svg.match(/<path /g) || []).length > 150, `${w.id} is built from brush strokes`);
    // One light per work: the surface relief and the canvas grain are lit from the same direction.
    const az = [...svg.matchAll(/feDistantLight azimuth="(\d+)"/g)].map((m) => m[1]);
    assert.ok(az.length >= 2 && new Set(az).size === 1, `${w.id} has one light direction`);
    assert.doesNotMatch(svg, /mix-blend-mode:screen|radialGradient/, `${w.id} has no glows or orbs`);
  }
});

test('no two Originals look alike, and they are painted in many different hands', () => {
  const svgs = originals.artworks.map((w) => paintedSVG(w));
  assert.equal(new Set(svgs).size, svgs.length);
  const hands = new Set(originals.artworks.map((w) => handFor(w)));
  assert.ok(hands.size >= 7, `${[...hands].join(', ')}`);
  // Different sittings: grounds differ from work to work.
  const grounds = svgs.map((s) => s.match(/<rect x="-12" y="-12" width="324" height="424" fill="(#[0-9a-f]{6})"/)[1]);
  assert.ok(new Set(grounds).size > svgs.length * 0.6, `${new Set(grounds).size} distinct grounds`);
});

test('Originals are dealt their scenes in turn: neighbours in a movement never share a scene, and repeats come at another time of day', async () => {
  const { sceneKey } = await import('../src/ui/art-painted.js');
  const byStyle = {};
  for (const w of originals.artworks) (byStyle[w.style] ||= []).push(w);
  for (const [style, works] of Object.entries(byStyle)) {
    assert.deepEqual(works.map((w) => w.variant), works.map((_, i) => i), `${style}: variants in order`);
    const keys = works.map(sceneKey);
    const n = keys[0].scenes;
    assert.ok(n >= 6, `${style} has ${n} scenes`);
    for (let i = 0; i + n <= keys.length; i++) {
      assert.equal(new Set(keys.slice(i, i + n).map((k) => k.scene)).size, n, `${style}: any ${n} in a row are all different scenes`);
    }
    for (let i = n; i < keys.length; i++) assert.notEqual(keys[i].time, keys[i - n].time, `${style}: a repeated scene comes at another time of day`);
  }
});
