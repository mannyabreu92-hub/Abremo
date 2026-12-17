// End-to-end test of "Contains nudity" (switch nudity_filter, migration 0044): artists tick it when
// publishing or editing; other members see the work blurred until they tap Show artwork; signed-out
// visitors are asked to sign in; Home leaves it out; the artist's own view is never blurred.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const ANA = 'u-ana@example.com', BEN = 'u-ben@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const setDb = (src) => page.evaluate((s) => { const d = window.__mockdb.load(); new Function('d', s)(d); window.__mockdb.save(d); }, src);
  const as = (who) => page.evaluate((u) => (u ? sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })) : sessionStorage.removeItem('mockcloud-session')), who);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const publish = async (title, nude) => {
    await page.waitForSelector('#upload');
    await page.setInputFiles('#upload input[type=file]', PHOTO);
    await page.fill('#upload [name=title]', title);
    await page.click('.intent-card:has(input[value=show])');
    if (nude) await page.check('#upload [name=nudity]');
    await page.click('#upload-submit');
    await page.waitForFunction((t) => window.__mockdb.load().uploads.some((u) => u.title === t) && document.querySelector('#upload [name=title]').value === '', title);
  };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await as(ANA);
  await open('#profile');
  await page.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await page.click('[data-act=set-role][data-v=artist]');
  await page.waitForSelector('#upload');

  // ——— Switch off (the default): no checkbox ———
  assert.equal(await page.locator('#upload [name=nudity]').count(), 0);
  step('switch off: no checkbox on the publish form');

  await setDb('d.features = { ...(d.features || {}), nudity_filter: true };');
  await open('#profile');
  assert.match(await page.locator('#upload .nudity-check').textContent(), /Contains nudity.*Sexually explicit content is not allowed on Abremi/s);
  await publish('Harbour', false);
  await publish('Figure Study', true);
  const all = (await db()).uploads;
  const nude = all.find((u) => u.title === 'Figure Study'), plain = all.find((u) => u.title === 'Harbour');
  assert.equal(nude.contains_nudity, true);
  assert.ok(!plain.contains_nudity);
  step('switch on: the artist ticks Contains nudity when publishing');

  await open(`#art/${nude.id}`);
  await page.waitForSelector('.veil-note:has-text("You marked this work")');
  assert.equal(await page.locator('.detail-art .art-veil').count(), 0, 'the artist sees their own work unblurred');
  assert.match(await page.locator('.veil-note').textContent(), /You marked this work as containing nudity/);
  step('the artist’s own view is never blurred');

  // ——— Another member ———
  await as(BEN);
  await open(`#art/${nude.id}`);
  await page.waitForSelector('.detail-art .art-veil');
  assert.match(await page.locator('.detail-art .art-veil-label').textContent(), /Contains nudity/);
  await page.click('[data-act=nudity-show]');
  await page.waitForFunction(() => !document.querySelector('.detail-art .art-veil'));
  step('members see it blurred until they tap Show artwork');

  await open(`#artist/m_${ANA}`);
  await page.waitForSelector('.art-card');
  assert.equal(await page.locator(`.art-card:has([data-id="${plain.id}"]) .art-veil`).count(), 0);
  await open(`#artist/m_${ANA}`);
  await page.waitForSelector(`.art-card [data-id="${nude.id}"] .art-veil`);
  step('on the artist’s page only the marked work is blurred');

  await open('#home');
  await page.click('[data-act=home-mode][data-v=new]');
  await page.waitForSelector(`.home .art-card [data-id="${plain.id}"]`);
  const where = await page.evaluate((id) => [...document.querySelectorAll(`.home .art-card [data-id="${id}"]`)].map((el) => (el.closest('section')?.querySelector('h2, .eyebrow')?.textContent || '?').trim()), nude.id);
  assert.deepEqual(where, [], 'Home leaves the marked work out');
  assert.notEqual(await page.locator('.landing-frame').getAttribute('data-id'), nude.id);
  step('Home’s newest works leave the marked work out');

  // ——— Signed out ———
  await as(null);
  await open(`#art/${nude.id}`);
  await page.waitForSelector('.detail-art .art-veil');
  assert.match(await page.locator('.veil-note').textContent(), /Sign in to see it/);
  assert.equal(await page.locator('[data-act=nudity-show]').count(), 0);
  step('signed-out visitors are asked to sign in');

  // ——— Editing ———
  await as(ANA);
  await open(`#art/${nude.id}`);
  await page.click('[data-act=edit-artwork]');
  await page.waitForSelector('#edit-nudity');
  assert.equal(await page.isChecked('#edit-nudity'), true);
  await page.uncheck('#edit-nudity');
  await page.click('[data-act=save-artwork]');
  await page.waitForFunction((id) => window.__mockdb.load().uploads.find((u) => u.id === id).contains_nudity === false, nude.id);
  step('the artist can remove the mark by editing the work');

  // ——— Spanish ———
  await setDb(`d.uploads.find((u) => u.id === '${nude.id}').contains_nudity = true;`);
  await as(BEN);
  await page.evaluate(() => localStorage.setItem('abremi:lang', 'es'));
  await open(`#art/${nude.id}`);
  await page.waitForSelector('.detail-art .art-veil');
  const es = await page.locator('.detail-art').textContent() + await page.locator('.veil-note').textContent();
  assert.match(es, /Contiene desnudos/);
  assert.match(es, /Ver obra/);
  await page.evaluate(() => localStorage.removeItem('abremi:lang'));
  step('translated (Spanish)');

  // ——— Switch off again: nothing is blurred ———
  await setDb('d.features = { ...(d.features || {}), nudity_filter: false };');
  await open(`#art/${nude.id}`);
  await page.waitForSelector('.detail-art');
  await page.waitForFunction(() => !document.querySelector('.art-veil'), null, { timeout: 8000 });
  step('switch off: nothing is blurred');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('All nudity e2e checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
