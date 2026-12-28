// Claim your page + reputation card (switches featured_claim, artist_reputation; migration 0060).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { claimBoxHTML, claimFormHTML, claimProblem, reputationCardHTML, qrSheetHTML, adminClaimsHTML } from '../src/ui/views/claim.js';
import { featuredArtistPage } from '../src/ui/views/featured.js';
import { useDictionary } from '../src/ui/i18n.js';
import es from '../src/i18n/es.js';
import qrcode from '../src/vendor/qrcode.js';

const base = { on: true, slug: 'wilson-abreu', name: 'Wilson Abreu' };
const fmt = (n) => String(n);

test('switch off: no claim box, and the book page is exactly what it was', () => {
  assert.equal(claimBoxHTML({ ...base, on: false }), '');
  const a = { slug: 'wilson-abreu', name: 'Wilson Abreu', original: 'en', text: { en: { head: 'Head', paras: ['One.'] } } };
  assert.equal(featuredArtistPage(a, {}, ''), featuredArtistPage(a, {}), 'an empty box changes nothing');
  assert.doesNotMatch(featuredArtistPage(a, {}), /claim/i);
});

test('claim box: unclaimed, pending, rejected, claimed by someone else, and your own page', () => {
  assert.match(claimBoxHTML(base), /Are you Wilson Abreu\?[\s\S]*data-act="claim-open" data-id="wilson-abreu"[\s\S]*Claim your page/);
  const pending = claimBoxHTML({ ...base, mine: { id: 'c1', status: 'pending' } });
  assert.match(pending, /being reviewed/);
  assert.match(pending, /data-act="claim-withdraw" data-id="c1"/);
  assert.doesNotMatch(pending, /claim-open/, 'no second claim while one is open');
  const rejected = claimBoxHTML({ ...base, mine: { id: 'c1', status: 'rejected', decision_note: 'We couldn’t confirm <it>' } });
  assert.match(rejected, /wasn’t approved/);
  assert.match(rejected, /We couldn’t confirm &lt;it&gt;/, 'the reason is shown, escaped');
  assert.match(rejected, /Claim again/);
  // Someone else's approved claim: a link to their artist page once it exists; no claim button.
  const joined = claimBoxHTML({ ...base, claimed: { slug: 'wilson-abreu', artist_id: 'm_abc' } });
  assert.match(joined, /Wilson Abreu is on Abremi\.[\s\S]*href="#artist\/m_abc"/);
  assert.doesNotMatch(joined, /claim-open/);
  assert.match(claimBoxHTML({ ...base, claimed: { slug: 'wilson-abreu', artist_id: null } }), /has joined Abremi/);
  // Your own page: no artist page yet → Post your art; then a link to it.
  assert.match(claimBoxHTML({ ...base, claimed: { slug: 'wilson-abreu', artist_id: null }, myPage: 'wilson-abreu' }), /This page is yours[\s\S]*data-act="post-art"/);
  assert.match(claimBoxHTML({ ...base, claimed: { slug: 'wilson-abreu', artist_id: 'm_me' }, myPage: 'wilson-abreu' }), /href="#artist\/m_me"/);
  // You already own another page: nothing to claim here.
  assert.equal(claimBoxHTML({ ...base, myPage: 'jose-almonte' }), '');
});

test('claim form: asks how to check it’s them, up to three links, an honesty box; says nothing goes on sale', () => {
  const f = claimFormHTML({ slug: 'wilson-abreu', name: 'Wilson Abreu' });
  assert.match(f, /id="claim-statement"/);
  assert.equal((f.match(/id="claim-link-\d"/g) || []).length, 3);
  assert.match(f, /id="claim-honest"/);
  assert.match(f, /Nothing is put up for sale/);
  assert.match(f, /critique stays here/);
  assert.equal(claimProblem({ statement: 'short', links: [], honest: true }), 'Tell us a little more so we can check it’s you');
  assert.equal(claimProblem({ statement: 'x'.repeat(30), links: ['http://example.com'], honest: true }), 'Links must start with https://');
  assert.equal(claimProblem({ statement: 'x'.repeat(30), links: [], honest: false }), 'Please confirm that everything is true.');
  assert.equal(claimProblem({ statement: 'x'.repeat(30), links: ['https://instagram.com/me'], honest: true }), '');
});

test('reputation card: real counts only; hidden numbers stay hidden and say “New to Abremi”; no score', () => {
  assert.equal(reputationCardHTML(null, { id: 'm_a', bookTitle: 'Book', fmt }), '', 'switch off or not a member artist');
  const thin = reputationCardHTML({ member_since: '2026-11', works: 2, admirations: null, treasures: null, followers: null }, { id: 'm_a', bookTitle: 'Book', fmt });
  assert.match(thin, /Works published<\/dt><dd>2</);
  assert.match(thin, /New to Abremi/);
  assert.doesNotMatch(thin, /Admirations received|Treasures received|Followers/, 'no 0s dressed up as activity');
  assert.doesNotMatch(thin, /score|rank No\./i);
  const full = reputationCardHTML({ member_since: '2026-11', works: 1, admirations: 12, treasures: null, followers: 30, featured_slug: 'wilson-abreu' }, { id: 'm_a', bookTitle: 'Top 100', fmt });
  assert.match(full, /Work published<\/dt><dd>1</);
  assert.match(full, /Admirations received<\/dt><dd>12</);
  assert.match(full, /Followers<\/dt><dd>30</);
  assert.doesNotMatch(full, /Treasures received|New to Abremi/);
  assert.match(full, /href="#featured\/wilson-abreu"/, 'links back to the book page and its critique');
  assert.match(full, /data-act="artist-qr" data-id="m_a"/);
  assert.match(full, /doesn’t affect rankings/);
});

test('QR code: a real QR of the abremi.app link, downloadable', () => {
  const qr = qrcode(0, 'M');
  qr.addData('https://abremi.app/artist/m_abc');
  qr.make();
  assert.ok(qr.getModuleCount() >= 21);
  const svg = qr.createSvgTag({ cellSize: 8, margin: 4, scalable: true });
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  const sheet = qrSheetHTML({ name: 'Ana <b>', url: 'https://abremi.app/artist/m_abc', svg, file: 'abremi-m_abc.svg' });
  assert.match(sheet, /download="abremi-m_abc.svg"/);
  assert.match(sheet, /href="data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  assert.match(sheet, /Ana &lt;b&gt;/);
});

test('moderators: the queue shows the claim, links, competing claims; reject needs a note', () => {
  const html = adminClaimsHTML([{ id: 'c1', featured_slug: 'wilson-abreu', statement: 'It is me <really>', links: ['https://instagram.com/w', 'javascript:alert(1)'],
    created_at: '2026-12-28T10:00:00Z', claimant_name: 'Will', claimant_role: 'fan', email: 'w@example.com', member_since: '2026-12-01T00:00:00Z', competing: 1 }], () => 'Wilson Abreu');
  assert.match(html, /Wilson Abreu/);
  assert.match(html, /It is me &lt;really&gt;/);
  assert.match(html, /href="https:\/\/instagram.com\/w"/);
  assert.doesNotMatch(html, /javascript:/, 'only https links');
  assert.match(html, /1 other claim for this page/);
  assert.match(html, /data-act="admin-claim-decide" data-id="c1" data-v="approve"/);
  assert.match(html, /required to reject/);
  assert.match(adminClaimsHTML([], () => ''), /No claims are waiting/);
});

test('Spanish: the claim box and the card are translated', () => {
  useDictionary('es', es);
  try {
    assert.match(claimBoxHTML(base), /¿Eres Wilson Abreu\?[\s\S]*Reclama tu página/);
    assert.match(reputationCardHTML({ works: 2, admirations: null, treasures: null, followers: null }, { id: 'm_a', bookTitle: 'B', fmt }), /Nuevo en Abremi/);
  } finally { useDictionary('en'); }
});

test('the app wires it behind both switches and never changes a role on approval', () => {
  const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  assert.match(app, /const claimsOn = \(\) => COMMUNITY && featureOn\('featured_claim'\)/);
  assert.match(app, /featureOn\('artist_reputation'\)/);
  const sql = readFileSync(new URL('../supabase/migrations/0060_claim_your_page.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(sql, /update (public\.)?profiles/i, 'approval changes no role');
  assert.doesNotMatch(sql, /update (public\.)?artworks|base_elo|price/i, 'no rankings or prices touched');
  assert.match(sql, /'featured_claim'[\s\S]*'artist_reputation'/);
});
