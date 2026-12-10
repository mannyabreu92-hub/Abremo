// End-to-end test of Foundations: the masters of Dominican art (#foundations, #master/SLUG).
// Editorial pages with the book's critiques, credited and disclosed, and sourced facts. Never ranked,
// priced or sold. Needs a running server (npm start) and Playwright:  node tests/e2e/foundations.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/[Ss]ervice [Ww]orker/.test(m.text()) && errors.push(m.text())); return p; };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const page = watch(await ctx.newPage());

  // Reached from the Artists page.
  await page.goto(BASE + '#artists');
  await page.click('#view a[href="#foundations"]');
  await page.waitForSelector('.foundations-page');
  assert.equal(await page.locator('.master-card').count(), 15);
  assert.match(await page.textContent('.foundations-page'), /never ranked, and nothing here is for sale/);
  assert.match(await page.textContent('.foundations-credit'), /From Top 100 Artists: ART GABANGI 2026, by Oscar Abreu\. Used with the author’s permission\./);
  assert.match(await page.textContent('.foundations-credit'), /relative of Abremi’s founder/);
  assert.equal(await page.locator('.foundations-coming').count(), 0, 'all 15 masters are published');
  assert.ok(await page.locator('a[href="#master/fernando-pena-defillo"]').count(), 'the last master in the book is listed');
  assert.equal(await page.title(), 'Masters of Dominican art — Abremi');
  step('the Artists page links to Foundations: 15 masters, credited, disclosed, not for sale');

  await page.click('a[href="#master/clara-ledesma"]');
  await page.waitForSelector('.master-page[data-master="clara-ledesma"]');
  assert.equal(await page.title(), 'Clara Ledesma — Abremi');
  assert.match(await page.textContent('.master-dates'), /1924–1999 · Born in Santiago de los Caballeros/);
  assert.match(await page.textContent('.master-critique'), /opened Dominican painting toward the symbolic and the poetic/);
  assert.match(await page.textContent('.master-closing'), /She does not define\.\s*She evokes\./);
  const links = await page.$$eval('.fact-list a', (as) => as.map((a) => ({ href: a.href, target: a.target })));
  assert.ok(links.length >= 3 && links.every((l) => l.href.startsWith('https://') && l.target === '_blank'), 'every fact links its source');
  assert.equal(await page.locator('.master-page .price, .master-page [data-act*=buy], .master-page [data-act*=cart], .master-page [data-act=react]').count(), 0, 'nothing to buy or rank');
  step('a master’s page: dates, the book’s critique, sourced facts, nothing to buy or rank');

  // Where the book and the sources differ, the page says so.
  await page.goto(BASE + '#master/ada-balcacer');
  await page.waitForSelector('.master-page[data-master="ada-balcacer"]');
  assert.match(await page.textContent('.master-dates'), /1930–2025/);
  assert.match(await page.textContent('.master-page'), /The book lists her as living; she died in Miami on 25 December 2025/);
  await page.click('.master-nav a:has-text("Cándido Bidó")');
  await page.waitForSelector('.master-page[data-master="candido-bido"]');
  assert.match(await page.textContent('.master-closing'), /He does not illustrate the Dominican\.\s*He encodes it\./);
  await page.goto(BASE + '#master/gilberto-hernandez-ortega');
  await page.waitForSelector('.master-page[data-master="gilberto-hernandez-ortega"]');
  assert.match(await page.textContent('.master-page'), /The book gives 1926/);
  step('date corrections are shown, with the reason; previous/next moves between masters');

  // The museum founded by the book's author: sourced facts, an honest empty list, the relationship disclosed.
  await page.goto(BASE + '#foundations');
  await page.click('a.museum-card');
  await page.waitForSelector('.museum-page');
  assert.equal(await page.title(), 'Museo Abreu — Abremi');
  assert.match(await page.textContent('.museum-page'), /Bávaro, Punta Cana/);
  assert.ok((await page.locator('.museum-page .fact-list a[target=_blank]').count()) >= 3, 'museum facts link their sources');
  assert.match(await page.textContent('.museum-page'), /Only works the museum confirms are shown/);
  assert.equal(await page.getAttribute('.museum-page a[href="https://museo-abreu.vercel.app/"]', 'target'), '_blank');
  assert.match(await page.textContent('.museum-page'), /About the founder[\s\S]*1994 in Chicago/);
  assert.equal(await page.locator('.museum-links a[target=_blank]').count(), 5);
  assert.match(await page.textContent('.museum-page'), /founded by Oscar Abreu, the author of the book and a relative of Abremi’s founder/);
  assert.equal(await page.locator('.master-held').count(), 0);
  step('Museo Abreu: sourced facts, only confirmed works, relationship disclosed');

  // The real address opens the same page in the app for people.
  await page.goto(BASE.replace(/\/$/, '') + '/master/ivan-tovar');
  await page.waitForSelector('.master-page[data-master="ivan-tovar"]');
  step('the real address /master/ivan-tovar opens that master in the app');

  await page.goto(BASE + '#master/nobody');
  await page.waitForSelector('.empty-state, .empty');
  assert.match(await page.textContent('#view'), /Master not found/);
  step('an unknown master shows “Master not found”');

  // Spanish: the interface is translated, and the book's text is the museum's Spanish translation, with the original one tap away.
  const es = watch(await (await browser.newContext({ locale: 'es-ES', viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage());
  await es.goto(BASE + '#master/jaime-colson');
  await es.waitForSelector('.master-page');
  assert.match(await es.textContent('.master-page .eyebrow'), /Fundamentos · Maestro dominicano/);
  assert.match(await es.textContent('.master-critique h2'), /La forma como disciplina/);
  assert.match(await es.textContent('.master-closing'), /No expresa\.\s*Organiza\./);
  assert.equal(await es.getAttribute('.master-critique', 'lang'), 'es');
  assert.match(await es.textContent('.master-tr-note'), /Traducción del Museo Abreu\. El libro está escrito en inglés\./);
  assert.equal(await es.locator('.foundations-credit').filter({ hasText: 'inglés original' }).count(), 0, 'no “shown in English” note when translated');
  assert.equal(await es.isVisible('.master-original p'), false, 'the original is folded away');
  await es.click('.master-original summary');
  assert.match(await es.textContent('.master-original'), /Leer el original en inglés[\s\S]*He does not express\./);
  assert.ok(await es.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scrolling on a phone');
  await es.goto(BASE + '#foundations');
  await es.waitForSelector('.foundations-page');
  assert.match(await es.textContent('.master-card[href="#master/ivan-tovar"]'), /El inconsciente como sistema/);
  await es.click('#menu-btn');
  assert.ok(await es.locator('#menu a[href="#foundations"]').isVisible());
  // The Spanish address Google reads.
  await es.goto(BASE.replace(/\/$/, '') + '/es/master/ivan-tovar');
  await es.waitForSelector('.master-page[data-master="ivan-tovar"]');
  assert.match(await es.textContent('.master-closing'), /Construye lo invisible/);
  step('in Spanish on a phone: the museum’s translation, the original one tap away, in the menu, fits the screen, /es/ address works');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('All Foundations e2e checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
