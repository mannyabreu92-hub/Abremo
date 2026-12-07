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
