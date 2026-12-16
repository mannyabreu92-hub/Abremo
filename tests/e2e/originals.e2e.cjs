// End-to-end test of Abremi Originals (switch studio_originals, 0035): the starter catalog credited to
// Abremi's own studio, painted stroke by stroke, price on request, with an Inquire sheet that writes to the
// contact email. Nothing is paid in the app.
// Needs a running server (npm start) and Playwright:  node tests/e2e/originals.e2e.cjs [baseUrl]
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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const setDb = async (patch) => {
    await page.evaluate((x) => { const d = window.__mockdb.load(); Object.assign(d, x, { features: { ...(d.features || {}), ...(x.features || {}) } }); window.__mockdb.save(d); }, patch);
  };
  const openWork = async (id) => {
    await page.goto(BASE + `#art/${id}`);
    await page.reload();
    await page.waitForSelector('.artwork-page .detail-grid');
    await page.waitForTimeout(300);
  };

  // Switch off: the sample catalog, exactly as before.
  await openWork('w10');
  assert.match(await page.locator('.sample-note').textContent(), /Sample artwork/);
  assert.equal(await page.locator('[data-act=original-inquire]').count(), 0);
  const before = await page.locator('.artwork-page .art-artist').textContent();
  assert.notEqual(before.trim(), 'Abremi Originals');
  step('switch off: sample works, sample artists, not for sale');

  // Switch on.
  await setDb({ features: { studio_originals: true }, contactEmail: 'studio@example.com' });
  await openWork('w10');
  const pageText = await page.locator('.artwork-page').textContent();
  assert.equal((await page.locator('.artwork-page .art-artist').textContent()).trim(), 'Abremi Originals');
  assert.doesNotMatch(pageText, /sample/i, 'no "sample" wording on an Original');
  assert.match(await page.locator('.original-note').textContent(), /generative digital work by Abremi’s own studio/);
  const spec = await page.locator('.artwork-page .spec').textContent();
  assert.match(spec, /Generative digital work/);
  assert.match(spec, /Mood/);
  assert.match(spec, /Digital file or print, arranged with you/);
  assert.match(spec, /On request/);
  assert.doesNotMatch(spec, /\$\d/, 'no invented price');
  assert.doesNotMatch(spec, /Oil on canvas|Cast bronze/);
  const src = await page.locator('.artwork-page .detail-art img').getAttribute('src');
  // Made by the Originals studio, in one of its media: lit oil paint, or prints, drawings, glass, mosaic…
  assert.match(decodeURIComponent(src), /feSpecularLighting|stroke="#1d1a17" stroke-width="2.6"|feDiffuseLighting|feDropShadow|data:image\/bmp;base64|<pattern [^>]*><circle |operator="erode"|operator="out"|filter="url\(#[^)]+t\)"/, 'made by the Originals studio');
  assert.doesNotMatch(decodeURIComponent(src), /mix-blend-mode:screen/, 'no glows');
  step('switch on: credited to Abremi Originals, honest medium, mood, format, price on request, painted');

  await page.click('.artwork-page [data-act=original-inquire]');
  await page.waitForSelector('.original-sheet a[href^="mailto:"]');
  const href = await page.locator('.original-sheet a[href^="mailto:"]').getAttribute('href');
  assert.match(href, /^mailto:studio@example\.com\?subject=Abremi%20Original%3A%20/);
  assert.match(await page.locator('.original-sheet').textContent(), /Nothing is paid in the app\. The full price goes to the studio; there is no commission\./);
  assert.equal(await page.locator('#sheet [data-act=checkout-buy]').count(), 0);
  await page.keyboard.press('Escape');
  step('Inquire opens a sheet that writes to the studio by email; nothing is paid in the app');

  // The made-up artists are gone; their old links lead to the studio.
  await page.goto(BASE + '#artist/a12');
  await page.waitForFunction(() => location.hash === '#artist/studio');
  await page.waitForSelector('.artist-header h1');
  assert.match(await page.locator('.artist-header h1').textContent(), /Abremi Originals/);
  assert.match(await page.locator('.original-note').textContent(), /Abremi’s own studio/);
  await page.click('.artist-header [data-act=original-inquire]');
  await page.waitForSelector('.original-sheet');
  await page.keyboard.press('Escape');
  await page.goto(BASE + '#artists');
  await page.waitForSelector('.artist-grid');
  const artists = await page.locator('.artist-grid').textContent();
  assert.doesNotMatch(artists, /Sarah Lee|Pierre Martin|Mark Jones/);
  assert.match(artists, /Abremi Originals/);
  step('the made-up artists are retired; their links open the studio page');

  await page.goto(BASE + 'terms');
  await page.waitForFunction(() => /Abremi Originals/.test(document.querySelector('.legal-page')?.textContent || ''));
  const terms = await page.locator('.legal-page').textContent();
  assert.match(terms, /Abremi Originals are generative digital works made by Abremi’s own studio/);
  assert.doesNotMatch(terms, /they are not real people/);
  step('the Terms describe Abremi Originals instead of the sample catalog');

  // The home page: a painting from the series hangs on a lit wall, clear of the headline, on a phone too.
  await page.goto(BASE + '#home');
  await page.waitForSelector('.landing-art.is-hung .landing-label');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const hung = await page.evaluate(() => {
    const f = document.querySelector('.landing-frame').getBoundingClientRect(), l = document.querySelector('.landing-label').getBoundingClientRect();
    const e = document.querySelector('.landing-copy .eyebrow').getBoundingClientRect();
    return { frame: f.bottom, labelTop: l.top, labelBottom: l.bottom, eyebrow: e.top, photo: !!document.querySelector('.landing-frame .is-photo') };
  });
  assert.ok(hung.frame <= hung.labelTop && hung.labelBottom <= hung.eyebrow, JSON.stringify(hung));
  assert.equal(hung.photo, false);
  assert.match(await page.locator('.landing-label').textContent(), /Abremi Originals/);
  await page.setViewportSize({ width: 1280, height: 900 });
  step('home: a painting from A Life in Pictures hangs on a lit wall, clear of the headline');

  // Loading: the home page never flashes a different picture before the painting.
  const watchHero = () => {
    window.__heroStates = [];
    new MutationObserver(() => {
      const el = document.querySelector('.landing-art');
      if (!el) return;
      const s = (el.classList.contains('is-hung') ? 'hung' : el.classList.contains('is-pending') ? 'pending' : 'other');
      if (window.__heroStates.at(-1) !== s) window.__heroStates.push(s);
    }).observe(document, { subtree: true, childList: true, attributes: true });
  };
  const visit = async (forget) => {
    const p = await ctx.newPage();
    await p.addInitScript(watchHero);
    if (forget) await p.addInitScript(() => localStorage.removeItem('abremi:features'));
    await p.goto(BASE + '#home');
    await p.waitForSelector('.landing-art.is-hung');
    await p.waitForTimeout(500);
    const states = await p.evaluate(() => window.__heroStates);
    await p.close();
    return states;
  };
  assert.deepEqual(await visit(true), ['pending', 'hung'], 'first visit waits on the empty wall');
  assert.deepEqual(await visit(false), ['hung'], 'a return visit hangs the painting straight away');
  step('home loads without flashing another picture first');

  // A Life in Pictures: its own row on Discover, and a wall text on each work.
  await page.goto(BASE + '#discover');
  await page.waitForSelector('.discover-row[data-row="life"]');
  assert.equal(await page.locator('.discover-row[data-row="life"] .art-card').count(), 12);
  assert.match(await page.locator('.discover-row[data-row="life"]').textContent(), /A Life in Pictures/);
  await openWork('w36');
  assert.equal((await page.locator('.artwork-page #modal-title').textContent()).trim(), 'Formation, 0500');
  assert.match(await page.locator('.artwork-page .life-series').textContent(), /From the series A Life in Pictures/);
  assert.match(await page.locator('.artwork-page .artwork-description').textContent(), /U\.S\. Army years/);
  step('A Life in Pictures: a row on Discover, and each work tells its story');

  // Spanish.
  await page.evaluate(() => localStorage.setItem('abremi:lang', 'es'));
  await openWork('w10');
  const es = await page.locator('.artwork-page .spec').textContent();
  assert.match(es, /Obra digital generativa/);
  assert.match(es, /Archivo digital o impresión, a acordar contigo/);
  await openWork('w36');
  assert.match(await page.locator('.artwork-page .artwork-description').textContent(), /Ejército de EE\. UU\./);
  step('in Spanish too');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('All Abremi Originals checks passed.');
})().catch((e) => { console.error(e); process.exit(1); });
