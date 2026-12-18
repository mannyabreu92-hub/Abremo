// End-to-end test of member pages (switch member_pages, 0046): every member gets a page like an
// artist page. Switch off: nothing shows. Switch on: Profile → Your page, edit bio/photo/privacy,
// names on posts link to the page, only shared collections show, blocks and private pages hide it.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const BEN = 'u-ben@example.com', DEE = 'u-dee@example.com', FAY = 'u-fay@example.com';
// A 2×2 PNG.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => { if (!sessionStorage.getItem('mp-started')) { sessionStorage.setItem('mp-started', '1'); sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); } }, BEN);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const db = () => page.evaluate(() => window.__mockdb.load());
  const toastSays = (re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const setFeatures = (f) => page.evaluate((f) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...f }; window.__mockdb.save(d); }, f);

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate(async (ids) => {
    const [ben, dee, fay] = ids;
    const { buildSeedWorld } = await import('/src/core/seed.js');
    const { sampleCatalog } = await import('/src/core/community.js');
    const [w1, w2] = sampleCatalog(buildSeedWorld()).artworks;
    const at = '2026-03-10T12:00:00.000Z';
    const d = window.__mockdb.load();
    d.profiles[ben] = { id: ben, name: 'Ben Okafor', country: 'GB', role: 'fan', created_at: at };
    d.profiles[dee] = { id: dee, name: 'Dee Park', country: 'US', role: 'collector', created_at: at, bio: 'I collect small seascapes.' };
    d.profiles[fay] = { id: fay, name: 'Fay Lund', country: 'US', role: 'fan', created_at: at, public_page: false };
    d.collections = [
      { id: 'col-blue', owner_id: dee, name: 'Blue period', description: null, is_private: false, created_at: at },
      { id: 'col-secret', owner_id: dee, name: 'Private stash', description: null, is_private: true, created_at: at },
    ];
    d.collectionItems = [w1, w2].map((w) => ({ collection_id: 'col-blue', artwork_id: w.id, added_at: at }));
    const post = (id, author, body, mins) => ({ id, author, body, image_path: null, artwork_id: null, created_at: new Date(Date.now() - mins * 6e4).toISOString(), hidden_at: null });
    d.posts = [post('p-dee', dee, 'Dee shares a find', 20), post('p-fay', fay, 'Fay says hello', 10)];
    window.__mockdb.save(d);
  }, [BEN, DEE, FAY]);

  // ——— Switch off (the default) ———
  await open('#profile');
  await page.waitForSelector('.quick-links');
  assert.equal(await page.locator('.quick-link[href="#member/me"]').count(), 0);
  await open('#community');
  await page.waitForSelector('.post');
  assert.equal(await page.locator('.post-who a[href^="#member/"]').count(), 0);
  await open('#member/me');
  await page.waitForSelector('.empty-state');
  assert.match(await page.locator('#view').textContent(), /private or no longer exists/);
  step('switch off: no Your page link, names aren’t linked, pages say not found');

  await setFeatures({ member_pages: true, account_safety: true });

  // ——— Your own page ———
  await open('#profile');
  await page.click('.quick-link[href="#member/me"]');
  await page.waitForSelector('.member-page');
  assert.match(page.url(), /#member\/[a-z0-9]{8,24}$/);
  const mine = await page.locator('.member-page').textContent();
  assert.match(mine, /Ben Okafor/);
  assert.match(mine, /Member since March 2026/);
  assert.match(mine, /Add a short bio/);
  assert.equal(await page.locator('[data-act=block-open]').count(), 0, 'no Block on your own page');
  await page.click('[data-act=member-page-edit]');
  await page.waitForSelector('#member-page-form');
  assert.match(await page.locator('#member-page-form').textContent(), /never shown/);
  await page.fill('#member-bio', 'Painter’s nephew. I love bold color.');
  await page.setInputFiles('#member-photo-file', { name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await page.waitForSelector('#member-photo-preview img');
  await page.click('[data-act=member-page-save]');
  await toastSays(/Your page is saved/);
  await page.waitForFunction(() => /bold color/.test(document.querySelector('.member-bio')?.textContent || ''));
  let me = (await db()).profiles[BEN];
  assert.equal(me.bio, 'Painter’s nephew. I love bold color.');
  assert.match(me.avatar_path, /^data:image\//);
  assert.equal(await page.locator('.member-page .artist-portrait img').count(), 1, 'the new photo shows');
  step('Profile → Your page: edit the bio and photo, saved and shown');

  // Private, then public again.
  await page.click('[data-act=member-page-edit]');
  await page.uncheck('#member-public');
  await page.click('[data-act=member-page-save]');
  await toastSays(/Your page is saved/);
  await page.waitForSelector('.member-private');
  assert.equal((await db()).profiles[BEN].public_page, false);
  await page.click('[data-act=member-page-edit]');
  await page.check('#member-public');
  await page.click('[data-act=member-page-save]');
  await page.waitForFunction(() => !document.querySelector('.member-private'));
  step('make the page private (owner still sees it, with a note) and public again');

  // ——— Someone else's page, from a post ———
  await open('#community');
  await page.waitForSelector('.post');
  assert.equal(await page.locator('.post[data-post="p-fay"] .post-who a').count(), 0, 'a private page isn’t linked');
  await page.click('.post[data-post="p-dee"] .post-who a');
  await page.waitForSelector('.member-page');
  const dee = await page.locator('.member-page').textContent();
  assert.match(dee, /Dee Park/);
  assert.match(dee, /Collector/);
  assert.match(dee, /I collect small seascapes/);
  assert.match(dee, /Blue period/);
  assert.match(dee, /2 works/);
  assert.doesNotMatch(dee, /Private stash/, 'private collections stay private');
  assert.doesNotMatch(dee, /example\.com/, 'no email');
  assert.equal(await page.locator('.member-thumb').count(), 2);
  assert.equal(await page.locator('[data-act=member-page-edit]').count(), 0);
  step('names on posts open the member page: role, bio and only shared collections');

  // A private page can't be opened by others.
  const fayKey = await page.evaluate(async (id) => window.__mockdb.load().profiles[id].page_key || null, FAY);
  if (fayKey) { await open(`#member/${fayKey}`); await page.waitForSelector('.empty-state'); }
  await open('#member/zzzzzzzzzzzz');
  await page.waitForSelector('.empty-state');
  assert.match(await page.locator('#view').textContent(), /private or no longer exists/);
  step('private or unknown pages say not found');

  // ——— Block from the page ———
  await page.goBack();
  await open('#community');
  await page.click('.post[data-post="p-dee"] .post-who a');
  await page.waitForSelector('.member-page [data-act=block-open]');
  await page.click('.member-page [data-act=block-open]');
  await page.waitForSelector('.safety-sheet');
  await page.click('[data-act=block-confirm]');
  await toastSays(/Blocked/);
  await page.waitForSelector('.empty-state');
  assert.deepEqual((await db()).blocks.map((b) => [b.user, b.blocked]), [[BEN, DEE]]);
  step('block from a member page: the page disappears');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('member pages: all good');
})().catch((e) => { console.error(e); process.exit(1); });
