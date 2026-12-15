// Renders the install-screen screenshots with Playwright (dev-only tool).
// The app icons, favicons and other brand assets come from scripts/gen-brand.mjs.
// Usage: npm start (in another terminal), then: node scripts/gen-icons.cjs [baseUrl]
const { chromium } = require('playwright');
const path = require('node:path');

const OUT = path.join(__dirname, '..', 'icons');
const BASE = process.argv[2] || 'http://localhost:5173/';

(async () => {
  const browser = await chromium.launch();
  // Install-screen screenshots (Android shows these in the richer install dialog).
  const shots = [
    ['screenshot-narrow.jpg', { width: 390, height: 844 }, 'discover'],
    ['screenshot-wide.jpg', { width: 1280, height: 800 }, 'home'],
  ];
  for (const [file, viewport, view] of shots) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: view === 'discover' ? 2 : 1.5 });
    await page.goto(`${BASE}#${view}`);
    await page.waitForSelector(view === 'discover' ? '.swipe-card.is-top' : '.hero');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 82 });
    await page.close();
    console.log('wrote', file);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
