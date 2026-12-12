// End-to-end test of the featured artists from the book (#featured, #featured/SLUG): Oscar Abreu's critiques of
// 84 contemporary artists, with Oscar Abreu’s critiques. They are not Abremi members, never ranked, nothing for sale.
// Needs a running server (npm start) and Playwright:  node tests/e2e/featured.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const ROOT = BASE.replace(/\/$/, '');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/[Ss]ervice [Ww]orker/.test(m.text()) && errors.push(m.text())); return p; };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const page = watch(await ctx.newPage());

  await page.goto(BASE + '#artists');
  await page.click('#view a[href="#featured"]');
  await page.waitForSelector('.featured-card');
  assert.equal(await page.locator('.featured-card').count(), 84);
  assert.equal(await page.title(), 'Contemporary artists from the book — Abremi');
  const text = await page.textContent('.featured-page');
  assert.match(text, /84 artists, each with a critique by Oscar Abreu\./);
  assert.match(text, /not Abremi members unless they join, they are never ranked, and nothing here is for sale/);
  assert.doesNotMatch(text, /relative of Abremi’s founder|Used with the author/);
  assert.equal(await page.locator('.featured-page img, .featured-page .price').count(), 0, 'no artwork images, no prices');
  step('the Artists page links to the 84 featured artists: not members, no images or prices');

  await page.click('a[href="#featured/wilson-abreu"]');
  await page.waitForSelector('.featured-artist[data-featured="wilson-abreu"]');
  assert.equal(await page.title(), 'Wilson Abreu — Abremi');
  assert.match(await page.textContent('.master-critique h2'), /The image as an open wound/);
  assert.match(await page.textContent('.master-critique'), /not made to be contemplated comfortably/);
  assert.equal(await page.locator('.master-original').count(), 0, 'in English it is the original');
  assert.equal(await page.locator('.featured-artist [data-act=react], .featured-artist [data-act*=buy], .featured-artist .price').count(), 0, 'nothing to buy or rank');
  assert.ok(await page.locator('.master-nav a').count() >= 1, 'next and previous artists');
  step('an artist’s page: the book’s critique, nothing to buy or rank');

  // Roberto Herrera's critique is printed in Spanish; in English it is the museum's translation.
  await page.goto(BASE + '#featured/roberto-herrera');
  await page.waitForSelector('.featured-artist[data-featured="roberto-herrera"]');
  assert.match(await page.textContent('.master-tr-note'), /Translation by Museo Abreu\. The book prints this text in Spanish\./);
  await page.click('.master-original summary');
  assert.match(await page.textContent('.master-original'), /La forma como campo de tensión activa/);
  step('a critique printed in Spanish: the translation, with the original one tap away');

  // From Foundations, and the real address Google reads.
  await page.goto(BASE + '#foundations');
  await page.click('a.featured-link[href="#featured"]');
  await page.waitForSelector('.featured-card');
  await page.goto(ROOT + '/featured/wilson-abreu');
  await page.waitForSelector('.featured-artist[data-featured="wilson-abreu"]');
  const missing = await page.goto(ROOT + '/featured/nobody-at-all');
  assert.equal(missing.status(), 404, 'an unknown name is a real “not found”');
  step('Foundations links here; /featured/<name> opens the page; an unknown name is a 404');

  // In Spanish on a phone.
  const es = watch(await (await browser.newContext({ ...require('playwright').devices['iPhone 13'], locale: 'es-ES', serviceWorkers: 'block' })).newPage());
  await es.goto(BASE + '#featured/wilson-abreu');
  await es.waitForSelector('.featured-artist[data-featured="wilson-abreu"]');
  assert.match(await es.textContent('.master-critique h2'), /La imagen como herida abierta/);
  assert.match(await es.textContent('.master-tr-note'), /Traducción del Museo Abreu\. El libro publica este texto en inglés\./);
  assert.equal(await es.isVisible('.master-original p'), false, 'the original is folded away');
  assert.ok(await es.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scrolling on a phone');
  await es.goto(ROOT + '/es/featured/roberto-herrera');
  await es.waitForSelector('.featured-artist[data-featured="roberto-herrera"]');
  assert.equal(await es.locator('.master-original').count(), 0, 'in Spanish it is the original');
  step('in Spanish on a phone: the translation, the original folded away, fits the screen, /es/ address works');

  assert.deepEqual(errors.filter((e) => !/status of 404/.test(e)), [], errors.join('\n'));
  await browser.close();
  console.log('All featured e2e checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
