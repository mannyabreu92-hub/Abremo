// End-to-end test of Abremi inside the iPhone app (Capacitor; the web view adds "AbremiApp/1" to the
// user agent). Compared with the same iPhone in Safari: no install card, plans are described but
// never priced, sold or managed (Apple's in-app purchase rules), and sharing uses the native share sheet.
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const USER = 'u-nia@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const iphone = devices['iPhone 13'];
  const make = async (native) => {
    const ctx = await browser.newContext({ ...iphone, userAgent: native ? `${iphone.userAgent} AbremiApp/1` : iphone.userAgent, serviceWorkers: 'block' });
    await ctx.addInitScript(mock);
    await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), USER);
    if (native) {
      // What Capacitor injects into the page: the bridge, with the Share plugin registered.
      await ctx.addInitScript(() => {
        delete Navigator.prototype.share;
        window.Capacitor = { isNativePlatform: () => true, Plugins: { Share: { share: (o) => { window.__shared = o; return Promise.resolve({}); } } } };
      });
    }
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    return page;
  };
  const setDb = (page, fn, arg) => page.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const open = async (page, hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };

  const app = await make(true);
  const safari = await make(false);
  for (const p of [app, safari]) {
    await p.goto(BASE + '#home');
    await p.waitForFunction(() => window.__mockdb);
    await setDb(p, 'd.settings = { ...(d.settings || {}), payments_enabled: true }; d.profiles[a] = { id: a, name: "Nia Cole", country: "US", role: "artist", created_at: new Date().toISOString() };', USER);
  }

  // ——— Install card: Safari offers it, the app never does ———
  await open(safari, '#profile');
  await safari.waitForSelector('.install-card');
  await open(app, '#profile');
  await app.waitForSelector('.account-card');
  assert.equal(await app.locator('.install-card').count(), 0);
  assert.ok(await app.evaluate(() => document.documentElement.classList.contains('is-native-app') && document.documentElement.classList.contains('is-standalone')));
  step('the app never offers to install itself');

  // ——— Plans: bought in Safari, never in the app ———
  await open(safari, '#plans');
  await safari.waitForSelector('[data-act=plan-checkout]');
  await open(app, '#plans');
  await app.waitForSelector('.plans-page');
  assert.equal(await app.locator('[data-act=plan-checkout], [data-act=plan-manage]').count(), 0);
  assert.match(await app.locator('.plans-page').textContent(), /Plans can’t be bought or changed in the iPhone app/);
  step('Plans: no checkout in the app (Safari keeps it)');

  for (const p of [app, safari]) await setDb(p, 'd.features = { ...(d.features || {}), paid_tiers: true };');
  await open(safari, '#plans');
  await safari.waitForSelector('.tier-grid');
  assert.match(await safari.locator('.tier-grid').textContent(), /\$/);
  await open(app, '#plans');
  await app.waitForSelector('.tier-grid');
  const tiers = await app.locator('.tiers-page').textContent();
  assert.doesNotMatch(tiers, /\$|\/ month|Prices are in US dollars/, 'no prices in the app');
  assert.equal(await app.locator('[data-act=plan-checkout], [data-act=plan-manage]').count(), 0);
  assert.match(tiers, /Plans can’t be bought or changed in the iPhone app/);
  step('paid tiers: described without prices or checkout in the app');

  // ——— Abremi Originals: asked about in Safari, never from the app (App Review 3.1.1) ———
  for (const p of [app, safari]) await setDb(p, 'd.features = { ...(d.features || {}), studio_originals: true }; d.contactEmail = "studio@example.com";');
  await open(safari, '#art/w10');
  await safari.waitForSelector('.artwork-page .detail-grid');
  await safari.waitForSelector('[data-act=original-inquire]');
  await open(app, '#art/w10');
  await app.waitForSelector('.artwork-page .detail-grid');
  await app.waitForTimeout(300);
  assert.equal(await app.locator('[data-act=original-inquire]').count(), 0, 'no way to buy a digital Original in the app');
  step('Originals: no Inquire in the app (Safari keeps it)');

  // ——— Share uses the iPhone share sheet ———
  await setDb(app, 'd.artists["m_u-zed@example.com"] = { id: "m_u-zed@example.com", name: "Zed Amari", country: "KE", created_at: new Date().toISOString() };');
  await open(app, '#artist/m_u-zed@example.com');
  await app.waitForSelector('[data-act=share-artist]');
  await app.click('[data-act=share-artist]');
  await app.waitForFunction(() => window.__shared);
  const shared = await app.evaluate(() => window.__shared);
  assert.match(shared.url, /\/artist\//);
  assert.match(shared.title, /on Abremi/);
  step('sharing opens the native share sheet');

  // ——— No beta or test wording anywhere a reviewer can reach in the app (App Review 2.2) ———
  const BETA = /\bbeta\b|b[eê]ta|test mode|practice only|test bid/i;
  for (const tiers of [false, true]) {
    await setDb(app, 'd.features = { ...(d.features || {}), paid_tiers: a };', tiers);
    await open(app, '#plans');
    await app.waitForTimeout(300);
    assert.doesNotMatch(await app.locator('#view').textContent(), BETA, `Plans page (paid_tiers ${tiers})`);
  }
  for (const hash of ['#terms', '#privacy', '#home', '#discover', '#community', '#me']) {
    await open(app, hash);
    await app.waitForTimeout(200);
    assert.doesNotMatch(await app.locator('body').textContent(), BETA, hash);
  }
  await open(safari, '#terms');
  assert.match(await safari.locator('#view').textContent(), /test mode/, 'the website still describes auctions in test mode');
  step('no beta or test-mode wording in the app (the website keeps its auction notes)');

  // ——— Spanish ———
  await app.evaluate(() => localStorage.setItem('abremi:lang', 'es'));
  await open(app, '#plans');
  await app.waitForSelector('.tier-grid');
  assert.match(await app.locator('.tiers-page').textContent(), /no se pueden comprar ni cambiar en la app para iPhone/);
  step('translated (Spanish)');

  assert.deepEqual(errors, []);
  console.log('All iPhone app e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
