// End-to-end test of museum sound (switch museum_sound, 0058) in an exhibition room. Switch off:
// no button. Switch on: a "Sound off" button in the room only; tapping it starts a quiet sound
// (Web Audio running) and is remembered; leaving the room stops it and removes the button.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  // Count running audio contexts the page makes.
  await ctx.addInitScript(() => {
    const AC = window.AudioContext;
    window.__audio = [];
    window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__audio.push(this); } };
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const playing = () => page.evaluate(() => window.__audio.some((a) => a.state === 'running'));

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate(() => {
    const d = window.__mockdb.load();
    const ids = Object.keys(d.artworks || {}).slice(0, 2);
    d.features = { curated_shows: true };
    d.curatedShows = [{ id: 'snd', title: 'Quiet Room', intro: '', published: true, created_at: new Date().toISOString(), artwork_ids: ['w0', 'w1'] }];
    window.__mockdb.save(d);
  });
  await page.goto(BASE + '#show/snd'); await page.reload();
  await page.waitForSelector('.show-room');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#room-sound').count(), 0);
  step('switch off: no Sound button');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features.museum_sound = true; window.__mockdb.save(d); });
  await page.reload();
  await page.waitForSelector('.show-room');
  await page.waitForSelector('#room-sound');
  assert.equal((await page.textContent('#room-sound')).trim(), 'Sound off');
  assert.equal(await playing(), false, 'never plays by itself');
  await page.click('#room-sound');
  await page.waitForSelector('#room-sound.is-on');
  assert.equal(await playing(), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('abremi.room-sound')), 'on');
  step('tapping Sound starts a quiet sound and remembers the choice');

  await page.click('[data-act="show-step"]');
  await page.waitForSelector('.show-work');
  assert.equal(await page.locator('#room-sound.is-on').count(), 1, 'keeps playing while walking through the show');
  await page.click('.show-leave');
  await page.waitForSelector('.shows-page');
  assert.equal(await page.locator('#room-sound').count(), 0);
  await page.waitForFunction(() => window.__audio.every((a) => a.state !== 'running'), null, { timeout: 3000 });
  step('leaving the room stops the sound and removes the button');

  await page.click('.show-card');
  await page.waitForSelector('#room-sound.is-on');
  await page.click('#room-sound');
  await page.waitForSelector('#room-sound:not(.is-on)');
  assert.equal(await page.evaluate(() => localStorage.getItem('abremi.room-sound')), null);
  step('back in a room it comes back on (remembered); tapping again turns it off for good');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('museum-sound e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
