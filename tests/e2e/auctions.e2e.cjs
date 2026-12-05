// End-to-end test of test-mode auctions against the stand-in backend: an artist starts one from
// their work, guests watch, members bid (minimum raises, outbid notices, new-account limit),
// a late bid extends the end, the winner confirms, and nothing is ever charged or sold.
// Needs a running server (npm start) and Playwright:  node tests/e2e/auctions.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const toastSays = (page, re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast').textContent), re.source);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(mock);
  const open = async (user, viewport) => {
    const p = await ctx.newPage();
    if (viewport) await p.setViewportSize(viewport);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    if (user) await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const old = new Date(Date.now() - 30 * 864e5).toISOString();

  // ——— Ana, an artist with a work ———
  const ana = await open('u-ana@example.com');
  await ana.goto(BASE + '#profile');
  await ana.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await ana.click('[data-act=set-role][data-v=artist]');
  await ana.waitForSelector('#upload');
  await ana.setInputFiles('#upload input[type=file]', PHOTO);
  await ana.fill('#upload [name=title]', 'Harbour');
  await ana.fill('#upload [name=price]', '900');
  await ana.click('#upload-submit');
  await ana.waitForSelector('#studio .work-row');
  const db = () => ana.evaluate(() => window.__mockdb.load());
  const work = (await db()).uploads[0].id;
  await ana.evaluate((at) => {
    const d = window.__mockdb.load();
    d.profiles['u-ana@example.com'].name = 'Ana Ruiz';
    for (const [id, name] of [['u-ben@example.com', 'Ben Okafor'], ['u-cy@example.com', 'Cy Park']]) d.profiles[id] = { id, name, country: 'US', role: 'collector', created_at: at };
    d.profiles['u-dan@example.com'] = { id: 'u-dan@example.com', name: 'Dan New', country: 'US', role: 'fan', created_at: new Date().toISOString() };
    window.__mockdb.save(d);
  }, old);

  // ——— Ana starts a test auction from her work ———
  await ana.goto(BASE + `#art/${work}`);
  await ana.waitForSelector('.artwork-page [data-act=auction-new]');
  await ana.click('.artwork-page [data-act=auction-new]');
  await ana.waitForSelector('#auction-form');
  assert.match(await ana.locator('#auction-form').textContent(), /Test mode: bids are practice only/);
  assert.equal(await ana.locator('#auction-work').inputValue(), work);
  await ana.fill('#auction-start', '100');
  await ana.fill('#auction-reserve', '50');
  await ana.click('[data-act=auction-create]');
  assert.match(await ana.locator('#auction-error').textContent(), /at least the starting price/);
  await ana.fill('#auction-reserve', '300');
  await ana.selectOption('#auction-days', '1');
  await ana.click('[data-act=auction-create]');
  await toastSays(ana, /Test auction started/);
  await ana.waitForSelector('.auction-page');
  const auc = (await db()).auctions[0].id;
  assert.match(await ana.locator('.auction-page').textContent(), /Your reserve: \$300.*only you can see it/s);
  assert.ok(await ana.locator('[data-act=auction-cancel]').isVisible(), 'cancel before the first bid');
  step('an artist starts a test auction from their work, with a hidden reserve');

  // ——— Guests watch; the reserve amount stays hidden ———
  const guest = await open(null);
  await guest.goto(BASE + '#auctions');
  await guest.waitForSelector('.auction-card');
  assert.match(await guest.locator('.auctions').textContent(), /Test mode.*Harbour.*Starting price.*\$100.*0 bids/s);
  await guest.click('.auction-card');
  await guest.waitForSelector('.auction-page');
  const guestText = await guest.locator('.auction-page').textContent();
  assert.match(guestText, /Reserve not met yet/);
  assert.match(guestText, /Sign in to bid/);
  assert.doesNotMatch(guestText, /\$300/, 'guests never see the reserve amount');
  step('guests see live auctions and the countdown, never the reserve amount');

  // ——— Bidding ———
  const ben = await open('u-ben@example.com');
  await ben.goto(BASE + `#auction/${auc}`);
  await ben.waitForSelector('#bid-amount');
  await ben.fill('#bid-amount', '50');
  await ben.click('[data-act=bid-place]');
  assert.match(await ben.locator('#bid-error').textContent(), /Bid at least \$100/);
  await ben.fill('#bid-amount', '100');
  await ben.click('[data-act=bid-place]');
  await toastSays(ben, /Bid placed/);
  await ben.waitForFunction(() => /You’re the highest bidder/.test(document.querySelector('.auction-page')?.textContent || ''));
  const cy = await open('u-cy@example.com');
  await cy.goto(BASE + `#auction/${auc}`);
  await cy.waitForSelector('#bid-amount');
  assert.match(await cy.locator('.auction-page').textContent(), /Minimum bid: \$105/);
  await cy.fill('#bid-amount', '150');
  await cy.click('[data-act=bid-place]');
  await toastSays(cy, /Bid placed/);
  await ben.reload();
  await ben.waitForFunction(() => /You’ve been outbid/.test(document.querySelector('.auction-page')?.textContent || ''));
  const history = await ben.locator('.bid-list').textContent();
  assert.match(history, /\$150.*Bidder 2.*\$100.*You/s, 'bidders are numbered, never named');
  assert.doesNotMatch(await ben.locator('.auction-page').textContent(), /Cy Park/);
  let d = await db();
  assert.ok(d.notifications.some((n) => n.user_id === 'u-ben@example.com' && /outbid/.test(n.title)));
  const dan = await open('u-dan@example.com');
  await dan.goto(BASE + `#auction/${auc}`);
  await dan.waitForSelector('#bid-amount');
  await dan.fill('#bid-amount', '200');
  await dan.click('[data-act=bid-place]');
  await dan.waitForFunction(() => /after 3 days/.test(document.querySelector('#bid-error')?.textContent || ''));
  await ana.reload();
  await ana.waitForSelector('.auction-page');
  assert.equal(await ana.locator('[data-act=auction-cancel]').count(), 0);
  assert.match(await ana.locator('.auction-page').textContent(), /runs to its end/);
  step('members bid with minimum raises and outbid notices; new accounts wait 3 days; no cancelling after a bid');

  // ——— A late bid extends the end; the winner confirms; nothing is sold ———
  await ana.evaluate((id) => { const x = window.__mockdb.load(); x.auctions.find((a) => a.id === id).ends_at = new Date(Date.now() + 60e3).toISOString(); window.__mockdb.save(x); }, auc);
  await ben.reload();
  await ben.waitForSelector('#bid-amount');
  await ben.fill('#bid-amount', '320');
  await ben.click('[data-act=bid-place]');
  await toastSays(ben, /Bid placed/);
  d = await db();
  assert.ok(Date.parse(d.auctions[0].ends_at) > Date.now() + 4 * 60e3, 'a bid in the last 5 minutes adds 5 minutes');
  await ana.evaluate((id) => { const x = window.__mockdb.load(); x.auctions.find((a) => a.id === id).ends_at = new Date(Date.now() - 1000).toISOString(); window.__mockdb.save(x); }, auc);
  await ben.reload();
  await ben.waitForSelector('[data-act=auction-confirm]');
  assert.match(await ben.locator('.auction-page').textContent(), /You won at \$320/);
  await ben.click('[data-act=auction-confirm]');
  await toastSays(ben, /No payment was taken/);
  await ben.waitForFunction(() => /You confirmed\. No payment was taken/.test(document.querySelector('.auction-page')?.textContent || ''));
  await ana.reload();
  await ana.waitForFunction(() => /The winner confirmed at \$320\. No payment was taken/.test(document.querySelector('.auction-page')?.textContent || ''));
  d = await db();
  assert.notEqual(d.uploads[0].availability, 'sold', 'a test auction never marks a work sold');
  assert.equal((d.orders || []).length, 0, 'no orders, no charges');
  await guest.goto(BASE + '#auctions');
  await guest.click('[data-act=auction-tab][data-v=ended]');
  await guest.waitForFunction(() => /Harbour/.test(document.querySelector('.auction-grid')?.textContent || ''));
  step('a late bid adds 5 minutes; the winner confirms; nothing is charged or sold');

  // ——— Menu and phones ———
  const phone = await open('u-cy@example.com', { width: 360, height: 780 });
  for (const hash of ['#auctions', `#auction/${auc}`]) {
    await phone.goto(BASE + hash);
    await phone.waitForSelector('.test-banner');
    await phone.waitForTimeout(300);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 360, `${hash} fits a 360px phone`);
  }
  assert.equal(await phone.locator('#menu a[href="#auctions"]').count(), 1);
  step('Auctions is in the menu and fits a phone');

  assert.deepEqual(errors, []);
  console.log('All auction e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
