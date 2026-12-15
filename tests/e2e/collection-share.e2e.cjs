// End-to-end test of shareable collections (switch collection_share): the Share button gives the old
// in-app link with the switch off, and an abremi.app/collection/ID link (a preview page) with it on.
// Needs a running server (npm start) and Playwright:  node tests/e2e/collection-share.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const ID = '11111111-2222-4333-8444-555555555555';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  // Capture what Share copies (no share sheet in the test browser).
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x) => { window.__copied = x; } }, configurable: true });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(BASE + '#home');
  await page.waitForSelector('main');
  await page.evaluate(async (id) => {
    const { buildSeedWorld } = await import('/src/core/seed.js');
    const { sampleCatalog } = await import('/src/core/community.js');
    const [w1, w2] = sampleCatalog(buildSeedWorld()).artworks;
    const d = window.__mockdb.load();
    d.profiles['coll-owner'] = { id: 'coll-owner', name: 'Ana Ruiz', country: 'DO', role: 'fan', created_at: new Date().toISOString() };
    d.collections = [{ id, owner_id: 'coll-owner', name: 'Blue hours', description: 'Quiet seas.', is_private: false, created_at: new Date().toISOString() }];
    d.collectionItems = [w1, w2].map((w, i) => ({ collection_id: id, artwork_id: w.id, added_at: new Date(Date.now() - i * 1000).toISOString() }));
    window.__mockdb.save(d);
  }, ID);

  const share = async () => {
    await page.goto(BASE + `#collection/${ID}`);
    await page.reload();
    await page.waitForSelector('[data-act=share-collection]');
    await page.evaluate(() => { window.__copied = null; });
    await page.click('[data-act=share-collection]');
    await page.waitForFunction(() => window.__copied);
    return page.evaluate(() => window.__copied);
  };

  // Switch off (the default): the same in-app link as today.
  const before = await share();
  assert.match(before, new RegExp(`#collection/${ID}$`));
  assert.doesNotMatch(before, /\/collection\//);
  step('switch off: Share copies the in-app #collection link, as before');

  // Switch on: the preview link.
  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), collection_share: true }; window.__mockdb.save(d); });
  const after = await share();
  assert.equal(after, `${new URL(BASE).origin}/collection/${ID}`);
  step('switch on: Share copies abremi.app/collection/ID, the page that shows in link previews');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('collection share e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
