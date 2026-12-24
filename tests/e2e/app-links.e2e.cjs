// End-to-end test of links that open the iPhone app (Universal Links, app 1.1+). The page pretends
// to be the app (user agent + Capacitor bridge with the App plugin), then "taps" links from emails:
// each opens the right place inside the app. Server links (unsubscribe) and other sites are ignored.
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const iphone = devices['iPhone 13'];
  const ctx = await browser.newContext({ ...iphone, userAgent: `${iphone.userAgent} AbremiApp/1`, serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript(() => {
    const listeners = {};
    window.__tap = (url) => listeners['App.appUrlOpen']?.({ url });
    window.Capacitor = {
      isNativePlatform: () => true,
      isPluginAvailable: (n) => n === 'App',
      addListener: (plugin, ev, cb) => { listeners[`${plugin}.${ev}`] = cb; return { remove() {} }; },
      nativePromise: async () => ({}),
    };
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE + '#home');
  await page.waitForSelector('#view > *');
  const firstId = await page.evaluate(() => document.querySelector('[data-act="artwork"][data-id]')?.dataset.id);
  assert.ok(firstId, 'an artwork on Home');

  await page.evaluate((id) => window.__tap(`https://abremi.app/#art/${id}`), firstId);
  await page.waitForFunction((id) => location.hash === `#art/${id}`, firstId);
  await page.waitForSelector('.artwork-page');
  step('an alert email link (abremi.app/#art/…) opens the artwork in the app');

  await page.evaluate(() => window.__tap('https://abremi.app/foundations'));
  await page.waitForFunction(() => location.hash === '#foundations');
  step('a shared page link (abremi.app/foundations) opens the same page in the app');

  await page.evaluate(() => window.__tap('https://abremi.app/'));
  await page.waitForFunction(() => location.hash === '#home');
  step('"Open Abremi" opens Home');

  await page.evaluate(() => window.__tap('https://abremi.app/privacy'));
  await page.waitForFunction(() => location.pathname === '/privacy');
  await page.waitForSelector('#view > *');
  step('a path page (abremi.app/privacy) opens in the app');

  const before = await page.evaluate(() => location.href);
  await page.evaluate(() => { window.__tap('https://abremi.app/api/unsubscribe?t=x'); window.__tap('https://evil.example/#art/w1'); });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => location.href), before, 'unsubscribe and other sites are ignored');
  step('unsubscribe links and other sites are ignored');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('app-links e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
