import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedWorld } from '../src/core/seed.js';
import { artSVG } from '../src/ui/art.js';

test('street art is hand-painted as a mural: no typed words, no clip-art drips', () => {
  const street = buildSeedWorld().artworks.filter((a) => a.category === 'street');
  assert.ok(street.length > 10);
  for (const a of street.slice(0, 12)) {
    const svg = artSVG(a);
    assert.doesNotMatch(svg, /<text/, `${a.title} has no lettering`);
    assert.doesNotMatch(svg, /Impact/);
    assert.match(svg, /^<svg /);
  }
});
