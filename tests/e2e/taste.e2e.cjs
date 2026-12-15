// End-to-end test of the discovery loop and Taste Map (switches discovery_loop / taste_map, 0030).
// Needs a running server (npm start) and Playwright:  node tests/e2e/taste.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const setFeatures = async (features) => {
    await page.evaluate((f) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...f }; window.__mockdb.save(d); }, features);
    await page.reload();
  };
  const guestCount = () => page.evaluate(() => JSON.parse(localStorage.getItem('abremi:taste-guest') || '[]').length);
  const pickFirst = async () => {
    const before = await page.locator('.taste-pick').first().getAttribute('data-v');
    await page.click('.taste-pick >> nth=0');
    await page.waitForFunction((b) => document.querySelector('.taste-pick')?.dataset.v !== b, before);
    return before;
  };

  // Switches off (the default): nothing new anywhere.
  await page.goto(BASE + '#home');
  await page.waitForSelector('.quick-links');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.quick-link[href="#taste"]').count(), 0);
  await page.goto(BASE + '#taste');
  await page.waitForSelector('main');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.taste-pair').count(), 0);
  assert.match(await page.locator('main').textContent(), /not found/i);
  step('switches off: no link, and #taste is “Page not found”');

  // Discovery loop on: guests can choose without an account.
  await setFeatures({ discovery_loop: true });
  await page.goto(BASE + '#home');
  await page.waitForSelector('.quick-link[href="#taste"]');
  await page.click('.quick-link[href="#taste"]');
  await page.waitForSelector('.taste-pair');
  assert.equal(await page.locator('.taste-pick').count(), 2);
  const ids = await page.$$eval('.taste-pick', (els) => els.map((e) => e.dataset.v));
  assert.notEqual(ids[0], ids[1]);
  assert.match(await page.locator('.taste').textContent(), /never change rankings/);
  assert.match(await page.locator('.taste-guest').textContent(), /Sign in to keep your picks/);
  assert.equal(await page.locator('#taste-map').count(), 0, 'no Taste Map while its switch is off');
  const reactionsBefore = (await db()).reactions.length;
  const votesBefore = ((await db()).votes || []).length;
  for (let i = 0; i < 3; i++) await pickFirst();
  assert.equal(await guestCount(), 3);
  await page.click('[data-act=taste-skip]');
  assert.equal(await guestCount(), 3, 'skipping saves nothing');
  step('discovery loop: a guest picks between two works; skip saves nothing');

  // Taste Map on: an honest "still learning" state before 10 picks.
  await setFeatures({ taste_map: true });
  await page.goto(BASE + '#taste');
  await page.waitForSelector('#taste-map');
  assert.match(await page.locator('#taste-map').textContent(), /Still learning.*3 of 10 picks/s);
  for (let i = 0; i < 7; i++) await pickFirst();
  await page.waitForSelector('.taste-map');
  const mapText = await page.locator('.taste-map').textContent();
  assert.match(mapText, /10 picks/);
  assert.match(mapText, /Chosen \d+ of \d+ times it was offered/);
  assert.match(mapText, /Colour, subject and mood aren’t tagged yet/);
  assert.doesNotMatch(mapText, /Colou?r:|Subject:|Mood:/);
  step('Taste Map: appears at 10 picks, every line with its evidence, no invented dimensions');

  // Signing in moves the guest picks to the account.
  await page.goto(BASE + '#profile');
  await page.click('[data-act=sign-in]');
  await page.fill('#auth-email', 'tara@example.com');
  await page.click('[data-act=send-link]');
  await page.fill('#auth-code', '123456');
  await page.click('[data-act=verify-code]');
  await page.waitForFunction(() => document.querySelector('#nav-profile .avatar'));
  await page.goto(BASE + '#taste');
  await page.waitForFunction(() => window.__mockdb.load().tasteChoices?.length === 10);
  assert.equal(await guestCount(), 0, 'guest picks leave the device once saved');
  await page.waitForSelector('.taste-map');
  step('signing in keeps the guest’s 10 picks');

  // Remove one pick: back under the minimum.
  await page.click('.taste-history summary');
  await page.click('[data-act=taste-remove] >> nth=0');
  await page.waitForFunction(() => window.__mockdb.load().tasteChoices.length === 9);
  await page.waitForSelector('.taste-learning');
  assert.match(await page.locator('#taste-map').textContent(), /9 of 10/);
  step('one pick can be removed');

  // Sharing: off by default, on makes a link, off kills it.
  await pickFirst();
  assert.equal(await page.locator('[data-act=taste-share]').isChecked(), false);
  await page.click('[data-act=taste-share]');
  await page.waitForSelector('#taste-share-url');
  const link = await page.locator('#taste-share-url').inputValue();
  assert.match(link, /#tastemap\/[0-9a-f-]{36}$/);
  const viewer = await ctx.newPage();
  await viewer.goto(link);
  await viewer.waitForSelector('.taste-map');
  assert.match(await viewer.locator('.taste').textContent(), /Shared by Member/);
  await page.click('[data-act=taste-share]');
  await page.waitForFunction(() => !document.querySelector('#taste-share-url'));
  await viewer.reload();
  await viewer.waitForSelector('.taste .empty-state, .taste .empty');
  assert.match(await viewer.locator('.taste').textContent(), /isn’t shared/);
  await viewer.close();
  step('sharing is opt-in, and turning it off kills the link');

  // Reset clears everything; rankings were never touched.
  await page.click('.taste-history summary').catch(() => {});
  await page.click('[data-act=taste-reset]');
  await page.waitForFunction(() => (window.__mockdb.load().tasteChoices || []).length === 0);
  const after = await db();
  assert.equal(after.reactions.length, reactionsBefore, 'picks are not admirations');
  assert.equal((after.votes || []).length, votesBefore, 'picks are not battle votes');
  step('reset clears all picks; no admiration, battle vote or ranking was recorded');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('taste e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
