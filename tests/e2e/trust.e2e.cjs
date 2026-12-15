// End-to-end test of artist trust (switch artist_insights, 0032): the "Where this information comes from"
// section on member artist pages, and the artist's own image-use choice.
// Needs a running server (npm start) and Playwright:  node tests/e2e/trust.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const ME = 'u-ana@example.com';
const ARTIST = `m_${ME}`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((id) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id, email: 'ana@example.com' })), ME);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const db = () => page.evaluate(() => window.__mockdb.load());
  const setFeatures = async (f) => {
    await page.evaluate((x) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...x }; window.__mockdb.save(d); }, f);
    await page.reload();
  };
  const aboutTab = async (artistId) => {
    await page.goto(BASE + `#artist/${encodeURIComponent(artistId)}`);
    await page.waitForSelector('[data-act=artist-tab][data-v=about]');
    await page.click('[data-act=artist-tab][data-v=about]');
    await page.waitForSelector('.about-spec');
    await page.waitForTimeout(300);
  };

  // An artist with one published work.
  await page.goto(BASE + '#profile');
  await page.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await page.click('[data-act=set-role][data-v=artist]');
  await page.waitForSelector('#upload');
  await page.setInputFiles('#upload input[type=file]', PHOTO);
  await page.fill('#upload [name=title]', 'Harbour Light');
  await page.click('.intent-card:has(input[value=show])');
  await page.click('#upload-submit');
  await page.waitForFunction(() => window.__mockdb.load().uploads.some((u) => u.title === 'Harbour Light'));
  const work = (await db()).uploads.find((u) => u.title === 'Harbour Light').id;

  // Switch off: nothing new anywhere.
  await aboutTab(ARTIST);
  assert.equal(await page.locator('.trust-panel').count(), 0);
  await page.goto(BASE + `#art/${work}`);
  await page.waitForSelector('.spec');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.image-use-line').count(), 0);
  await page.goto(BASE + '#profile');
  await page.waitForSelector('#studio');
  assert.equal(await page.locator('#studio [data-act=image-use-open]').count(), 0);
  step('switch off: no trust section, no image-use line, no Studio link');

  // Switch on: the three kinds of information, kept apart, honest when nothing is verified or stated.
  await setFeatures({ artist_insights: true });
  await aboutTab(ARTIST);
  await page.waitForFunction(() => /Not stated by the artist/.test(document.querySelector('.trust-panel')?.textContent || ''));
  let text = await page.locator('.trust-panel').textContent();
  assert.match(text, /Where this information comes from/);
  assert.match(text, /Stated by the artist.*Abremi doesn’t check it/s);
  assert.match(text, /Verified by Abremi.*Nothing verified yet/s);
  assert.match(text, /isn’t an appraisal, and it doesn’t authenticate individual works/);
  assert.match(text, /Community activity.*0 followers · 0 admirations · 0 treasures/s);
  assert.match(text, /Copyright stays with the artist/);
  step('switch on: stated by the artist, verified by Abremi and community activity, kept apart');

  // The artist sets their image-use choice from their page (or Studio).
  await page.click('.trust-panel [data-act=image-use-open]');
  await page.waitForSelector('.image-use-options');
  await page.click('[data-act=image-use-set][data-v=credit]');
  await page.waitForFunction((id) => window.__mockdb.load().imageUse?.[id] === 'credit', ARTIST);
  await page.waitForFunction(() => /Share with credit/.test(document.querySelector('.trust-panel')?.textContent || ''));
  step('the artist chooses “Share with credit”, and their page shows it');

  // Under each work.
  await page.goto(BASE + `#art/${work}`);
  await page.waitForFunction(() => /Share with credit/.test(document.querySelector('.image-use-line')?.textContent || ''));
  step('the choice shows under the artist’s work');

  // Studio link opens the same setting; clearing works.
  await page.goto(BASE + '#profile');
  await page.waitForSelector('#studio [data-act=image-use-open]');
  await page.click('#studio [data-act=image-use-open]');
  await page.waitForSelector('.image-use-option.is-on[data-v=credit]');
  await page.click('[data-act=image-use-set][data-v=""]');
  await page.waitForFunction((id) => !window.__mockdb.load().imageUse?.[id], ARTIST);
  step('Studio opens the same setting, and the choice can be cleared');

  // Verified by Abremi only after the real process (an admin's verification).
  await page.evaluate((id) => { const d = window.__mockdb.load(); d.verified = [{ artist_id: id, managed: true, since: new Date().toISOString() }]; window.__mockdb.save(d); }, ARTIST);
  await page.reload();
  await aboutTab(ARTIST);
  await page.waitForFunction(() => /Identity confirmed by Abremi/.test(document.querySelector('.trust-panel')?.textContent || ''));
  text = await page.locator('.trust-panel').textContent();
  assert.match(text, /Studio managed by the artist’s family, confirmed by Abremi/);
  assert.doesNotMatch(text, /Nothing verified yet/);
  step('verified only after Abremi’s verification');

  // Sample artists get no section: they aren't real people.
  const sample = await page.evaluate(async () => {
    const { buildSeedWorld } = await import('/src/core/seed.js');
    const { sampleCatalog } = await import('/src/core/community.js');
    return sampleCatalog(buildSeedWorld()).artists[0].id;
  });
  await aboutTab(sample);
  assert.equal(await page.locator('.trust-panel').count(), 0);
  step('sample artists: no trust section');

  // Another visitor sees the section without the edit button.
  const guest = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await guest.addInitScript(mock);
  const g = await guest.newPage();
  g.on('pageerror', (e) => errors.push(e.message));
  await g.goto(BASE + '#home');
  await g.waitForSelector('main');
  await g.evaluate((store) => { localStorage.setItem('mockcloud', store); }, await page.evaluate(() => localStorage.getItem('mockcloud')));
  await g.goto(BASE + `#artist/${encodeURIComponent(ARTIST)}`);
  await g.reload();
  await g.waitForSelector('[data-act=artist-tab][data-v=about]');
  await g.click('[data-act=artist-tab][data-v=about]');
  await g.waitForSelector('.trust-panel');
  assert.equal(await g.locator('[data-act=image-use-open]').count(), 0);
  step('visitors see the section but can’t change it');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('trust e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
