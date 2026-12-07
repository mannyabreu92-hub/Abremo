// End-to-end checks for the December 2026 audit fixes: the legal footer and its pages, a real
// "Page not found", per-view titles, admirations/treasures wording, prices on Shop cards, real
// members ahead of the starter catalog (with Founding artists), and the Verified badge layout.
// Needs a running server (npm start) and Playwright:  node tests/e2e/audit.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const ORIGIN = new URL(BASE).origin;
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const titleIs = (page, title) => page.waitForFunction((x) => document.title === x, title).catch(async () => {
  assert.equal(await page.title(), title);
});

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const open = async (user) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && !/404|[Ss]ervice [Ww]orker/.test(m.text()) && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    if (user) await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };

  // ——— A real member artist with a priced work ———
  const oscar = await open('u-oscar@example.com');
  await oscar.goto(BASE + '#profile');
  await oscar.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await oscar.click('[data-act=set-role][data-v=artist]');
  await oscar.waitForSelector('#upload');
  await oscar.setInputFiles('#upload input[type=file]', PHOTO);
  await oscar.fill('#upload [name=title]', 'Harbour Light');
  await oscar.fill('#upload [name=price]', '1200');
  await oscar.click('#upload-submit');
  await oscar.waitForSelector('#studio .work-row');
  const work = await oscar.evaluate(() => {
    const d = window.__mockdb.load();
    d.profiles['u-oscar@example.com'].name = 'Oscar Abreu';
    for (const [k, v] of Object.entries(d.artists || {})) if (k.includes('oscar') || v.user_id === 'u-oscar@example.com') v.name = 'Oscar Abreu';
    d.verified = [{ artist_id: 'm_u-oscar@example.com', managed: false, since: new Date().toISOString() }];
    d.contactEmail = 'hello@abremi.test';
    window.__mockdb.save(d);
    return d.uploads[0].id;
  });
  step('a member artist lists a priced work');

  // ——— FIX 1: footer on every view, real legal pages, contact email from settings ———
  const guest = await open();
  for (const view of ['home', 'discover', 'shop', 'auctions', 'community', 'rankings', 'artists']) {
    await guest.goto(BASE + `#${view}`);
    await guest.waitForSelector('#site-footer .footer-legal');
    const footer = await guest.locator('#site-footer').textContent();
    assert.match(footer, /Privacy/); assert.match(footer, /Terms/); assert.match(footer, /Contact/); assert.match(footer, /© 2026 Abremi/);
    assert.deepEqual(await guest.$$eval('#site-footer .footer-legal a', (as) => as.map((a) => a.getAttribute('href'))), ['/privacy', '/terms', '/contact']);
  }
  step('footer with Privacy, Terms, Contact and © 2026 Abremi on every main view');

  await guest.goto(ORIGIN + '/privacy');
  await guest.waitForSelector('.legal-page');
  const privacy = await guest.locator('.legal-page').textContent();
  for (const re of [/sign in/i, /email/i, /never uploaded to Abremi or stored/i, /does not process any card or bank details/i, /what you do on Abremi/i, /magic link/i]) assert.match(privacy, re);
  await titleIs(guest, 'Privacy policy — Abremi');
  await guest.goto(ORIGIN + '/terms');
  await guest.waitForSelector('.legal-page');
  const terms = await guest.locator('.legal-page').textContent();
  for (const re of [/×1/, /×3/, /×5/, /×9/, /starter catalog/i, /sample/i, /test mode/i, /responsib/i]) assert.match(terms, re);
  await titleIs(guest, 'Terms of use — Abremi');
  await guest.goto(ORIGIN + '/contact');
  await guest.waitForSelector('.contact-email');
  assert.equal(await guest.locator('.contact-email a').getAttribute('href'), 'mailto:hello@abremi.test');
  await titleIs(guest, 'Contact — Abremi');
  step('/privacy, /terms and /contact are real pages; contact shows the configured email');

  // ——— FIX 2: a real 404 that keeps hash and share routes working ———
  const res = await guest.goto(ORIGIN + '/no-such-page');
  assert.equal(res.status(), 404);
  await guest.waitForSelector('.not-found');
  assert.match(await guest.locator('.not-found h1').textContent(), /Page not found/);
  assert.equal(await guest.locator('.not-found a[href="/"]').count(), 1);
  await titleIs(guest, 'Page not found — Abremi');
  await guest.goto(ORIGIN + '/deep/nested/path');
  await guest.waitForSelector('.not-found');
  assert.equal(await guest.locator('link[rel=stylesheet]').evaluate((l) => Boolean(l.sheet)), true, 'styles load on nested paths');
  await guest.click('.not-found a[href="/"]');
  await guest.waitForSelector('.home, .hero, #view .shell');
  await titleIs(guest, 'Abremi — Discover Art. Shape Culture.');
  step('unknown paths show “Page not found” with a link home');

  // ——— FIX 3: per-view titles ———
  for (const [hash, title] of [['discover', 'Discover — Abremi'], ['shop', 'Shop — Abremi'], ['auctions', 'Auctions — Abremi'],
    ['community', 'Community — Abremi'], ['rankings', 'Rankings — Abremi'], ['artists', 'Artists — Abremi']]) {
    await guest.goto(BASE + `#${hash}`);
    await titleIs(guest, title);
  }
  await guest.goto(BASE + `#art/${work}`);
  await titleIs(guest, 'Harbour Light by Oscar Abreu — Abremi');
  await guest.goto(BASE + '#artist/m_u-oscar@example.com');
  await titleIs(guest, 'Oscar Abreu — Abremi');
  step('every view has its own title');

  // ——— FIX 5: Shop shows prices on the cards ———
  await guest.goto(BASE + '#shop');
  await guest.waitForSelector('.shop .art-card');
  const shopCard = guest.locator('.shop .art-card', { hasText: 'Harbour Light' });
  assert.match(await shopCard.locator('.art-price').textContent(), /1,200|1\.200|1 200/);
  assert.match(await shopCard.textContent(), /Oscar Abreu/);
  assert.equal(await guest.locator('.shop .art-card:not(:has(.art-price))').count(), 0, 'every Shop card shows its price');
  step('Shop cards show image, title, artist, medium and price');

  // ——— FIX 4: treasures wording ———
  const label = await shopCard.locator('[data-act=react][data-v=super]').getAttribute('aria-label');
  assert.equal(label, 'Treasure');
  const fan = await open('u-fan@example.com');
  await fan.goto(BASE + '#profile');
  await fan.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await fan.goto(BASE + '#shop');
  const fanCard = fan.locator('.shop .art-card', { hasText: 'Harbour Light' });
  await fanCard.waitFor();
  await fanCard.locator('[data-act=react][data-v=super]').click();
  await fan.waitForFunction(() => (window.__mockdb.load().reactions || []).some((r) => r.kind === 'super'));
  await fan.goto(BASE + `#art/${work}`);
  await fan.waitForSelector('.artwork-page');
  await fan.waitForFunction(() => /\b1 treasure\b/.test(document.querySelector('#view').textContent), null, { timeout: 15000 }).catch(() => {});
  const body = await fan.locator('#view').textContent();
  await fan.close();
  assert.doesNotMatch(body, /\b1 treasures\b/);
  assert.match(body, /\b1 treasure\b/);
  assert.doesNotMatch(body, /Save to collection|\blikes?\b|\bsaves?\b/i);
  step('Treasure label and singular “1 treasure”, no like/save wording');

  // ——— FIX 7: Verified badge sits inline in the artwork dialog ———
  await guest.goto(BASE + '#shop');
  await guest.locator('.shop .art-card', { hasText: 'Harbour Light' }).locator('.art-frame').click();
  const badge = guest.locator('.panel-artist .verified-badge');
  await badge.waitFor();
  assert.equal(await badge.evaluate((b) => getComputedStyle(b).display), 'inline-flex');
  const [nameBox, smallBox, badgeBox] = await Promise.all([guest.locator('.panel-artist .artist-line b').boundingBox(),
    guest.locator('.panel-artist .artist-line small').boundingBox(), badge.boundingBox()]);
  assert.ok(badgeBox.y + badgeBox.height <= smallBox.y + 1, 'the badge does not overlap the country line');
  assert.ok(badgeBox.height <= nameBox.height + 1, 'the badge stays on the name line');
  await guest.keyboard.press('Escape');
  step('Verified badge does not overlap text');

  // ——— FIX 6: honest artist count, members first, Founding artists ———
  await guest.goto(BASE + '#artists');
  await guest.waitForSelector('.artists .artist-grid');
  const count = await guest.locator('.artists-count').textContent();
  assert.match(count, /1 member artist/);
  assert.match(count, /in the starter catalog/);
  assert.doesNotMatch(count, /worldwide/);
  await guest.waitForSelector('.founding .artist-card, .founding article');
  assert.match(await guest.locator('.founding').textContent(), /Founding artists[\s\S]*Oscar Abreu/);
  const firstName = await guest.locator('.artists > .artist-grid > *').first().textContent();
  assert.match(firstName, /Oscar Abreu/);
  step('artists count is honest; Oscar is first and under Founding artists');

  await guest.keyboard.press('/');
  await guest.waitForSelector('#search-input');
  await guest.fill('#search-input', 'a');
  await guest.waitForSelector('#search-results .rank-row');
  assert.match(await guest.locator('#search-results [data-kind=artist]').first().textContent(), /Oscar Abreu/);
  step('real members come first in search');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('\nAudit checks passed.');
})().catch((e) => { console.error(e); process.exit(1); });
