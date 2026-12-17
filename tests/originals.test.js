// Abremi Originals (switch studio_originals, 0035): the starter catalog credited to Abremi's own studio,
// painted stroke by stroke by the Originals painter. Nothing here takes payment or changes the rankings math.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedWorld, STYLES, CATEGORIES } from '../src/core/seed.js';
import { sampleCatalog } from '../src/core/community.js';
import { createWorld } from '../src/core/world.js';
import { originalsCatalog, STUDIO_ID, STUDIO_NAME, STUDIO_MEDIUM, MOODS, moodOf, isRetiredSampleArtist, LIFE_SERIES } from '../src/core/originals.js';
import { paintedSVG, handFor, hasLifeScene, mediumFor } from '../src/ui/art-painted.js';
import es from '../src/i18n/es.js';
import fr from '../src/i18n/fr.js';
import pt from '../src/i18n/pt.js';
import zh from '../src/i18n/zh.js';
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
  // Ids are unchanged, so admirations and treasures members already gave still apply; titles are too,
  // except the twelve works that became A Life in Pictures.
  assert.deepEqual(originals.artworks.map((w) => w.id), catalog.artworks.map((w) => w.id));
  const retitled = originals.artworks.filter((w, i) => w.title !== catalog.artworks[i].title);
  assert.equal(retitled.length, LIFE_SERIES.length);
  assert.ok(retitled.every((w) => w.series === 'life'));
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
    const key = `${w.category}|${w.style}|${mediumFor(w)}`;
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
  for (const w of originals.artworks.filter((x) => mediumFor(x) === 'paint').slice(0, 60)) {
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
  const painted = originals.artworks.filter((w) => mediumFor(w) === 'paint');
  const hands = new Set(painted.map((w) => handFor(w)));
  assert.ok(hands.size >= 5, `${[...hands].join(', ')}`);
  // Different sittings: grounds differ from work to work.
  const grounds = painted.map((w) => paintedSVG(w)).map((s) => s.match(/<rect x="-12" y="-12" width="324" height="424" fill="(#[0-9a-f]{6})"/)[1]);
  assert.ok(new Set(grounds).size > painted.length * 0.6, `${new Set(grounds).size} distinct grounds`);
});

test('Originals are made in many media, not all in oil: prints, drawings, watercolour, mosaic, glass, collage and photographs', () => {
  const works = originals.artworks;
  const by = {};
  for (const w of works) (by[mediumFor(w)] ||= []).push(w);
  const sign = {
    screenprint: /<pattern [^>]*><circle /, // a halftone tint
    linocut: /feComposite in="ink" in2="holes" operator="out"/, // ink broken by the paper
    charcoal: /stroke-linecap="round" filter="url\(#[^)]+t\)"/, // strokes caught on the paper's tooth
    watercolor: /feMorphology in="SourceAlpha" operator="erode"/, // the dried rim of a wash
    mosaic: /feDiffuseLighting/, // tesserae catching the light
    glass: /stroke="#1d1a17" stroke-width="2.6"/, // lead between the panes
    collage: /feDropShadow/, // paper laid over paper
    photo: /href="data:image\/bmp;base64,/, // continuous tone
    pastel: /<g data-medium="pastel" filter="url\(#[^)]+t\)">/, // chalk caught on the paper's tooth
    encaustic: /feFuncR type="discrete"[\s\S]*feSpecularLighting/, // pooled wax with a glossy surface
    acrylic: /<path d="M[^"]+" stroke="#[0-9a-f]{6}" stroke-width/, // opaque brush strokes
    gouache: /<path d="M[^"]+" stroke="#[0-9a-f]{6}" stroke-width/,
  };
  for (const [m, re] of Object.entries(sign)) {
    assert.ok((by[m] || []).length >= 20, `${m}: ${(by[m] || []).length} works`);
    for (const w of by[m].slice(0, 8)) {
      const svg = paintedSVG(w);
      assert.match(svg, re, `${w.id} is a ${m}`);
      assert.doesNotMatch(svg, /undefined|NaN|Infinity/, `${w.id} ${m}`);
      assert.doesNotMatch(svg, /mix-blend-mode:screen/, `${w.id} ${m} has no glows`);
      assert.ok(svg.length < 140_000, `${w.id} ${m} is ${svg.length} bytes`);
    }
  }
  assert.ok(by.paint.length / works.length < 0.4, `${by.paint.length} of ${works.length} are oil paintings`);
  // Oil works are painted (in oil, acrylic, gouache or hot wax); photographs are photographs.
  assert.ok(works.filter((w) => w.category === 'oil').every((w) => ['paint', 'acrylic', 'gouache', 'encaustic'].includes(mediumFor(w))));
  assert.ok(works.filter((w) => w.category === 'photography').every((w) => mediumFor(w) === 'photo'));
  // Two flags keep their colours.
  assert.equal(mediumFor(works.find((w) => w.scene === 'twoflags')), 'paint');
  // No single medium dominates the collection.
  assert.ok(Object.keys(by).length >= 13, Object.keys(by).join(', '));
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

test('A Life in Pictures: each work of the series is in the catalog once, opens its movement and has a scene of its own', () => {
  const works = originalsCatalog(catalog).artworks;
  const life = works.filter((w) => w.series === 'life');
  assert.equal(life.length, LIFE_SERIES.length);
  assert.equal(new Set(life.map((w) => w.scene)).size, LIFE_SERIES.length, 'no scene is used twice');
  for (const entry of LIFE_SERIES) {
    const w = life.find((x) => x.scene === entry.scene);
    assert.ok(w, entry.scene);
    assert.equal(w.title, entry.title);
    assert.equal(w.style, entry.style);
    assert.ok(hasLifeScene(w), `${entry.scene} has a painted scene`);
    const ofStyle = LIFE_SERIES.filter((e) => e.style === entry.style).length;
    assert.ok(w.variant < ofStyle + 5, `${entry.title} is among the first works of ${entry.style}`);
    assert.notEqual(w.category, 'street');
    assert.notEqual(w.category, 'sculpture');
    assert.equal(w.price, null, 'no price on an Original');
    const svg = paintedSVG(w);
    assert.match(svg, /^<svg /);
    assert.ok(svg.length > (mediumFor(w) === 'paint' ? 20000 : 8000), `${entry.title} is fully made`);
    assert.ok(svg.length < 140_000, `${entry.title} is ${svg.length} bytes`);
    assert.doesNotMatch(svg.replace(/base64,[^"]+/g, ''), /undefined|NaN|Infinity/, entry.title);
  }
  // Every other work is untouched by the series.
  assert.ok(works.filter((w) => !w.series).every((w) => !w.scene && !w.story));
});

test('A Life in Pictures: the wall texts name no one and are translated into every language', () => {
  for (const entry of LIFE_SERIES) {
    assert.doesNotMatch(entry.story, /Manny|Oscar|Abreu/i);
    for (const [lang, dict] of Object.entries({ es, fr, pt, zh })) assert.ok(dict[entry.story], `${lang}: ${entry.title}`);
  }
  for (const dict of [es, fr, pt, zh]) assert.ok(dict['From the series A Life in Pictures']);
});

test('A Life in Pictures, second set: each work is made in its own medium, and the first twelve are unchanged', () => {
  const works = originalsCatalog(catalog).artworks;
  const m = (scene) => mediumFor(works.find((w) => w.scene === scene));
  // The first set keeps the media it was first shown in (the home page hero among them).
  assert.deepEqual(['colonial', 'malecon', 'firstnight', 'twoshadows', 'homecoming', 'boots', 'dogtags', 'farewell'].map(m),
    ['paint', 'paint', 'paint', 'mosaic', 'paint', 'screenprint', 'photo', 'watercolor']);
  // The second set covers the new media.
  const second = ['cacao', 'zincroof', 'apagon', 'colmado', 'guagua', 'ruck', 'scouts', 'bluebonnets', 'twoboys', 'whitecoat', 'graduation'];
  const media = new Set(second.map(m));
  for (const want of ['watercolor', 'gouache', 'encaustic', 'acrylic', 'pastel', 'charcoal', 'paint']) assert.ok(media.has(want), want);
  // Places and years are named; people are not.
  for (const e of LIFE_SERIES) assert.doesNotMatch(e.title, /Manny|Oscar|Abreu/i);
});
