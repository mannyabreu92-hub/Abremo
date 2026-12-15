// The weekly email's unsubscribe link (api/unsubscribe.js), with a stand-in database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createUnsubscribe } from '../api/unsubscribe.js';

const TOKEN = '3f2b8c1e-9d4a-4b7e-8c21-5a6f0e9d1c42';
function fakeDb(ok = true) {
  const calls = [];
  return { calls, fetchImpl: async (url, init) => { calls.push({ url, init }); return new Response(ok ? 'true' : 'err', { status: ok ? 200 : 500 }); } };
}

test('opening the link asks first, so email scanners never unsubscribe anyone', async () => {
  const db = fakeDb();
  const run = createUnsubscribe({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co/', supabaseKey: 'pk' });
  const { status, html } = await run('GET', TOKEN);
  assert.equal(status, 200);
  assert.match(html, /Stop the weekly email\?/);
  assert.match(html, new RegExp(`<form method="post" action="/api/unsubscribe\\?t=${TOKEN}">`));
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.equal(db.calls.length, 0);
});

test('pressing the button (or a mail app’s one-click) turns the weekly email off with the public key', async () => {
  const db = fakeDb();
  const run = createUnsubscribe({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co/', supabaseKey: 'pk' });
  const { status, html } = await run('POST', TOKEN);
  assert.equal(status, 200);
  assert.match(html, /You’re unsubscribed/);
  assert.equal(db.calls[0].url, 'https://db.example.co/rest/v1/rpc/digest_unsubscribe');
  assert.equal(db.calls[0].init.headers.Authorization, 'Bearer pk');
  assert.deepEqual(JSON.parse(db.calls[0].init.body), { p_token: TOKEN });
});

test('bad tokens, no database and database errors end with a plain page', async () => {
  const db = fakeDb();
  const run = createUnsubscribe({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' });
  for (const bad of ['', 'abc', '"><script>alert(1)</script>', `${TOKEN}x`]) {
    const { status, html } = await run('POST', bad);
    assert.equal(status, 400);
    assert.match(html, /This link doesn’t work/);
    assert.ok(!html.includes('<script>'));
  }
  assert.equal(db.calls.length, 0);
  assert.equal((await createUnsubscribe({ fetchImpl: db.fetchImpl, supabaseUrl: '', supabaseKey: '' })('POST', TOKEN)).status, 503);
  const failing = createUnsubscribe({ fetchImpl: fakeDb(false).fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' });
  const out = await failing('POST', TOKEN);
  assert.equal(out.status, 502);
  assert.match(out.html, /Something went wrong/);
});

test('instant email alerts (0037) have their own link: asks first, then pauses only the instant emails', async () => {
  const db = fakeDb();
  const run = createUnsubscribe({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' });
  const ask = await run('GET', TOKEN, 'instant');
  assert.match(ask.html, /Stop instant email alerts\?/);
  assert.match(ask.html, new RegExp(`action="/api/unsubscribe\\?t=${TOKEN}&amp;k=instant"`));
  assert.equal(db.calls.length, 0);
  const done = await run('POST', TOKEN, 'instant');
  assert.match(done.html, /won’t get instant email alerts/);
  assert.equal(db.calls[0].url, 'https://db.example.co/rest/v1/rpc/instant_unsubscribe');
  const other = await run('POST', TOKEN, 'nonsense');
  assert.equal(db.calls[1].url, 'https://db.example.co/rest/v1/rpc/digest_unsubscribe', 'anything else is the weekly email');
  assert.match(other.html, /won’t get the weekly email/);
});

test('the unsubscribe page wears the brand: ink, the mark and ABREMI, a bone button', async () => {
  const { unsubscribePageHTML } = await import('../api/unsubscribe.js');
  for (const kind of ['weekly', 'instant']) {
    const html = unsubscribePageHTML({ state: 'ask', token: TOKEN, kind });
    assert.match(html, /background:#060505/);
    assert.match(html, /<img src="\/brand\/email-header\.png" alt="ABREMI"/);
    assert.match(html, /<button type="submit">Unsubscribe<\/button>/);
    assert.doesNotMatch(html, /#d6ad68|border-radius:999px/);
  }
});
