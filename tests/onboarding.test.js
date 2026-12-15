import test from 'node:test';
import assert from 'node:assert/strict';
import { artistChecklist, inviteFromLink } from '../src/core/onboarding.js';

test('a brand-new member has nothing ticked', () => {
  const c = artistChecklist({ role: 'fan' });
  assert.equal(c.done, 0);
  assert.equal(c.complete, false);
  assert.deepEqual(c.steps.map((s) => s.id), ['role', 'portrait', 'bio', 'first-work', 'three-works', 'links', 'follow']);
  assert.ok(c.steps.every((s) => s.cta && (s.act || s.href)), 'every step says what to do next');
});

test('steps are ticked only by real account data', () => {
  const c = artistChecklist({ role: 'artist', artist: { avatarPath: 'p/1.jpg', bio: 'Too short', instagram: 'ana' }, works: 2, follows: 3 });
  const done = Object.fromEntries(c.steps.map((s) => [s.id, s.done]));
  assert.deepEqual(done, { role: true, portrait: true, bio: false, 'first-work': true, 'three-works': false, links: true, follow: true });
  const all = artistChecklist({ role: 'artist', artist: { avatarPath: 'p', bio: 'Painter in Lisbon, working in oil.', website: 'https://a.b' }, works: 3, follows: 5 });
  assert.equal(all.complete, true);
  assert.equal(all.done, all.total);
});

test('invite codes from links are cleaned and checked', () => {
  assert.equal(inviteFromLink(' ab12cd34 '), 'AB12CD34');
  assert.equal(inviteFromLink('<script>'), '');
  assert.equal(inviteFromLink(''), '');
  assert.equal(inviteFromLink('ABCDEFGHIJK'), '', 'too long');
});

test('profile at sign-up: asked only of new members, only while the switch is on, and not after skipping', async () => {
  const { needsProfileSetup } = await import('../src/core/onboarding.js');
  const base = { enabled: true, signedIn: true, name: 'Member 1A2B', skipped: false };
  assert.equal(needsProfileSetup(base), true);
  assert.equal(needsProfileSetup({ ...base, enabled: false }), false, 'switch off: nothing changes');
  assert.equal(needsProfileSetup({ ...base, enabled: undefined }), false, 'no switches loaded: nothing changes');
  assert.equal(needsProfileSetup({ ...base, signedIn: false }), false);
  assert.equal(needsProfileSetup({ ...base, skipped: true }), false);
  assert.equal(needsProfileSetup({ ...base, name: 'Ana Ruiz' }), false, 'members who chose a name are never asked');
  assert.equal(needsProfileSetup({ ...base, name: 'Member of the board' }), false);
});

test('profile at sign-up: suggests the country from the browser, and checks the form like the database', async () => {
  const { suggestedCountry, validateProfileSetup } = await import('../src/core/onboarding.js');
  const known = ['US', 'DO', 'FR', 'BR'];
  assert.equal(suggestedCountry('US', ['es-DO', 'es'], known), 'DO');
  assert.equal(suggestedCountry('FR', ['es-DO'], known), 'FR', 'a country already chosen is kept');
  assert.equal(suggestedCountry('US', ['en'], known), 'US');
  assert.equal(suggestedCountry('US', ['xx-ZZ'], known), 'US');
  const ok = { name: 'Ana Ruiz', country: 'DO', role: 'artist' };
  assert.deepEqual(validateProfileSetup(ok), []);
  assert.match(validateProfileSetup({ ...ok, name: '  ' })[0], /name/);
  assert.match(validateProfileSetup({ ...ok, name: 'x'.repeat(41) })[0], /40/);
  assert.match(validateProfileSetup({ ...ok, name: 'Member 1A2B' })[0], /own/);
  assert.match(validateProfileSetup({ ...ok, country: 'usa' })[0], /country/);
  assert.match(validateProfileSetup({ ...ok, role: 'critic' })[0], /Fan or Artist/, 'critic and collector stay verification-only');
});
