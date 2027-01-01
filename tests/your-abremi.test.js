// "Your Abremi" welcome and the Artist Spotlight (0061): who sees the welcome, how works are chosen,
// and that neither screen shows prices, plans, test wording or counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldOnboard, pickWorks, onboardingSheet, ONBOARD_STEPS } from '../src/ui/views/onboarding.js';
import { buildSeedWorld } from '../src/core/seed.js';
import { spotlightSection, featureMeSheet, SPOTLIGHT_RULES } from '../src/ui/views/spotlight.js';

const fresh = { enabled: true, signedIn: false, seen: false, welcomed: false, interactions: 0, follows: 0 };

test('the welcome is only for brand-new guests, once', () => {
  assert.equal(shouldOnboard(fresh), true);
  assert.equal(shouldOnboard({ ...fresh, enabled: false }), false, 'switch off');
  assert.equal(shouldOnboard({ ...fresh, signedIn: true }), false, 'existing members never see it');
  assert.equal(shouldOnboard({ ...fresh, seen: true }), false, 'shown once');
  assert.equal(shouldOnboard({ ...fresh, welcomed: true }), false, 'not for visitors who already closed the old welcome');
  assert.equal(shouldOnboard({ ...fresh, interactions: 1 }), false);
  assert.equal(shouldOnboard({ ...fresh, follows: 2 }), false);
});

test('works to pick from cover as many styles as possible, with no repeats', () => {
  const works = [['a', 'Abstract'], ['b', 'Abstract'], ['c', 'Realism'], ['d', 'Pop'], ['e', 'Realism']].map(([id, style]) => ({ id, style }));
  assert.deepEqual(pickWorks(works, 3).map((w) => w.id), ['a', 'c', 'd']);
  assert.deepEqual(pickWorks(works, 5).map((w) => w.id), ['a', 'c', 'd', 'b', 'e']);
  assert.equal(pickWorks(works, 9).length, 5);
});

const BANNED = /\$|€|\bprice|\bplan\b|\bplans\b|\bpro\b|\belite\b|\bbeta\b|test mode|subscribe|\bNo\. \d/i;
test('no step shows prices, plans, test wording or rankings', () => {
  const works = [{ ...buildSeedWorld().artworks[0], id: 'w1', title: 'Tide', artistId: 'a1' }];
  for (let step = 0; step < ONBOARD_STEPS; step++) {
    for (const path of ['', 'make', 'collect', 'look']) {
      const html = onboardingSheet({ step, path, works, picked: new Set(['w1']), treasured: '', followed: new Set(), artists: { a1: { name: 'Ana' } } });
      assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), BANNED, `step ${step} (${path})`);
      assert.match(html, /onboard-done/, `step ${step} can always be left`);
    }
  }
  assert.match(onboardingSheet({ step: 0 }), /The next great artist could be you/);
  assert.match(onboardingSheet({ step: 4, path: 'make' }), /Your room is ready/);
  assert.match(onboardingSheet({ step: 4, path: 'collect' }), /Your collection has begun/);
});

test('the Spotlight says it is never paid and shows each rule', () => {
  assert.equal(spotlightSection([]), '', 'nothing to show and nobody can join');
  assert.match(spotlightSection([], { canJoin: true }), /It could be you/);
  assert.match(spotlightSection(['<article></article>']), /never paid for/);
  const sheet = featureMeSheet({ opted_in: false, removed: false, listed: false, checks: { photo: true } });
  assert.equal((sheet.match(/is-met/g) || []).length, 1);
  assert.equal((sheet.match(/is-missing/g) || []).length, SPOTLIGHT_RULES.length - 1);
  assert.match(featureMeSheet({ opted_in: true, removed: true, checks: {} }), /A moderator took your page out/);
  assert.doesNotMatch(featureMeSheet({ opted_in: true, removed: true, checks: {} }), /feature-me-set/, 'no way back in after a removal');
  assert.doesNotMatch(sheet.replace(/<[^>]+>/g, ' '), /\$|€|\bprice|\bplan\b|\bpro\b|\belite\b/i);
});
