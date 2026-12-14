// End-to-end test of Discover against the stand-in backend: many styles at once (no swipe deck),
// a "Featured on Abremi" row from the team's picks, and a clearly labelled row for artists on a
// paid plan. Both come from the server; a plan never changes the other rows.
// Needs a running server (npm start) and Playwright:  node tests/e2e/discover.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(mock);
  const open = async (user, viewport) => {
    const p = await ctx.newPage();
    if (viewport) await p.setViewportSize(viewport);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    if (user) await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const artistWithWork = async (user, title) => {
    const p = await open(user);
    await p.goto(BASE + '#profile');
    await p.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
    await p.click('[data-act=set-role][data-v=artist]');
    await p.waitForSelector('#upload');
    await p.setInputFiles('#upload input[type=file]', PHOTO);
    await p.fill('#upload [name=title]', title);
    await p.fill('#upload [name=price]', '500');
    await p.click('#upload-submit');
    await p.waitForSelector('#studio .work-row');
    return p;
  };

  const ana = await artistWithWork('u-ana@example.com', 'Paid Harbour');
  const ben = await artistWithWork('u-ben@example.com', 'Chosen Dunes');
  await artistWithWork('u-cleo@example.com', 'Plain Meadow');
  // The server's records: Ana holds Pro (granted), and the team picked Ben as a founding artist.
  await ana.evaluate(() => {
    const d = window.__mockdb.load();
    (d.subs ||= {})['u-ana@example.com'] = { plan: 'pro', status: 'active', source: 'grant', ends_at: new Date(Date.now() + 30 * 864e5).toISOString() };
    d.founding = [{ artist_id: 'm_u-ben@example.com', since: new Date().toISOString() }];
    window.__mockdb.save(d);
  });

  // ——— A guest sees many styles at once ———
  const guest = await open(null);
  await guest.goto(BASE + '#discover');
  await guest.waitForSelector('.discover-row[data-row^=style-] .art-card');
  assert.equal(await guest.locator('.swipe-card, .deck-actions').count(), 0, 'no swipe deck');
  assert.ok(await guest.locator('.discover-row[data-row^=style-]').count() >= 2, 'several style rows at once');
  assert.match(await guest.locator('.discover-head').textContent(), /Art in every style/);
  step('Discover shows many style rows at once, with no swipe deck');

  // ——— The team's picks and the paid row, both from the server, both labelled ———
  await guest.waitForSelector('.discover-row[data-row=featured]');
  const featured = await guest.locator('.discover-row[data-row=featured]').textContent();
  assert.match(featured, /Featured on Abremi.*Picked by our team\. It doesn’t affect rankings\..*Chosen Dunes/s);
  assert.doesNotMatch(featured, /Paid Harbour|Plain Meadow/);
  await guest.waitForSelector('.discover-row[data-row=subscribers]');
  const paid = await guest.locator('.discover-row[data-row=subscribers]').textContent();
  assert.match(paid, /From Pro and Elite artists.*Paid plan.*never changes the other rows or the rankings.*Paid Harbour/s);
  assert.doesNotMatch(paid, /Chosen Dunes|Plain Meadow/, 'only artists on a paid plan');
  assert.equal(await guest.locator('.discover-paid-tag').count(), 1, 'the paid label sits on that row only');
  step('Featured (chosen by the team) and the paid-plan row are separate and clearly labelled');

  // ——— The paid row lists only plan holders the server reports; hiding the badge removes it ———
  await ben.goto(BASE + '#discover');
  await ben.reload();
  await ben.waitForSelector('.discover-row[data-row=subscribers]');
  assert.doesNotMatch(await ben.locator('.discover-row[data-row=subscribers]').textContent(), /Chosen Dunes/);
  await ana.evaluate(() => { const d = window.__mockdb.load(); d.profiles['u-ana@example.com'].show_plan_badge = false; window.__mockdb.save(d); });
  await guest.reload();
  await guest.waitForSelector('.discover-row[data-row^=style-] .art-card');
  await guest.waitForSelector('.discover-row[data-row=featured]');
  assert.equal(await guest.locator('.discover-row[data-row=subscribers]').count(), 0, 'an artist who hides their badge isn’t in the paid row');
  step('the paid row follows the server (and the artist’s choice to hide their badge)');

  // ——— Admire and save from a row ———
  const cy = await open('u-cy@example.com');
  await cy.goto(BASE + '#discover');
  const like = cy.locator('.discover .art-card .quick-btn[data-v=like]:not(.is-on)').first();
  await like.waitFor();
  const id = await like.getAttribute('data-id');
  // Rows can appear above while the page loads, so click this exact work, not "the first one".
  await cy.locator(`.discover .quick-btn[data-v=like][data-id="${id}"]`).first().click();
  await cy.waitForFunction((w) => [...document.querySelectorAll(`.quick-btn[data-v=like][data-id="${w}"]`)].every((b) => b.classList.contains('is-on')), id);
  await cy.waitForTimeout(600);
  assert.ok((await cy.evaluate(() => window.__mockdb.load().reactions)).some((r) => r.artwork_id === id && r.user_id === 'u-cy@example.com'));
  await cy.locator('.discover-row .art-frame').first().click();
  await cy.waitForSelector('#sheet.open .detail-grid');
  step('admire right from a row (saved to the account); tap a work for its details');

  // ——— Filters, more styles, phones ———
  await guest.click('.pill-row .chip[data-v=photography]');
  await guest.waitForSelector('.pill-row .chip.is-on[data-v=photography]');
  const metas = await guest.locator('.discover-row .art-card').evaluateAll((cards) => cards.map((c) => c.dataset.category));
  assert.ok(metas.every((m) => m === 'photography'), 'the medium filter applies to every row');
  await guest.click('.pill-row .chip[data-v=""]');
  if (await guest.locator('[data-act=discover-more]').count()) {
    const before = await guest.locator('.discover-row[data-row^=style-]').count();
    await guest.click('[data-act=discover-more]');
    await guest.waitForFunction((n) => document.querySelectorAll('.discover-row[data-row^=style-]').length > n, before);
  }
  const phone = await open(null, { width: 360, height: 780 });
  await phone.goto(BASE + '#discover');
  await phone.waitForSelector('.discover-row .art-card');
  await phone.waitForTimeout(300);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 360, 'fits a 360px phone; rows scroll sideways');
  step('medium filter, more styles, and it fits a phone');

  assert.deepEqual(errors, []);
  console.log('All Discover e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
