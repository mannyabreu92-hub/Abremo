// Pages stay in proportion on a phone: the home page and the artists list don't run on forever.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE_URL || 'http://localhost:5173';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const height = () => p.evaluate(() => document.documentElement.scrollHeight);
  await p.goto(BASE + '/#home');
  await p.waitForSelector('#view .home');
  await p.waitForTimeout(800);
  assert.ok(await height() < 6000, `home is ${await height()}px tall on a phone`);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'nothing spills sideways');
  assert.equal(await p.$$eval('.landing-art.is-hung', (a) => a.length), 0, 'without Originals, Today’s Masterpiece leads as before');
  // Rising artists swipe sideways instead of stacking.
  const rising = await p.$('.home .artist-grid');
  if (rising) assert.ok(await rising.evaluate((g) => g.scrollWidth > g.clientWidth), 'rising artists scroll sideways');
  // Trending shows four works on a phone; the rest are under Explore all works.
  assert.equal(await p.evaluate(() => [...document.querySelectorAll('.home .art-grid > *')].filter((e) => e.offsetParent).length), 4);
  await p.goto(BASE + '/#artists');
  await p.waitForSelector('#view .artists');
  await p.waitForTimeout(500);
  assert.ok(await height() < 3200, `artists is ${await height()}px tall on a phone`);
  assert.equal(await p.$$eval('.artists .artist-card', (a) => a.length), 12, 'twelve artists at a time on a phone');
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.artists .artist-grid')).gridTemplateColumns.split(' ').length), 2);
  await p.click('[data-act="artists-more"]');
  await p.waitForFunction(() => document.querySelectorAll('.artists .artist-card').length === 24);
  // A wider screen keeps its layout and shows twenty-four at a time.
  const d = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await d.goto(BASE + '/#artists');
  await d.waitForSelector('#view .artists');
  assert.equal(await d.$$eval('.artists .artist-card', (a) => a.length), 24);
  await b.close();
  console.log('All proportions e2e checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
