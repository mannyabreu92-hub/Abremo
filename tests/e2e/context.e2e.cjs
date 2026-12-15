// End-to-end test of contextual rankings (switch context_rankings, 0031).
// Needs a running server (npm start) and Playwright:  node tests/e2e/context.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const db = () => page.evaluate(() => window.__mockdb.load());
  const setFeatures = async (features) => {
    await page.evaluate((f) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...f }; window.__mockdb.save(d); }, features);
    await page.reload();
  };
  const ctxText = () => page.locator('.ctx').textContent();

  // Switches off (the default): no link on Rankings, and #context doesn't exist.
  await page.goto(BASE + '#charts');
  await page.waitForSelector('.charts');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.ctx-link').count(), 0);
  await page.goto(BASE + '#context/new');
  await page.waitForSelector('main');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.ctx').count(), 0);
  assert.match(await page.locator('main').textContent(), /not found/i);
  step('switch off: no link on Rankings, and #context is “Page not found”');

  // Real activity: one member artist with a new and an old work, and six members who love photography.
  await page.evaluate(async (pixel) => {
    const { buildSeedWorld } = await import('/src/core/seed.js');
    const { sampleCatalog } = await import('/src/core/community.js');
    const photos = sampleCatalog(buildSeedWorld()).artworks.filter((w) => w.category === 'photography').slice(0, 3).map((w) => w.id);
    const d = window.__mockdb.load();
    const owner = 'ctx-artist', now = Date.now(), day = 86400000;
    d.profiles[owner] = { id: owner, name: 'Mia Torres', country: 'DO', role: 'artist', created_at: new Date(now - 90 * day).toISOString(), public_leaderboards: true };
    d.artists[`m_${owner}`] = { id: `m_${owner}`, name: 'Mia Torres', country: 'DO', created_at: new Date(now - 90 * day).toISOString() };
    const work = (id, title, ago) => ({ id, artist_id: `m_${owner}`, owner, title, category: 'photography', style: 'Abstract', medium: 'Archival pigment print',
      year: 2026, price: null, availability: 'not_for_sale', image_path: pixel, thumb_path: pixel, width: 1, height: 1, created_at: new Date(now - ago * day).toISOString() });
    d.uploads.push(work('u_ctxnew', 'Salt Light', 2), work('u_ctxold', 'Old Harbour', 60));
    for (let i = 0; i < 6; i++) {
      const u = `ctx-fan-${i}`;
      d.profiles[u] = { id: u, name: `Fan ${i}`, country: 'US', role: 'fan', created_at: new Date(now - 30 * day).toISOString(), public_leaderboards: true };
      for (const id of photos) d.reactions.push({ user_id: u, artwork_id: id, kind: 'like', role: 'fan', at: 1, time: now - day });
      d.reactions.push({ user_id: u, artwork_id: 'u_ctxnew', kind: i < 2 ? 'super' : 'like', role: 'fan', at: 1, time: now - day });
      d.reactions.push({ user_id: u, artwork_id: 'u_ctxold', kind: 'like', role: 'fan', at: 1, time: now - day });
    }
    window.__mockdb.save(d);
  }, PIXEL);
  const before = await db();

  // Switch on: a link from Rankings, and the "new this week" list with what, who and when.
  await setFeatures({ context_rankings: true });
  await page.goto(BASE + '#charts');
  await page.waitForSelector('.ctx-link');
  await page.click('.ctx-link');
  await page.waitForSelector('.ctx-list');
  assert.match(page.url(), /#context\/new$/);
  let text = await ctxText();
  assert.match(text, /New and gaining attention this week/);
  assert.match(text, /What it measures.*last 30 days.*last 7 days/s);
  assert.match(text, /Who contributed\s*6 members/);
  assert.match(text, /Period/);
  const rows = await page.locator('.ctx-row').allTextContents();
  assert.equal(rows.length, 1, 'only the new member work; the old one and sample works aren’t ranked');
  assert.match(rows[0], /Salt Light.*Mia Torres.*6 people · 4 admirations · 2 treasures/s);
  assert.doesNotMatch(text, /credible/i);
  step('new this week: what it measures, who contributed, the period and people counts; sample and old works left out');

  // By medium: a prompt first, then the audience's favourites.
  await page.click('.ctx .seg a[href="#context/medium"]');
  await page.waitForSelector('.ctx-hint');
  assert.match(await ctxText(), /Choose a medium/);
  await page.click('.ctx-choices a[href="#context/medium/photography"]');
  await page.waitForSelector('.ctx-list');
  text = await ctxText();
  assert.match(text, /Popular with people who like Photography/);
  assert.match(text, /6 members in this audience/);
  assert.match(text, /Salt Light/);
  assert.match(text, /Old Harbour/, 'the audience view is over 90 days, not only new work');
  step('by medium: the audience of photography lovers and what they admire, in people');

  // Too few people: say so plainly and show nothing.
  await page.click('.ctx-choices a[href="#context/medium/oil"]');
  await page.waitForFunction(() => /Popular with people who like Oil Painting/.test(document.querySelector('.ctx')?.textContent || '') && !/Loading…/.test(document.querySelector('.ctx').textContent));
  text = await ctxText();
  assert.match(text, /Not enough activity yet/);
  assert.match(text, /at least 5 members/);
  assert.equal(await page.locator('.ctx-row').count(), 0);
  step('a tiny audience: “Not enough activity yet”, nothing shown');

  // By movement works the same way.
  await page.click('.ctx .seg a[href="#context/movement"]');
  await page.waitForSelector('.ctx-choices a[href="#context/movement/abstract"]');
  await page.click('.ctx-choices a[href="#context/movement/abstract"]');
  await page.waitForFunction(() => /Popular with people who like Abstract/.test(document.querySelector('.ctx')?.textContent || '') && !/Loading…/.test(document.querySelector('.ctx').textContent));
  step('by movement: the same view for a movement');

  // Looking never changes anything.
  const after = await db();
  assert.equal(after.reactions.length, before.reactions.length);
  assert.equal((after.votes || []).length, (before.votes || []).length);

  // Spanish copy.
  await page.evaluate(() => localStorage.setItem('abremi:lang', 'es'));
  await page.goto(BASE + '#context/new');
  await page.reload();
  await page.waitForSelector('.ctx-list');
  assert.match(await ctxText(), /Rankings en contexto.*Qué mide/s);
  step('five languages: the page reads in Spanish');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('context e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
