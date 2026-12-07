// End-to-end test of movement pages against the stand-in backend: a moderator writes and publishes a
// founded movement, an artist tags their own work with it, and anyone can open its page, the
// classic styles' pages and the share page. Drafts stay hidden from members.
// Needs a running server (npm start) and Playwright:  node tests/e2e/movements.e2e.cjs [baseUrl]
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
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  await ctx.addInitScript(mock);
  const open = async (user) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const toastSays = (p, re) => p.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const upload = async (p, title) => {
    await p.goto(BASE + '#profile');
    await p.waitForSelector('#upload');
    await p.setInputFiles('#upload input[type=file]', PHOTO);
    await p.fill('#upload [name=title]', title);
    await p.fill('#upload [name=price]', '500');
    const before = await p.locator('#studio .work-row').count();
    await p.click('#upload-submit');
    await p.waitForFunction((n) => document.querySelectorAll('#studio .work-row').length > n, before);
  };

  // ——— An artist with a work ———
  const ana = await open('u-ana@example.com');
  await ana.goto(BASE + '#profile');
  await ana.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await ana.click('[data-act=set-role][data-v=artist]');
  await upload(ana, 'Harbour at Dawn');
  const work = await ana.evaluate(() => window.__mockdb.load().uploads.find((u) => u.title === 'Harbour at Dawn').id);
  // No published movements yet: nothing to choose on the work.
  await ana.goto(BASE + `#art/${work}`);
  await ana.waitForSelector('.artwork-page');
  await ana.waitForTimeout(300);
  assert.equal(await ana.locator('select[data-movement-for]').count(), 0, 'no menu before a movement is published');

  // ——— A moderator writes and publishes a movement ———
  const mod = await open('u-mod@example.com');
  await mod.goto(BASE + '#home');
  await mod.waitForSelector('.home');
  await mod.evaluate(() => { const d = window.__mockdb.load(); d.admins = ['u-mod@example.com']; window.__mockdb.save(d); });
  await mod.goto(BASE + '#admin');
  await mod.reload(); // moderator status is checked when the account loads
  await mod.waitForSelector('#movement-form');
  await mod.fill('#mv-name', 'Tide School');
  await mod.fill('#mv-slug', 'pop-art');
  await mod.click('[data-act=movement-save]');
  await mod.waitForFunction(() => /classic movement/.test(document.querySelector('#movement-form .form-error')?.textContent || ''));
  await mod.fill('#mv-slug', 'tide-school');
  await mod.fill('#mv-summary', 'Painters of the shoreline at first light.\n\nA second paragraph, written by the team.');
  await mod.fill('#mv-founder', 'm_u-ana@example.com');
  await mod.fill('#mv-year', '2026');
  await mod.check('#movement-form [name=published]');
  await mod.click('[data-act=movement-save]');
  await toastSays(mod, /Movement saved/);
  await mod.waitForFunction(() => /Tide School/.test(document.querySelector('.movements-admin .admin-list')?.textContent || ''));
  assert.equal(await mod.inputValue('#mv-name'), '', 'the form is ready for the next one');
  // A draft, not published.
  await mod.fill('#mv-name', 'Quiet Draft');
  await mod.fill('#mv-slug', 'quiet-draft');
  await mod.click('[data-act=movement-save]');
  await mod.waitForFunction(() => /Quiet Draft/.test(document.querySelector('.movements-admin .admin-list')?.textContent || ''));
  const d = await mod.evaluate(() => window.__mockdb.load());
  assert.deepEqual(d.movements.map((m) => [m.slug, m.published]), [['tide-school', true], ['quiet-draft', false]]);
  assert.deepEqual(d.audit.slice(0, 2).map((a) => a.action), ['movement.created', 'movement.created']);
  // Editing keeps the address.
  await mod.click('[data-act=movement-edit][data-id=tide-school]');
  assert.equal(await mod.inputValue('#mv-name'), 'Tide School');
  assert.equal(await mod.getAttribute('#mv-slug', 'readonly'), '');
  await mod.click('[data-act=movement-new]');
  assert.equal(await mod.inputValue('#mv-slug'), '');
  step('moderators write, publish and keep drafts of movements; classic addresses are reserved');

  // ——— The artist tags their work ———
  await ana.goto(BASE + `#art/${work}`);
  await ana.reload(); // the list of movements is fetched again on a new visit
  await ana.waitForSelector('select[data-movement-for]');
  assert.deepEqual(await ana.locator('select[data-movement-for] option').allTextContents(), ['No founded movement', 'Tide School'], 'drafts are not offered');
  await ana.selectOption('select[data-movement-for]', 'tide-school');
  await toastSays(ana, /Tagged with Tide School/);
  assert.deepEqual((await ana.evaluate(() => window.__mockdb.load().movementTags)).map((x) => [x.artwork_id, x.movement]), [[work, 'tide-school']]);
  await ana.waitForSelector('.movement-tag');
  step('an artist tags their own work with a published movement');

  // ——— Anyone sees it ———
  const cy = await open('u-cy@example.com');
  await cy.goto(BASE + `#art/${work}`);
  await cy.waitForSelector('.movement-tag');
  assert.equal(await cy.locator('select[data-movement-for]').count(), 0, 'only the artist can change it');
  await cy.click('.movement-tag');
  await cy.waitForFunction(() => location.hash === '#movement/tide-school');
  await cy.waitForSelector('.movement-page h1');
  assert.equal(await cy.textContent('.movement-page h1'), 'Tide School');
  assert.equal(await cy.locator('.movement-summary p').count(), 2, 'blank lines make paragraphs');
  assert.match(await cy.textContent('.movement-founder'), /Founded by/);
  assert.match(await cy.textContent('.movement-page .art-grid'), /Harbour at Dawn/);
  await cy.click('[data-act=share-movement]');
  await toastSays(cy, /Link copied/);
  assert.match(await cy.evaluate(() => navigator.clipboard.readText()), /\/movement\/tide-school$|#movement\/tide-school$/);
  await cy.click('.movement-founder [data-act=artist]');
  await cy.waitForFunction(() => location.hash.startsWith('#artist/m_u-ana'));
  step('a movement page shows its description, founder, works and a share link');

  await cy.goto(BASE + '#movements');
  await cy.waitForFunction(() => /Tide School/.test(document.querySelector('#movements-founded')?.textContent || ''));
  assert.doesNotMatch(await cy.textContent('#movements-founded'), /Quiet Draft/);
  assert.match(await cy.textContent('#movements-founded'), /1 work · 1 artist/);
  assert.equal(await cy.locator('#movements-classic .movement-card').count(), 10);
  await cy.goto(BASE + '#movement/quiet-draft');
  await cy.waitForFunction(() => /Movement not found/.test(document.querySelector('#view').textContent));
  step('the index lists published movements and the classic styles; drafts stay hidden');

  // ——— Classic styles ———
  const style = await cy.evaluate((id) => window.__mockdb.load().uploads.find((u) => u.id === id).style, work);
  await cy.goto(BASE + `#art/${work}`);
  await cy.click('.artwork-page .eyebrow-link');
  await cy.waitForSelector('.movement-page h1');
  assert.equal(await cy.textContent('.movement-page h1'), style);
  assert.match(await cy.textContent('.movement-page .art-grid'), /Harbour at Dawn/, 'member work first');
  await cy.goto(BASE + '#movement/pop-art');
  await cy.waitForFunction(() => document.querySelector('.movement-page h1')?.textContent === 'Pop Art');
  assert.match(await cy.textContent('.movement-summary'), /advertising, comics/);
  step('every classic style has its own page');

  // ——— Share page (no database locally: classic pages still render) ———
  const sp = await ctx.newPage();
  const res = await sp.goto(BASE + 'movement/pop-art');
  assert.equal(res.status(), 200);
  assert.match(await sp.content(), /<link rel="canonical" href="https:\/\/abremi\.app\/movement\/pop-art">/);
  await sp.close();
  step('movement share pages are served for link previews and search engines');

  // ——— Fits a phone ———
  await cy.setViewportSize({ width: 360, height: 780 });
  for (const h of ['#movements', '#movement/tide-school']) {
    await cy.goto(BASE + h);
    await cy.waitForSelector('.movements-page, .movement-page');
    await cy.waitForTimeout(150);
    assert.equal(await cy.evaluate(() => document.documentElement.scrollWidth), 360, h);
  }
  step('movement pages fit a phone');

  assert.deepEqual(errors, []);
  console.log('All movements e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
