// End-to-end test of the welcome screen (switch welcome_screen, 0057). Switch off: nothing.
// Switch on: a new member sees it once after signing in (three things to try, no money), and a
// step opens the right page. It never comes back, and older accounts never see it.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const signedIn = async (id) => {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((uid) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: uid, email: `${uid}@example.com` })), id);
    return page;
  };
  const setup = await ctx.newPage();
  await setup.goto(BASE + '#home');
  await setup.waitForFunction(() => window.__mockdb);
  await setup.evaluate(() => {
    const d = window.__mockdb.load();
    d.profiles['u-old'] = { id: 'u-old', name: 'Olga', country: 'US', role: 'fan', created_at: new Date(Date.now() - 40 * 864e5).toISOString() };
    window.__mockdb.save(d);
  });

  let nia = await signedIn('u-nia');
  await nia.goto(BASE + '#home');
  await nia.waitForSelector('#view > *');
  await nia.waitForTimeout(1200);
  assert.equal(await nia.locator('.welcome-screen').count(), 0);
  await nia.close();
  step('switch off: no welcome screen');

  await setup.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), welcome_screen: true }; window.__mockdb.save(d); });
  nia = await signedIn('u-nia');
  await nia.goto(BASE + '#home');
  await nia.waitForSelector('#sheet.open .welcome-screen');
  const text = await nia.locator('.welcome-screen').textContent();
  assert.match(text, /Admire a work.*Vote in a battle.*Follow an artist/s);
  assert.doesNotMatch(text, /\$|price|buy|plan|offer/i, 'no money, no offers');
  await nia.click('.welcome-step[href="#battle"]');
  await nia.waitForFunction(() => location.hash === '#battle');
  await nia.waitForSelector('#sheet', { state: 'hidden' });
  step('a new member sees it after signing in; a step opens its page');

  await nia.reload();
  await nia.waitForSelector('#view > *');
  await nia.waitForTimeout(1200);
  assert.equal(await nia.locator('.welcome-screen').count(), 0, 'once only');
  const olga = await signedIn('u-old');
  await olga.goto(BASE + '#home');
  await olga.waitForSelector('#view > *');
  await olga.waitForTimeout(1200);
  assert.equal(await olga.locator('.welcome-screen').count(), 0, 'older accounts never see it');
  step('it never comes back, and older accounts never see it');

  // Closing with the button also counts as seen; done steps are marked.
  const ben = await signedIn('u-ben');
  await ben.goto(BASE + '#home');
  await ben.waitForSelector('#sheet.open .welcome-screen');
  await ben.click('[data-act="welcome-close"]');
  await ben.waitForSelector('#sheet', { state: 'hidden' });
  assert.ok((await ben.evaluate(() => window.__mockdb.load().welcomeSeen)).includes('u-ben'));
  step('closing it counts as seen');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('welcome-screen e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
