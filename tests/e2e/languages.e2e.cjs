// End-to-end test of the five languages: the browser's language is picked up, the menu and footer
// switch it, the choice is remembered, and translated screens fit on a phone.
// Needs a running server (npm start) and Playwright:  node tests/e2e/languages.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');

const BASE = process.argv[2] || 'http://localhost:5173/';
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); return p; };
  const text = (p, sel) => p.locator(sel).first().textContent();

  // A Spanish browser opens in Spanish.
  const es = watch(await (await browser.newContext({ locale: 'es-ES', viewport: { width: 390, height: 844 } })).newPage());
  await es.goto(BASE + '#home');
  await es.waitForSelector('.hero-actions');
  assert.equal(await es.evaluate(() => document.documentElement.lang), 'es');
  assert.match(await text(es, '.hero-actions'), /Empieza a explorar/);
  assert.match(await text(es, '.tabbar'), /Descubrir.*Tienda.*Subastas.*Comunidad.*Yo/s);
  assert.equal(await es.evaluate(() => document.documentElement.scrollWidth), 390);
  step('the browser’s language is used on the first visit (Spanish)');

  // Switch to Chinese from the menu; it is remembered after a reload.
  assert.equal(await es.locator('#lang-code').textContent(), 'ES', 'the top bar shows the language');
  await es.click('#lang-btn');
  await es.waitForSelector('#lang-menu.open [data-v=zh]');
  await es.click('#lang-menu [data-v=zh]');
  await es.waitForFunction(() => document.documentElement.lang === 'zh-Hans');
  assert.match(await text(es, '.hero-actions'), /开始探索/);
  assert.match(await text(es, '.tabbar'), /发现/);
  assert.equal(await es.locator('#lang-code').textContent(), 'ZH');
  await es.reload();
  await es.waitForSelector('.hero-actions');
  assert.match(await text(es, '.hero-actions'), /开始探索/);
  assert.equal(await es.evaluate(() => document.documentElement.scrollWidth), 390);
  step('the globe button in the top bar switches language (Chinese), and the choice is remembered');

  // Discover and an artwork's details, in Chinese.
  await es.goto(BASE + '#discover');
  await es.waitForSelector('.discover-row .art-card');
  assert.match(await text(es, '.discover-head'), /各种风格的艺术/);
  assert.match(await text(es, '.discover-row-head'), /风格/);
  await es.locator('.discover-row .art-frame').first().click();
  await es.waitForSelector('.detail-grid');
  assert.match(await text(es, '.detail-grid'), /年份/);
  assert.equal(await es.evaluate(() => document.documentElement.scrollWidth), 390);
  step('Discover and artwork details are translated');

  // The artist page and the certificate checker, in French and Portuguese, from the footer.
  await es.keyboard.press('Escape');
  await es.goto(BASE + '#home');
  await es.waitForSelector('#footer-lang');
  await es.click('#footer-lang [data-v=fr]');
  await es.waitForFunction(() => document.documentElement.lang === 'fr');
  await es.goto(BASE + '#join');
  await es.waitForSelector('.join-page');
  assert.match(await text(es, '.join-page'), /Soyez découvert pour votre œuvre/);
  await es.goto(BASE + '#home');
  await es.waitForSelector('#footer-lang');
  await es.click('#footer-lang [data-v=pt]');
  await es.waitForFunction(() => document.documentElement.lang === 'pt');
  await es.goto(BASE + '#certificate');
  await es.waitForSelector('.certificate-check');
  assert.match(await text(es, '.certificate-check'), /Verifique um certificado/);
  assert.equal(await es.evaluate(() => document.documentElement.scrollWidth), 390);
  step('the footer switches language (French, Portuguese): #join and certificates are translated');

  // Arena, Rankings, Collections and Profile, still in Portuguese.
  await es.goto(BASE + '#battle');
  await es.waitForSelector('.battle-head');
  assert.match(await text(es, '.battle-head'), /Duelo de Arte.*Seus votos/s);
  await es.click('.arena-tabs [data-v=competitions]');
  await es.waitForSelector('.arena-view');
  assert.match(await text(es, '.arena-view'), /Arena de Artistas.*Competições/s);
  await es.goto(BASE + '#charts');
  await es.waitForSelector('.rank-head');
  assert.match(await text(es, '.charts'), /Rankings.*Global.*Países.*Melhores obras do mundo/s);
  await es.goto(BASE + '#collections');
  await es.waitForSelector('.collector-head');
  assert.match(await text(es, '.collections'), /Influência cultural.*Minhas coleções/s);
  await es.goto(BASE + '#profile');
  await es.waitForSelector('.profile-hero');
  assert.match(await text(es, '.profile'), /Pontuação de gosto.*Conquistas.*Selos/s);
  assert.equal(await es.evaluate(() => document.documentElement.scrollWidth), 390);
  step('Arena, Rankings, Collections and Profile are translated (Portuguese)');

  // Back to English.
  await es.goto(BASE + '#home');
  await es.waitForSelector('#footer-lang');
  await es.click('#footer-lang [data-v=en]');
  await es.waitForFunction(() => document.documentElement.lang === 'en');
  assert.match(await text(es, '.hero-actions'), /Start Exploring/);
  step('back to English');

  // The top bar (search, bell, Sign in, language, menu) fits on small phones, signed in or out.
  for (const [width, user] of [[390, null], [360, null], [320, null], [390, 'u-cy@example.com']]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    await ctx.addInitScript(mock);
    if (user) await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    await ctx.addInitScript(() => localStorage.setItem('abremi:lang', 'fr'));
    const p = watch(await ctx.newPage());
    await p.goto(BASE + '#charts');
    await p.waitForSelector('#lang-btn');
    await p.waitForTimeout(800);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, `no sideways scroll at ${width}px (${user ? 'signed in' : 'signed out'})`);
    assert.ok(await p.locator('#lang-btn').isVisible(), 'the language button is always there');
    await ctx.close();
  }
  step('the top bar with the language button fits on phones from 320px, signed in or out');

  assert.deepEqual(errors, []);
  console.log('All language e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
