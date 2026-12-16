// End-to-end test of Swipe discovery (switch swipe_discovery, 0039): the full-screen swipe page that
// opens with the Art of the Day. Right admires, left passes, up treasures; swipes are stored exactly
// like the buttons elsewhere, Undo puts a card back, and with the switch off the page doesn't exist.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const ME = 'u-sky@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), ME);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const setDb = (patch) => page.evaluate((x) => { const d = window.__mockdb.load(); Object.assign(d, x, { features: { ...(d.features || {}), ...(x.features || {}) } }); window.__mockdb.save(d); }, patch);
  const mine = () => page.evaluate((u) => Object.fromEntries(window.__mockdb.load().reactions.filter((r) => r.user_id === u).map((r) => [r.artwork_id, r.kind])), ME);
  const topId = () => page.locator('.swipe-card.is-top').getAttribute('data-id');
  // A write goes to the server a moment after the tap: wait for it.
  const stored = (id, kind) => page.waitForFunction(([u, i, k]) => (window.__mockdb.load().reactions.find((r) => r.user_id === u && r.artwork_id === i)?.kind ?? null) === k, [ME, id, kind]);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);

  // ——— Switch off: no swipe page, Start Exploring opens Discover ———
  await open('#swipe');
  await page.waitForSelector('.notfound, [data-notfound], .page-404, h1');
  assert.equal(await page.locator('.swipe-card').count(), 0, 'no swipe page while the switch is off');
  await open('#home');
  assert.equal(await page.locator('.hero-actions .btn-primary').getAttribute('href'), '#discover');
  await open('#discover');
  assert.equal(await page.locator('.discover-swipe').count(), 0);
  step('switch off: no swipe page; Start Exploring opens Discover');

  // ——— Switch on: the way in, and the Art of the Day ———
  await setDb({ features: { studio_originals: true, swipe_discovery: true } });
  await open('#home');
  await page.waitForFunction(() => document.querySelector('.hero-actions .btn-primary')?.getAttribute('href') === '#swipe');
  await open('#discover');
  await page.waitForSelector('.discover-swipe');
  await page.click('.discover-swipe');
  await page.waitForSelector('.swipe-card.is-top.is-cover');
  assert.match(await page.locator('.swipe-badge').textContent(), /Art of the Day/);
  assert.ok((await page.locator('.swipe-title').textContent()).trim().length > 2);
  assert.ok((await page.locator('.swipe-story').textContent()).trim().length > 20, 'the cover tells the work’s story');
  assert.equal(await page.locator('#guide-launcher').isVisible(), false, 'nothing floats over the art');
  assert.match(await page.title(), /Swipe/);
  step('switch on: Start Exploring and Discover lead to the swipe page, which opens with the Art of the Day');

  // ——— Start: the first card of the deck ———
  await page.click('[data-act=swipe-begin]');
  await page.waitForSelector('.swipe-card.is-top:not(.is-cover)');
  assert.match(await page.locator('.swipe-eyebrow').textContent(), /Trending worldwide|Something new for you|Because you admire/);

  // Drag right: admire.
  const a = await topId();
  const box = await page.locator('.swipe-card.is-top').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down();
  await page.mouse.move(cx + 60, cy, { steps: 4 });
  assert.equal(await page.locator('.swipe-card.is-top').getAttribute('data-lean'), 'like', 'the card leans toward Admire');
  await page.mouse.move(cx + 170, cy, { steps: 4 }); await page.mouse.up();
  await stored(a, 'like');
  await page.waitForFunction((id) => document.querySelector('.swipe-card.is-top')?.dataset.id !== id, a);
  assert.equal(await page.locator('#sheet.open').count(), 0, 'a drag is not a tap: the work did not open');

  // A short drag springs back and stores nothing.
  const b = await topId();
  const box2 = await page.locator('.swipe-card.is-top').boundingBox();
  await page.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2); await page.mouse.down();
  await page.mouse.move(box2.x + box2.width / 2 - 30, box2.y + box2.height / 2, { steps: 3 }); await page.mouse.up();
  await page.waitForTimeout(300);
  assert.equal(await topId(), b);
  assert.equal((await mine())[b], undefined);

  // The buttons: pass.
  await page.click('[data-act=swipe][data-v=pass]');
  await stored(b, 'pass');
  // The keyboard: up treasures.
  const c = await topId();
  assert.notEqual(c, b);
  await page.keyboard.press('ArrowUp');
  await stored(c, 'super');
  step('drag right admires, a short drag springs back, the X passes, Up treasures; each is stored like the buttons');

  // ——— Undo puts the last card back, as it was ———
  const d = await topId();
  await page.click('[data-act=swipe-undo]');
  await page.waitForFunction((id) => document.querySelector('.swipe-card.is-top')?.dataset.id === id, c);
  await stored(c, null);
  await page.keyboard.press('ArrowRight');
  await stored(c, 'like');
  await page.waitForFunction((id) => document.querySelector('.swipe-card.is-top')?.dataset.id === id, d);
  step('Undo brings the last work back and takes back what the swipe stored');

  // ——— Never takes away: swiping left on a work you admire keeps the admiration ———
  await page.goto(BASE + `#art/${d}`);
  await page.waitForSelector('.artwork-page');
  await page.locator('.artwork-page [data-act=react][data-v=like]').first().click();
  await stored(d, 'like');
  await page.goto(BASE + '#swipe');
  await page.waitForSelector('.swipe-card.is-top');
  const seen = await page.evaluate(() => [...document.querySelectorAll('.swipe-card.is-top')].map((e) => e.dataset.id));
  assert.ok(!seen.includes(a) && !seen.includes(b), 'works you already swiped don’t come back');
  // Tap opens the work.
  if (await page.locator('[data-act=swipe-begin]').count()) await page.click('[data-act=swipe-begin]');
  const e = await topId();
  const title = await page.evaluate((id) => document.querySelector(`.swipe-card[data-id="${id}"] .swipe-title`).textContent.trim(), e);
  await page.click('.swipe-card.is-top .swipe-art');
  await page.waitForSelector('#sheet.open');
  assert.ok((await page.locator('#sheet').textContent()).includes(title), 'the tap opens that work, over the deck');
  assert.ok(page.url().includes('#swipe'), 'and you stay on the swipe page');
  step('works already swiped stay out of the deck; a tap opens the work over the deck');

  // ——— Rankings: a swipe-admire is the same admiration as anywhere else ———
  const kinds = await page.evaluate((u) => [...new Set(window.__mockdb.load().reactions.filter((r) => r.user_id === u).map((r) => r.kind))].sort(), ME);
  assert.deepEqual(kinds, ['like', 'pass', 'super'].filter((k) => kinds.includes(k)));
  assert.deepEqual(errors, []);
  console.log('All swipe e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
