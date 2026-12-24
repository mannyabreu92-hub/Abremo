// End-to-end test of Exhibitions (switch curated_shows, 0056). Switch off: no row, no pages.
// Switch on: a moderator puts a show together on the Admin page (title, introduction, works in
// order, publish); a member finds it on Discover and walks through it (buttons, arrow keys),
// from the opening wall to the closing wall. Drafts stay hidden from members.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const member = await ctx.newPage();
  member.on('pageerror', (e) => errors.push(e.message));
  const text = (page, sel) => page.locator(sel).first().textContent();

  await member.goto(BASE + '#discover');
  await member.waitForFunction(() => window.__mockdb);
  await member.evaluate((pixel) => {
    const d = window.__mockdb.load();
    const iso = (ago) => new Date(Date.now() - ago * 864e5).toISOString();
    d.profiles['cs-ana'] = { id: 'cs-ana', name: 'Ana Vidal', country: 'DO', role: 'artist', created_at: iso(100) };
    d.artists['m_cs-ana'] = { id: 'm_cs-ana', name: 'Ana Vidal', country: 'DO', created_at: iso(100) };
    const work = (id, title, ago) => ({ id, artist_id: 'm_cs-ana', owner: 'cs-ana', title, category: 'oil', style: 'Abstract', medium: 'Oil on canvas',
      year: 2026, availability: 'not_for_sale', image_path: pixel, thumb_path: pixel, width: 3, height: 4, created_at: iso(ago) });
    d.uploads.push(work('u_cs1', 'Harbor Light', 3), work('u_cs2', 'Salt Wind', 2), work('u_cs3', 'Low Tide', 1));
    d.admins = ['u-boss@example.com'];
    window.__mockdb.save(d);
  }, PIXEL);

  await member.goto(BASE + '#shows'); await member.reload();
  await member.waitForSelector('#view > *');
  assert.equal(await member.locator('.shows-page').count(), 0, 'switch off: no Exhibitions page');
  await member.goto(BASE + '#discover');
  await member.waitForSelector('.discover');
  assert.equal(await member.locator('.discover-shows').count(), 0);
  step('switch off: no Exhibitions row or page');

  await member.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), curated_shows: true }; window.__mockdb.save(d); });

  // ——— The moderator makes a show ———
  const boss = await ctx.newPage();
  boss.on('pageerror', (e) => errors.push(e.message));
  await boss.addInitScript(() => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: 'u-boss@example.com', email: 'boss@example.com' })));
  await boss.goto(BASE + '#admin');
  await boss.waitForSelector('#admin-shows #show-form');
  await boss.click('[data-act="show-save"]');
  await boss.waitForSelector('#show-form .form-error');
  assert.match(await text(boss, '#show-form .form-error'), /title/);
  await boss.fill('#show-title', 'Coastlines');
  await boss.fill('#show-intro', 'Three works about the sea.');
  for (const q of ['Low Tide', 'Harbor Light', 'Salt Wind']) {
    await boss.fill('#show-search', q);
    await boss.locator('#show-results .show-result:not(.is-on)').first().click();
    await boss.waitForFunction((n) => document.querySelectorAll('.show-pick-row').length === n, ['Low Tide', 'Harbor Light', 'Salt Wind'].indexOf(q) + 1);
  }
  assert.equal(await boss.inputValue('#show-title'), 'Coastlines', 'what was typed survives adding works');
  // Order: Low Tide, Harbor Light, Salt Wind → move Harbor Light to the top.
  await boss.click('.show-pick-row >> nth=1 >> [data-act="show-move"][data-dir="-1"]');
  await boss.waitForFunction(() => document.querySelector('.show-pick-row')?.textContent.includes('Harbor Light'));
  await boss.check('#show-form [name="published"]');
  await boss.click('[data-act="show-save"]');
  await boss.waitForSelector('.show-admin-row');
  assert.match(await text(boss, '.show-admin-row'), /Coastlines.*Published.*3 works/s);
  // A draft too: members must not see it.
  await boss.fill('#show-title', 'Secret plans');
  await boss.fill('#show-search', 'Salt');
  await boss.locator('#show-results .show-result').first().click();
  await boss.waitForSelector('.show-pick-row');
  await boss.click('[data-act="show-save"]');
  await boss.waitForFunction(() => document.querySelectorAll('.show-admin-row').length === 2);
  const saved = await boss.evaluate(() => window.__mockdb.load().curatedShows.find((s) => s.title === 'Coastlines').artwork_ids);
  assert.deepEqual(saved, ['u_cs1', 'u_cs3', 'u_cs2']);
  step('a moderator makes a show: checks, search and add, reorder, publish; and a draft');

  // ——— A member walks through it ———
  await member.goto(BASE + '#discover'); await member.reload();
  await member.waitForSelector('.discover-shows .show-card');
  assert.deepEqual((await member.locator('.discover-shows .show-card-title').allTextContents()), ['Coastlines'], 'drafts stay hidden');
  await member.click('.discover-shows .show-card');
  await member.waitForFunction(() => location.hash.startsWith('#show/'));
  await member.waitForSelector('.show-title-wall');
  assert.match(await text(member, '.show-title-wall'), /Coastlines.*Three works about the sea\..*3 works/s);
  await member.click('[data-act="show-step"]');
  await member.waitForSelector('.show-work');
  assert.equal(await text(member, '.show-work .art-title'), 'Harbor Light');
  assert.equal((await text(member, '.show-count')).trim(), '1 of 3');
  await member.keyboard.press('ArrowRight');
  await member.waitForFunction(() => document.querySelector('.show-work .art-title')?.textContent === 'Low Tide');
  await member.keyboard.press('ArrowLeft');
  await member.waitForFunction(() => document.querySelector('.show-work .art-title')?.textContent === 'Harbor Light');
  await member.keyboard.press('ArrowRight'); await member.keyboard.press('ArrowRight'); await member.keyboard.press('ArrowRight');
  await member.waitForSelector('.show-room[data-step="4"]');
  assert.match(await text(member, '.show-title-wall'), /End of the exhibition/);
  await member.keyboard.press('ArrowRight');
  assert.equal(await member.locator('.show-room').getAttribute('data-step'), '4', 'stops at the end');
  await member.click('[data-act="show-restart"]');
  await member.waitForSelector('.show-room[data-step="0"]');
  step('a member walks through it: opening wall, works in order (buttons and arrows), closing wall');

  await member.click('.show-leave');
  await member.waitForSelector('.shows-page .show-card');
  assert.equal(await member.locator('.shows-page .show-card').count(), 1);
  const draftId = await member.evaluate(() => window.__mockdb.load().curatedShows.find((s) => !s.published).id);
  await member.goto(BASE + `#show/${draftId}`);
  await member.waitForSelector('#view > *');
  assert.equal(await member.locator('.show-room').count(), 0, 'a draft’s link shows nothing to members');
  step('the Exhibitions page lists published shows only; a draft’s link opens nothing');

  // The moderator deletes the show; it's gone for members.
  boss.on('dialog', (d) => d.accept());
  await boss.click('.show-admin-row:has-text("Coastlines") [data-act="show-delete"]');
  await boss.waitForFunction(() => document.querySelectorAll('.show-admin-row').length === 1);
  await member.goto(BASE + '#discover'); await member.reload();
  await member.waitForSelector('.discover');
  await member.waitForTimeout(300);
  assert.equal(await member.locator('.discover-shows').count(), 0);
  step('deleting a show removes it');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('curated-shows e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
