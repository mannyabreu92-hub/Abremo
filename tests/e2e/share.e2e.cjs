// End-to-end test of share links: Share buttons copy abremi.app/art/ID and /artist/ID links; opening
// one sends people into the app on that page, while link-preview robots and search engines stay on
// the page with its preview tags. Also robots.txt and the sitemap.
// Needs a running server (npm start) and Playwright:  node tests/e2e/share.e2e.cjs [baseUrl]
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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  await ctx.addInitScript(mock);
  await ctx.addInitScript(() => { try { delete Navigator.prototype.share; } catch { /* not there */ } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));

  // ——— Share buttons copy links that preview well ———
  await page.goto(BASE + '#discover');
  const frame = page.locator('.discover-row .art-frame').first();
  await frame.waitFor();
  const id = await frame.getAttribute('data-id');
  await page.goto(BASE + `#art/${id}`);
  await page.waitForSelector('[data-act=share-artwork]');
  await page.click('[data-act=share-artwork]');
  await page.waitForFunction(() => /Link copied/.test(document.querySelector('#toast').textContent));
  const artLink = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(artLink, `${new URL(BASE).origin}/art/${encodeURIComponent(id)}`);
  const artistId = await page.locator('.artwork-page [data-act=artist]').first().getAttribute('data-id');
  await page.goto(BASE + `#artist/${artistId}`);
  await page.waitForSelector('[data-act=share-artist]');
  await page.click('[data-act=share-artist]');
  await page.waitForFunction(() => /Link copied/.test(document.querySelector('#toast').textContent));
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${new URL(BASE).origin}/artist/${encodeURIComponent(artistId)}`);
  step('Share buttons copy /art/ID and /artist/ID links');

  // ——— Opening a link lands on that page in the app ———
  const visitor = await ctx.newPage();
  visitor.on('pageerror', (e) => errors.push(e.message));
  await visitor.goto(artLink);
  await visitor.waitForFunction((w) => location.hash === `#art/${w}`, encodeURIComponent(id));
  await visitor.waitForSelector('.artwork-page');
  step('a shared artwork link opens the artwork in the app');

  // ——— Robots stay on the page and read its preview tags ———
  const bot = await browser.newContext({ userAgent: 'WhatsApp/2.23.20 A' });
  const preview = await bot.newPage();
  await preview.goto(artLink);
  await preview.waitForTimeout(500);
  assert.equal(new URL(preview.url()).pathname, `/art/${encodeURIComponent(id)}`, 'link-preview robots are not redirected');
  assert.ok(await preview.locator('meta[property="og:title"]').count());
  assert.ok(await preview.locator('meta[property="og:image"]').count());
  assert.equal(await preview.locator('a.open').getAttribute('href'), `/#art/${encodeURIComponent(id)}`);
  const bad = await preview.goto(BASE + 'art/%22%3E%3Cscript%3E');
  assert.equal(bad.status(), 404);
  await bot.close();
  step('preview robots read the page’s tags; bad ids get a not-found page');

  // ——— robots.txt and the sitemap ———
  const robots = await (await page.request.get(BASE + 'robots.txt')).text();
  assert.match(robots, /Sitemap: https:\/\/abremi\.app\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/api\//);
  const sitemap = await page.request.get(BASE + 'sitemap.xml');
  assert.match(sitemap.headers()['content-type'], /xml/);
  assert.match(await sitemap.text(), /<urlset[\s\S]*https:\/\/abremi\.app\//);
  const home = await (await page.request.get(BASE)).text();
  assert.match(home, /property="og:image" content="https:\/\/abremi\.app\/icons\/screenshot-wide\.jpg"/);
  step('robots.txt points to the sitemap; the home page has preview tags');

  assert.deepEqual(errors, []);
  console.log('All share e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
