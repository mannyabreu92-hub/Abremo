// End-to-end test of the artwork page upgrade (switch artwork_details, 0055). Switch off: the
// artwork page is unchanged. Switch on: a path at the top (All artworks › Category › Artist),
// Previous / Next through the artist's works (buttons and arrow keys, on the page and in the
// panel), and "More by this artist" at the bottom.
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

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate((pixel) => {
    const d = window.__mockdb.load();
    const iso = (ago) => new Date(Date.now() - ago * 864e5).toISOString();
    d.profiles['ad-ana'] = { id: 'ad-ana', name: 'Ana Vidal', country: 'DO', role: 'artist', created_at: iso(100) };
    d.artists['m_ad-ana'] = { id: 'm_ad-ana', name: 'Ana Vidal', country: 'DO', created_at: iso(100) };
    const work = (id, title, category, ago) => ({ id, artist_id: 'm_ad-ana', owner: 'ad-ana', title, category, style: 'Abstract', medium: 'Oil on canvas',
      year: 2026, price: 900, availability: 'available', image_path: pixel, thumb_path: pixel, width: 3, height: 4, created_at: iso(ago) });
    d.uploads.push(work('u_ad1', 'Dawn Study', 'oil', 3), work('u_ad2', 'Noon Study', 'oil', 2), work('u_ad3', 'Dusk Study', 'sculpture', 1));
    window.__mockdb.save(d);
  }, PIXEL);

  await open('#art/u_ad2');
  assert.equal(await page.locator('.art-crumbs').count(), 0);
  assert.equal(await page.locator('.more-by').count(), 0);
  step('switch off: the artwork page as before');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), artwork_details: true }; window.__mockdb.save(d); });
  await open('#art/u_ad2');
  await page.waitForSelector('.art-crumbs');
  assert.deepEqual((await page.locator('.art-crumbs button').allTextContents()).map((s) => s.trim()), ['All artworks', 'Oil Painting', 'Ana Vidal']);
  assert.equal((await page.locator('.art-step-count').textContent()).trim(), '2 of 3', 'newest first: Dusk, Noon, Dawn');
  assert.deepEqual(await page.locator('.more-by .art-title').allTextContents(), ['Dawn Study', 'Dusk Study']);
  assert.match(await page.locator('.more-by h2').textContent(), /More by Ana Vidal/);
  step('the path, "2 of 3", and More by this artist (never the same work)');

  await page.click('[data-act="art-step"][aria-label="Next work by this artist"]');
  await page.waitForFunction(() => location.hash === '#art/u_ad1');
  await page.waitForFunction(() => document.querySelector('.artwork-page #modal-title')?.textContent === 'Dawn Study');
  await page.waitForFunction(() => document.querySelector('.art-step-count')?.textContent.trim() === '3 of 3');
  assert.equal(await page.locator('[aria-label="Next work by this artist"]').isDisabled(), true, 'the last one: no Next');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => location.hash === '#art/u_ad2');
  await page.waitForFunction(() => document.querySelector('.art-step-count')?.textContent.trim() === '2 of 3');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => location.hash === '#art/u_ad3');
  await page.waitForFunction(() => document.querySelector('.artwork-page #modal-title')?.textContent === 'Dusk Study');
  assert.equal(await page.locator('[aria-label="Previous work by this artist"]').isDisabled(), true, 'the first one: no Previous');
  step('Previous / Next with buttons and arrow keys; they stop at the ends');

  // In the panel (opened from a card), the arrows move the panel.
  await page.click('.more-by .art-frame >> nth=0');
  await page.waitForSelector('#sheet.open .art-crumbs');
  const sheetTitle = () => page.locator('#sheet #modal-title').textContent();
  const first = await sheetTitle();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction((t) => document.querySelector('#sheet #modal-title')?.textContent !== t, first);
  assert.equal(await page.evaluate(() => location.hash), '#art/u_ad3', 'the page underneath stays put');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#sheet', { state: 'hidden' });
  step('in the panel, the arrows move through the artist’s works');

  await page.click('.artwork-page .art-crumbs [data-act="crumb-cat"]');
  await page.waitForFunction(() => location.hash === '#explore');
  await page.waitForSelector('.explore .art-title');
  const cats = await page.locator('.explore .art-card').evaluateAll((els) => [...new Set(els.map((e) => e.dataset.category))]);
  assert.deepEqual(cats, ['sculpture'], 'Explore filtered to Sculpture');
  await open('#art/u_ad3');
  await page.click('[data-act="crumb-all"]');
  await page.waitForFunction(() => location.hash === '#explore');
  await page.waitForFunction(() => [...document.querySelectorAll('.explore .art-title')].some((e) => e.textContent === 'Noon Study') || document.querySelectorAll('.explore .art-title').length >= 24);
  step('the path opens Explore: all artworks, or just that category');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('artwork-details e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
