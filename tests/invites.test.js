import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteLink, inviteMessage, inviteCardHTML, inviteLandingHTML, INVITE_CODE_RE } from '../src/ui/views/invites.js';

test('invite links: hash link with an 8-character code; the message carries the link', () => {
  assert.equal(inviteLink('ab12cd34'), 'https://abremi.app/#invite/ab12cd34');
  assert.ok(INVITE_CODE_RE.test('ab12cd34'));
  assert.ok(!INVITE_CODE_RE.test('AB12CD34') && !INVITE_CODE_RE.test('ab12') && !INVITE_CODE_RE.test('ab12cd34/x'));
  assert.match(inviteMessage('https://abremi.app/#invite/ab12cd34'), /https:\/\/abremi\.app\/#invite\/ab12cd34/);
});

test('the card shows a count only, says there are no rewards, and Share only where the phone can share', () => {
  const none = inviteCardHTML({ link: 'https://abremi.app/#invite/ab12cd34', joined: 0 });
  assert.match(none, /No one has joined/);
  assert.doesNotMatch(none, /friend-share/);
  assert.match(none, /no rewards/);
  assert.match(inviteCardHTML({ link: 'x', joined: 1 }), /1 person joined/);
  const many = inviteCardHTML({ link: 'x', joined: 3, canShare: true });
  assert.match(many, /3 people joined/);
  assert.match(many, /friend-share/);
  assert.match(inviteCardHTML({}), /Getting your link/);
  assert.match(inviteCardHTML({ error: 'Nope' }), /Nope/);
});

test('the landing page: join for guests, welcome back for members, no payment', () => {
  const guest = inviteLandingHTML({ signedIn: false });
  assert.match(guest, /data-act="sign-in"/);
  assert.match(guest, /No payment needed/);
  const member = inviteLandingHTML({ signedIn: true });
  assert.doesNotMatch(member, /data-act="sign-in"/);
  assert.match(member, /already a member/);
});
