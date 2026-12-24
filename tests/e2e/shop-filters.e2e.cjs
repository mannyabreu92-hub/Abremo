// End-to-end test of the Shop filter panel (switch shop_filters, 0053). Switch off: the Shop is
// unchanged. Switch on: a Filters button opens a panel (Sort, Category, Style, Price); "Show N
// artworks" always shows the real count; chosen filters appear as chips you can remove.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const titles = async () => (await page.locator('.shop .art-title').allTextContents()).sort();
  const applyText = () => page.locator('[data-act="shop-filters-apply"]').textContent();

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate((pixel) => {
    const d = window.__mockdb.load();
    const iso = (ago) => new Date(Date.now() - ago * 864e5).toISOString();
    d.profiles['sf-ana'] = { id: 'sf-ana', name: 'Ana Vidal', country: 'DO', role: 'artist', created_at: iso(100) };
    d.artists['m_sf-ana'] = { id: 'm_sf-ana', name: 'Ana Vidal', country: 'DO', created_at: iso(100) };
    const work = (id, title, category, style, price, ago) => ({ id, artist_id: 'm_sf-ana', owner: 'sf-ana', title, category, style, medium: 'Oil on canvas',
      year: 2026, price, availability: 'available', image_path: pixel, thumb_path: pixel, width: 1, height: 1, created_at: iso(ago) });
    d.uploads.push(work('u_sf1', 'Red Field', 'oil', 'Abstract', 300, 5), work('u_sf2', 'Harbor Light', 'oil', 'Realism', 1500, 4),
      work('u_sf3', 'Bronze Wave', 'sculpture', 'Abstract', 6000, 3), work('u_sf4', 'Pop Saint', 'illustration', 'Pop Art', 450, 2),
      work('u_sf5', 'Blue Grid', 'oil', 'Abstract', 2500, 1));
    window.__mockdb.save(d);
  }, PIXEL);

  // ——— Switch off ———
  await open('#shop');
  await page.waitForSelector('.shop .art-title');
  assert.equal(await page.locator('.shop-filter-btn').count(), 0);
  assert.equal(await page.locator('#shop-sort').count(), 1, 'the sort menu as before');
  const all = await titles();
  assert.ok(all.includes('Red Field') && all.length >= 5);
  step('switch off: the Shop as before');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), shop_filters: true }; window.__mockdb.save(d); });
  await open('#shop');
  await page.waitForSelector('.shop-filter-btn');
  assert.equal(await page.locator('#shop-sort').count(), 0);
  const total = (await titles()).length;

  // ——— The panel ———
  await page.click('.shop-filter-btn');
  await page.waitForSelector('#shop-filters');
  assert.deepEqual(await page.locator('#shop-filters legend').allTextContents(), ['Sort', 'Category', 'Style', 'Price']);
  assert.equal((await applyText()).trim(), `Show ${total} artworks`);
  await page.check('#shop-filters input[name="categories"][value="oil"]');
  await page.check('#shop-filters input[name="styles"][value="Abstract"]');
  await page.check('#shop-filters input[name="prices"][value="u500"]');
  assert.equal((await applyText()).trim(), 'Show 1 artwork', 'the real count, live');
  await page.check('#shop-filters input[name="prices"][value="2k-5k"]');
  assert.equal((await applyText()).trim(), 'Show 2 artworks');
  await page.check('#shop-filters input[name="sort"][value="priceHigh"]');
  step('the panel: Sort, Category, Style, Price; "Show N artworks" counts as you tick');

  await page.click('[data-act="shop-filters-apply"]');
  await page.waitForSelector('#sheet', { state: 'hidden' });
  assert.deepEqual(await page.locator('.shop .art-title').allTextContents(), ['Blue Grid', 'Red Field'], 'filtered and sorted by price, high to low');
  assert.equal((await page.locator('.shop-filter-badge').textContent()).trim(), '4');
  assert.equal(await page.locator('.shop-chips .chip').count(), 4);
  step('Show applies the filters and the sort; the button shows 4 filters on; chips list them');

  await page.click('.shop-chips .chip[data-g="prices"][data-v="u500"]');
  await page.waitForFunction(() => document.querySelectorAll('.shop .art-title').length === 1);
  assert.deepEqual(await page.locator('.shop .art-title').allTextContents(), ['Blue Grid']);
  step('removing a chip updates the grid');

  // A choice that matches nothing can't be applied.
  await page.click('.shop-filter-btn');
  await page.waitForSelector('#shop-filters');
  await page.click('[data-act="shop-filters-clear"]');
  await page.waitForFunction((n) => document.querySelector('[data-act="shop-filters-apply"]')?.textContent.trim() === `Show ${n} artworks`, total);
  await page.check('#shop-filters input[name="categories"][value="sculpture"]');
  await page.check('#shop-filters input[name="prices"][value="u500"]');
  assert.equal((await applyText()).trim(), 'No artworks match');
  assert.equal(await page.locator('[data-act="shop-filters-apply"]').isDisabled(), true);
  await page.click('.modal-close');
  await page.waitForSelector('#sheet', { state: 'hidden' });
  assert.deepEqual(await page.locator('.shop .art-title').allTextContents(), ['Blue Grid'], 'closing without Show changes nothing');
  step('Clear resets the panel; no matches can’t be applied; closing keeps the grid as it was');

  await page.click('[data-act="shop-chips-clear"]');
  await page.waitForFunction((n) => document.querySelectorAll('.shop .art-title').length === n, total);
  assert.equal(await page.locator('.shop-filter-badge').count(), 0);
  step('Clear all shows every work again');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('shop-filters e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
