// On a phone: the bell's alert list fits inside the screen (it used to run off the left edge) and is
// solid, and search shows a Cancel button that closes it (phones have no Esc key). On a computer the
// list still sits under the bell and search keeps its Esc hint.
// Needs a running server (npm start) and Playwright:  node tests/e2e/phone-menus.e2e.cjs [baseUrl]
const { chromium, devices } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const signIn = () => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: 'u-pm@example.com', email: 'pm@example.com' }));

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const name of ['iPhone SE', 'iPhone 14 Pro']) {
    const ctx = await browser.newContext({ ...devices[name], deviceScaleFactor: 1 });
    await ctx.addInitScript(mock);
    await ctx.addInitScript(signIn);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '#shop');
    await p.waitForSelector('#notif-btn');
    await p.click('#notif-btn');
    await p.waitForSelector('#notifications.open');
    await p.waitForTimeout(250);
    const box = await p.evaluate(() => {
      const e = document.querySelector('#notifications');
      return { ...e.getBoundingClientRect().toJSON(), vw: innerWidth, bg: getComputedStyle(e).backgroundColor };
    });
    assert.ok(box.left >= 8 && box.right <= box.vw - 8, `alert list fits the screen on ${name}: ${box.left}–${box.right} of ${box.vw}`);
    assert.equal(box.bg, 'rgb(18, 19, 21)', 'alert list is solid, not see-through');
    step(`${name}: alert list fits the screen and is solid`);

    await p.keyboard.press('Escape');
    await p.click('[data-act=open-search], .nav-search').catch(() => p.evaluate(() => document.querySelector('[data-act=open-search]')?.click()));
    await p.waitForSelector('#search.open .search-cancel');
    assert.equal(await p.locator('#search .search-bar kbd').isVisible(), false, 'no Esc hint on a phone');
    await p.click('#search .search-cancel');
    await p.waitForFunction(() => document.querySelector('#search').hidden);
    step(`${name}: search has a Cancel button that closes it`);
    await ctx.close();
  }

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(mock);
  await ctx.addInitScript(signIn);
  const p = await ctx.newPage();
  await p.goto(BASE + '#shop');
  await p.waitForSelector('#notif-btn');
  await p.click('#notif-btn');
  await p.waitForSelector('#notifications.open');
  await p.waitForTimeout(300);
  const [bell, list] = await p.evaluate(() => [document.querySelector('#notif-btn').closest('.popover-wrap'), document.querySelector('#notifications')].map((e) => e.getBoundingClientRect().toJSON()));
  assert.ok(Math.abs(list.right - bell.right) < 2 && list.width === 340, `on a computer the list sits under the bell: ${JSON.stringify([bell, list])}`);
  await p.keyboard.press('Escape');
  await p.evaluate(() => document.querySelector('[data-act=open-search]')?.click());
  await p.waitForSelector('#search.open');
  assert.equal(await p.locator('#search .search-cancel').isVisible(), false, 'no Cancel button with a mouse');
  assert.equal(await p.locator('#search .search-bar kbd').isVisible(), true, 'Esc hint with a keyboard');
  step('computer: list under the bell, Esc hint kept');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('phone menus: all good');
})().catch((e) => { console.error(e); process.exit(1); });
