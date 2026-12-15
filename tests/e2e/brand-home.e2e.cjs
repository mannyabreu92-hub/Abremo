// The Abremi logo in the header always leads home, and on the home page it scrolls back to the top.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE_URL || 'http://localhost:5173';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  for (const start of ['/#discover', '/#shop', '/#charts', '/privacy']) {
    await p.goto(BASE + start);
    await p.waitForSelector('#view > *');
    await p.click('.nav .brand');
    await p.waitForFunction(() => document.title.startsWith('Abremi —'));
    assert.equal(await p.evaluate(() => location.pathname + location.hash), '/#home', `${start}: the logo leads home`);
  }
  await p.waitForTimeout(1000);
  await p.evaluate(() => window.scrollTo(0, 1500));
  await p.waitForFunction(() => window.scrollY > 500);
  await p.click('.nav .brand');
  await p.waitForFunction(() => window.scrollY < 10, null, { timeout: 3000 });
  await b.close();
  console.log('All brand-home e2e checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
