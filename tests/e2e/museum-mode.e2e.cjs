// End-to-end test of Museum mode part 1 (switch museum_mode, 0054). Switch off: no entry points,
// and #hall / #viewing are "not found". Switch on: the Gallery Hall walks member works one at a
// time (buttons and arrow keys, going round at the ends); the Viewing Room shows one work with
// the artist's own description, and nothing is invented when there is none. The Museo page is
// left alone.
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
  const hallTitle = () => page.locator('.hall-wall .art-title').textContent();

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  const before = await page.evaluate(() => JSON.stringify(window.__mockdb.load().reactions || {}));
  await page.evaluate((pixel) => {
    const d = window.__mockdb.load();
    const iso = (ago) => new Date(Date.now() - ago * 864e5).toISOString();
    d.profiles['mm-ana'] = { id: 'mm-ana', name: 'Ana Vidal', country: 'DO', role: 'artist', created_at: iso(100) };
    d.artists['m_mm-ana'] = { id: 'm_mm-ana', name: 'Ana Vidal', country: 'DO', created_at: iso(100) };
    const work = (id, title, ago, description = '') => ({ id, artist_id: 'm_mm-ana', owner: 'mm-ana', title, category: 'oil', style: 'Abstract', medium: 'Oil on canvas',
      year: 2026, price: 900, availability: 'available', description, image_path: pixel, thumb_path: pixel, width: 3, height: 4, created_at: iso(ago) });
    d.uploads.push(work('u_mm1', 'Night Market', 0.3, 'Painted from memory after a walk through the market at closing time.'), work('u_mm2', 'Salt Road', 0.2), work('u_mm3', 'First Light', 0.1));
    window.__mockdb.save(d);
  }, PIXEL);

  // ——— Switch off ———
  await open('#discover');
  assert.equal(await page.locator('.discover-hall').count(), 0);
  await open('#hall');
  assert.equal(await page.locator('.museum-room').count(), 0, 'no hall while the switch is off');
  await open('#viewing/u_mm1');
  assert.equal(await page.locator('.museum-room').count(), 0);
  await open('#art/u_mm1');
  assert.equal(await page.locator('.viewing-link').count(), 0);
  step('switch off: no Gallery Hall, no Viewing Room, no buttons');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), museum_mode: true }; window.__mockdb.save(d); });

  // ——— Gallery Hall ———
  await open('#discover');
  await page.click('.discover-hall');
  await page.waitForSelector('.hall-wall');
  assert.equal(await hallTitle(), 'First Light', 'newest first');
  const count = await page.locator('.museum-count').textContent();
  const total = Number(count.match(/of (\d+)/)[1]);
  assert.ok(total >= 3);
  assert.match(count, /^1 of /);
  await page.click('[data-act="hall-step"][data-dir="1"]');
  await page.waitForFunction(() => document.querySelector('.hall-wall .art-title')?.textContent === 'Salt Road');
  assert.match(page.url(), /#hall\/u_mm2$/, 'the address follows the work, so it can be shared');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.hall-wall .art-title')?.textContent === 'Night Market');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('.hall-wall .art-title')?.textContent === 'Salt Road');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction((n) => document.querySelector('.museum-count')?.textContent.startsWith(`${n} of`), total);
  step('the Gallery Hall: newest first, buttons and arrow keys, round at the ends, the address follows');

  // ——— Viewing Room ———
  await open('#hall/u_mm1');
  assert.equal(await hallTitle(), 'Night Market', 'a link opens the hall at that work');
  await page.click('text=Enter the Viewing Room');
  await page.waitForSelector('.viewing-wall');
  assert.match(page.url(), /#viewing\/u_mm1$/);
  assert.equal(await page.locator('.viewing-story p').textContent(), 'Painted from memory after a walk through the market at closing time.');
  await open('#viewing/u_mm2');
  assert.equal(await page.locator('.viewing-story').count(), 0, 'no description: nothing is written for the artist');
  await page.click('.viewing .museum-exit');
  await page.waitForSelector('.hall-wall');
  assert.equal(await hallTitle(), 'Salt Road', 'back to the same work in the hall');
  step('the Viewing Room: the artist’s own words only; back returns to the same work');

  await open('#art/u_mm1');
  await page.click('.viewing-link');
  await page.waitForSelector('.viewing-wall');
  await open('#viewing/no-such-work');
  assert.equal(await page.locator('.museum-room').count(), 0);
  step('the artwork page opens the Viewing Room; an unknown work is "not found"');

  assert.equal(await page.evaluate(() => JSON.stringify(window.__mockdb.load().reactions || {})), before, 'looking counts as nothing');
  await open('#museum');
  assert.equal(await page.locator('.museum-room').count(), 0, 'the Museo page is its own page');
  step('looking counts as nothing; the Museo page is untouched');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('museum-mode e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
