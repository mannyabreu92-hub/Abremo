// End-to-end test of Claim your page and the reputation card (switches featured_claim, artist_reputation;
// migration 0060). Switches off: book pages and artist pages are unchanged. On: an artist from the book claims
// their page; a rival claims too; nobody else sees open claims; a moderator rejects without a reason (refused),
// then approves one (the other is closed); the claimant posts and their artist page links back; the card shows
// real counts only, says "New to Abremi" when thin, and has a QR code.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const WIL = 'u-wil@example.com', RIV = 'u-riv@example.com', ADM = 'u-adm@example.com';
const FANS = Array.from({ length: 10 }, (_, i) => `u-fan${i}@example.com`);
const PAGE = '#featured/wilson-abreu';
const WHY = 'I am Wilson Abreu. My Instagram shows the same paintings that are in the book.';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => { if (!sessionStorage.getItem('cl-started')) { sessionStorage.setItem('cl-started', '1'); sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); } }, WIL);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const toastSays = (re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const setFeatures = (f) => page.evaluate((f) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...f }; window.__mockdb.save(d); }, f);
  const signInAs = (u) => page.evaluate((u) => { const s = u ? JSON.stringify({ id: u, email: u.slice(2) }) : 'null'; sessionStorage.setItem('mockcloud-session', s); localStorage.setItem('mockcloud-session', s); }, u);
  const bookPage = async () => { await open(PAGE); await page.waitForSelector('.featured-artist'); };
  const boxText = async () => { await page.waitForSelector('.claim-box'); return page.locator('.claim-box').textContent(); };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate(({ ids, fans }) => {
    const d = window.__mockdb.load();
    const at = '2026-11-02T12:00:00.000Z';
    const [wil, riv, adm] = ids;
    d.profiles[wil] = { id: wil, name: 'Wil A.', country: 'DO', role: 'fan', created_at: at };
    d.profiles[riv] = { id: riv, name: 'Rivka', country: 'US', role: 'fan', created_at: at };
    d.profiles[adm] = { id: adm, name: 'Moderator', country: 'US', role: 'fan', created_at: at };
    for (const f of fans) d.profiles[f] = { id: f, name: f.slice(2, 7), country: 'US', role: 'fan', created_at: at };
    d.admins = [adm];
    window.__mockdb.save(d);
  }, { ids: [WIL, RIV, ADM], fans: FANS });

  // ——— Switches off ———
  await bookPage();
  await page.waitForSelector('.master-critique');
  assert.equal(await page.locator('.claim-box').count(), 0);
  const offHTML = await page.locator('.featured-artist').innerHTML();
  step('switch off: no claim box on the book page');

  await setFeatures({ featured_claim: true });

  // ——— Claiming ———
  await bookPage();
  assert.match(await boxText(), /Are you Wilson Abreu\?/);
  assert.match(await page.locator('.master-critique').textContent(), /\S/, 'the critique is still on the page');
  await page.click('.claim-box [data-act=claim-open]');
  await page.waitForSelector('#claim-form');
  await page.fill('#claim-statement', 'It is me');
  await page.click('[data-act=claim-submit]');
  await page.waitForFunction(() => /a little more/.test(document.querySelector('#claim-error')?.textContent || ''));
  await page.fill('#claim-statement', WHY);
  await page.fill('#claim-link-1', 'http://insecure.example.com');
  await page.click('[data-act=claim-submit]');
  await page.waitForFunction(() => /https:\/\//.test(document.querySelector('#claim-error')?.textContent || ''));
  await page.fill('#claim-link-1', 'https://instagram.com/wilsonart');
  await page.click('[data-act=claim-submit]');
  await page.waitForFunction(() => /confirm/.test(document.querySelector('#claim-error')?.textContent || ''));
  await page.check('#claim-honest');
  await page.click('[data-act=claim-submit]');
  await toastSays(/Claim sent/);
  await page.waitForFunction(() => /being reviewed/.test(document.querySelector('.claim-box')?.textContent || ''));
  let claims = (await db()).featuredClaims;
  assert.deepEqual(claims.map((c) => [c.featured_slug, c.user_id, c.status, c.links]), [['wilson-abreu', WIL, 'pending', ['https://instagram.com/wilsonart']]]);
  assert.equal((await db()).profiles[WIL].role, 'fan', 'claiming changes no role');
  step('claim: checks the text, https links and the honesty box; then “being reviewed”');

  // A rival claims the same page. Guests see no trace of open claims.
  await signInAs(RIV);
  await bookPage();
  await page.click('.claim-box [data-act=claim-open]');
  await page.fill('#claim-statement', 'I am the painter Wilson Abreu, ask my gallery.');
  await page.check('#claim-honest');
  await page.click('[data-act=claim-submit]');
  await toastSays(/Claim sent/);
  await signInAs(null);
  await bookPage();
  assert.match(await boxText(), /Are you Wilson Abreu\?/, 'open claims leave no public trace');
  assert.doesNotMatch(await page.locator('.claim-box').textContent(), /joined|reviewed/);
  step('a rival claims too; guests see no trace of open claims');

  // ——— A moderator decides ———
  await signInAs(ADM);
  await open('#admin');
  await page.waitForSelector('#admin-claims .claim-card');
  assert.equal(await page.locator('#admin-claims .claim-card').count(), 2);
  const queue = await page.locator('#admin-claims').textContent();
  assert.match(queue, /Wilson Abreu/);
  assert.match(queue, /1 other claim for this page/);
  assert.match(queue, /instagram\.com\/wilsonart/);
  const wilClaim = claims[0].id;
  await page.click(`[data-act=admin-claim-decide][data-id="${wilClaim}"][data-v="reject"]`);
  await toastSays(/reason first/);
  assert.equal((await db()).featuredClaims.find((c) => c.id === wilClaim).status, 'pending', 'no reason: nothing rejected');
  await page.click(`[data-act=admin-claim-decide][data-id="${wilClaim}"][data-v="approve"]`);
  await toastSays(/Claim approved/);
  await page.waitForFunction(() => !document.querySelector('#admin-claims .claim-card'));
  claims = (await db()).featuredClaims;
  assert.deepEqual(claims.map((c) => [c.user_id, c.status]), [[WIL, 'approved'], [RIV, 'rejected']], 'exactly one winner');
  assert.match(claims[1].decision_note, /Another claim for this page was approved/);
  assert.equal((await db()).profiles[WIL].role, 'fan', 'approval changes no role');
  step('moderator: reject needs a reason; approving one closes the other');

  // The rival and guests now see the page as claimed; no artist page yet.
  await signInAs(RIV);
  await bookPage();
  assert.match(await boxText(), /Wilson Abreu has joined Abremi\./);
  assert.equal(await page.locator('.claim-box [data-act=claim-open]').count(), 0);
  // The claimant: "This page is yours" and Post your art.
  await signInAs(WIL);
  await bookPage();
  assert.match(await boxText(), /This page is yours/);
  assert.equal(await page.locator('.claim-box [data-act=post-art]').count(), 1);
  step('claimed: others see “has joined”; the claimant is asked to post a first work');

  // ——— They post a work: the book page links to their artist page, which links back ———
  await page.evaluate((wil) => {
    const d = window.__mockdb.load();
    d.profiles[wil].role = 'artist';
    d.artists[`m_${wil}`] = { id: `m_${wil}`, name: 'Wil A.', country: 'DO', created_at: '2026-12-28T10:00:00.000Z' };
    d.uploads.push({ id: 'u_wil1', artist_id: `m_${wil}`, owner: wil, title: 'Open Wound', category: 'oil', style: 'Expressionism', medium: 'Oil', year: 2026, price: null,
      image_path: null, thumb_path: null, width: 800, height: 1000, created_at: '2026-12-28T10:00:00.000Z' });
    window.__mockdb.save(d);
  }, WIL);
  await signInAs(null);
  await bookPage();
  assert.match(await boxText(), /Wilson Abreu is on Abremi\./);
  await page.click('.claim-box a[href^="#artist/"]');
  await page.waitForSelector('.artist-page');
  assert.equal(await page.locator('.reputation-card').count(), 0, 'reputation switch off: no card');
  const artistOff = await page.locator('.artist-header').innerHTML();
  await setFeatures({ artist_reputation: true });
  await open(`#artist/m_${WIL}`);
  await page.waitForSelector('.reputation-card');
  let card = await page.locator('.reputation-card').textContent();
  assert.match(card, /Member since November 2026/);
  assert.match(card, /Work published\s*1/);
  assert.match(card, /New to Abremi/);
  assert.doesNotMatch(card, /Admirations received|Followers/, 'no 0s dressed up as activity');
  assert.equal(await page.locator('.reputation-card a[href="#featured/wilson-abreu"]').count(), 1, 'links back to the book page');
  assert.equal(await page.locator('.artist-header').innerHTML(), artistOff, 'the header itself is unchanged');
  step('their artist page: the reputation card, thin data says “New to Abremi”, a link back to the book');

  // Ten real admirations show; their own doesn't count.
  await page.evaluate(({ wil, fans }) => {
    const d = window.__mockdb.load();
    for (const f of fans) d.reactions.push({ user_id: f, artwork_id: 'u_wil1', kind: 'like', role: 'fan', created_at: new Date().toISOString() });
    d.reactions.push({ user_id: wil, artwork_id: 'u_wil1', kind: 'like', role: 'artist', created_at: new Date().toISOString() });
    window.__mockdb.save(d);
  }, { wil: WIL, fans: FANS.slice(0, 9) });
  await open(`#artist/m_${WIL}`);
  await page.waitForSelector('.reputation-card');
  assert.doesNotMatch(await page.locator('.reputation-card').textContent(), /Admirations received/, 'nine (plus their own) stays hidden');
  await page.evaluate((f) => { const d = window.__mockdb.load(); d.reactions.push({ user_id: f, artwork_id: 'u_wil1', kind: 'like', role: 'fan', created_at: new Date().toISOString() }); window.__mockdb.save(d); }, FANS[9]);
  await open(`#artist/m_${WIL}`);
  await page.waitForFunction(() => /Admirations received\s*10/.test(document.querySelector('.reputation-card')?.textContent || ''));
  card = await page.locator('.reputation-card').textContent();
  assert.doesNotMatch(card, /New to Abremi/);
  step('ten real admirations show; their own never counts');

  // QR code.
  await page.click('.reputation-card [data-act=artist-qr]');
  await page.waitForSelector('.qr-sheet .qr-code svg');
  assert.match(await page.locator('.qr-sheet').textContent(), /abremi\.app|localhost/);
  assert.match(await page.locator('.qr-sheet a[download]').getAttribute('download'), /^abremi-m_.+\.svg$/);
  assert.match(await page.locator('.qr-sheet a[download]').getAttribute('href'), /^data:image\/svg\+xml/);
  step('QR code of the page, downloadable');

  // ——— Both switches off: back to how it was ———
  await page.keyboard.press('Escape');
  await setFeatures({ featured_claim: false, artist_reputation: false });
  await bookPage();
  await page.waitForSelector('.master-critique');
  assert.equal(await page.locator('.claim-box').count(), 0);
  assert.equal(await page.locator('.featured-artist').innerHTML(), offHTML, 'book page identical to before');
  await open(`#artist/m_${WIL}`);
  await page.waitForSelector('.artist-page');
  assert.equal(await page.locator('.reputation-card').count(), 0);
  step('switches off: the book page is byte-identical and the card is gone');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('claim your page: all good');
})().catch((e) => { console.error(e); process.exit(1); });
