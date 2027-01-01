// End-to-end test of the "Your Abremi" welcome (switch onboarding_flow, 0061): a brand-new guest sees
// it once, picks works (real admirations), treasures one, follows an artist and lands on Discover.
// Skipping works from any step, it never comes back, and signed-in members never see it.
// Needs a running server (npm start) and Playwright:  node tests/e2e/onboarding.e2e.cjs [baseUrl]
const { chromium, devices } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const visitor = async ({ features = { onboarding_flow: true }, uid = '', phone = false } = {}) => {
    const ctx = await browser.newContext(phone ? { ...devices['iPhone 13'], reducedMotion: 'reduce' } : { viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(mock);
    if (uid) await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), uid);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE + '#home');
    await page.waitForFunction(() => window.__mockdb);
    await page.evaluate((f) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...f }; window.__mockdb.save(d); }, features);
    await page.reload();
    await page.waitForSelector('#view > *');
    return page;
  };
  const sheetOpen = (page) => page.locator('#sheet.open .onboard').count();

  // Switch off: no welcome.
  let page = await visitor({ features: {} });
  await page.waitForTimeout(600);
  assert.equal(await sheetOpen(page), 0);
  step('switch off: no welcome');

  // A brand-new guest on a phone: the whole flow.
  page = await visitor({ phone: true });
  await page.waitForSelector('#sheet .onboard[data-step="0"]');
  assert.match(await page.locator('.onboard').textContent(), /The next great artist could be you/);
  await page.click('[data-act=onboard-step][data-v="1"]');
  await page.click('[data-act=onboard-path][data-v="collect"]');
  assert.equal(await page.locator('[data-act=onboard-path][data-v="collect"]').getAttribute('aria-pressed'), 'true');
  await page.click('[data-act=onboard-step][data-v="2"]');
  await page.waitForSelector('.onboard-work');
  assert.ok(await page.locator('.onboard-work').count() >= 3, 'works to pick from');
  const ids = await page.locator('.onboard-work').evaluateAll((els) => els.slice(0, 3).map((e) => e.dataset.id));
  for (const id of ids) await page.click(`.onboard-work[data-id="${id}"]`);
  assert.equal(await page.locator('.onboard-work.is-on').count(), 3);
  const state = () => page.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)); if (v && v.interactions && v.follows) return v; } catch { /* not state */ } } return null; });
  let s = await state();
  assert.deepEqual(ids.map((id) => s.interactions[id]), ['like', 'like', 'like'], 'picks are ordinary admirations');
  await page.click('[data-act=onboard-step][data-v="3"]');
  await page.click(`[data-act=onboard-treasure][data-id="${ids[1]}"]`);
  await page.click('[data-act=onboard-follow]');
  s = await state();
  assert.equal(s.interactions[ids[1]], 'super', 'treasured');
  assert.equal(Object.keys(s.follows).length, 1, 'followed one artist');
  await page.click('[data-act=onboard-step][data-v="4"]');
  assert.match(await page.locator('.onboard').textContent(), /Your collection has begun/);
  assert.doesNotMatch(await page.locator('.onboard').textContent(), /\$|price|plan|beta|test mode/i);
  await page.click('[data-act=onboard-done][data-v="discover"]');
  await page.waitForFunction(() => location.hash === '#discover');
  assert.equal(await sheetOpen(page), 0);
  await page.goto(BASE + '#home'); await page.reload(); await page.waitForTimeout(600);
  assert.equal(await sheetOpen(page), 0, 'shown once');
  step('new guest: make or collect, 3 admirations, a treasure, a follow, then Discover; never again');

  // Skipping from the first screen: nothing recorded, and it doesn't come back.
  page = await visitor();
  await page.waitForSelector('#sheet .onboard');
  await page.click('.onboard [data-act=onboard-done]');
  assert.equal(await sheetOpen(page), 0);
  await page.reload(); await page.waitForTimeout(600);
  assert.equal(await sheetOpen(page), 0);
  step('Skip closes it for good');

  // Signed-in members never see it.
  page = await visitor({ uid: 'u-old@example.com' });
  await page.waitForTimeout(800);
  assert.equal(await sheetOpen(page), 0);
  step('signed-in members never see it');

  assert.deepEqual(errors, []);
  console.log('All Your Abremi welcome e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
