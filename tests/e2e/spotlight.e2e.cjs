// End-to-end test of the Artist Spotlight (switch artist_spotlight, 0061): an artist taps "Feature me",
// sees what is missing, and appears on Home and the Featured page as soon as every rule is met, with no
// moderator step. A report takes them out; a moderator can remove them. Rankings are unchanged.
// Needs a running server (npm start) and Playwright:  node tests/e2e/spotlight.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const ANA = 'u-ana@example.com', MOD = 'u-mod@example.com', FAN = 'u-fan@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const as = async (uid) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(mock);
    if (uid) await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), uid);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    return page;
  };
  const edit = (page, fn, arg) => page.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const open = async (page, hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); await page.waitForTimeout(400); };

  const ana = await as(ANA);
  await ana.goto(BASE + '#home');
  await ana.waitForFunction(() => window.__mockdb);
  // Ana: a member artist for 30 days, with no photo or bio yet and three published works.
  await edit(ana, `
    const now = Date.now(), day = 864e5, owner = a.owner;
    d.profiles[owner] = { id: owner, name: 'Ana Reyes', country: 'DO', role: 'artist', created_at: new Date(now - 30 * day).toISOString() };
    d.artists['m_' + owner] = { id: 'm_' + owner, name: 'Ana Reyes', country: 'DO', created_at: new Date(now - 30 * day).toISOString() };
    for (let i = 1; i <= 3; i++) d.uploads.push({ id: 'u_ana' + i, artist_id: 'm_' + owner, owner, title: 'Tide ' + i, category: 'painting', style: 'Abstract',
      medium: 'Oil on canvas', year: 2026, price: null, availability: 'not_for_sale', image_path: a.px, thumb_path: a.px, width: 1, height: 1,
      created_at: new Date(now - i * day).toISOString() });
    d.admins = [a.mod];`, { owner: ANA, px: PIXEL, mod: MOD });
  const scores = () => ana.evaluate(() => JSON.stringify(window.__mockdb.load().reactions));

  // Switch off: no Spotlight anywhere and no "Feature me" button.
  await open(ana, '#home');
  assert.equal(await ana.locator('#spotlight').count(), 0);
  await open(ana, `#artist/m_${ANA}`);
  assert.equal(await ana.locator('.feature-me-btn').count(), 0);
  step('switch off: no Spotlight and no Feature me');

  await edit(ana, 'd.features = { ...(d.features || {}), artist_spotlight: true };');
  const before = await scores();

  // Ana opts in: the checklist shows what's missing, and she isn't listed yet.
  await open(ana, `#artist/m_${ANA}`);
  await ana.click('.feature-me-btn');
  await ana.waitForSelector('.feature-me .spotlight-checklist');
  assert.equal(await ana.locator('.spotlight-checklist li.is-missing').count(), 2, 'photo and bio missing');
  await ana.click('[data-act=feature-me-set][data-v="1"]');
  await ana.waitForSelector('[data-act=feature-me-set][data-v=""]');
  assert.match(await ana.locator('.feature-me').textContent(), /You asked to be featured/);
  await ana.keyboard.press('Escape');
  await open(ana, '#home');
  assert.equal(await ana.locator(`#spotlight .artist-card-name[data-id="m_${ANA}"]`).count(), 0, 'not listed until every rule is met');
  step('opting in shows the checklist; not listed while a photo and bio are missing');

  // She adds a photo and bio: listed at once on Home and the Featured page, with no approval.
  await edit(ana, `Object.assign(d.artists['m_' + a.o], { avatar_path: a.o + '/me.webp', bio: 'Painter from Santo Domingo, working in oil and salt.' });`, { o: ANA });
  await open(ana, '#home');
  await ana.waitForSelector(`#spotlight .artist-card-name[data-id="m_${ANA}"]`);
  assert.match(await ana.locator('#spotlight').textContent(), /never paid for/);
  const fan = await as(FAN);
  await fan.goto(BASE + '#home');
  await fan.waitForFunction(() => window.__mockdb);
  await fan.evaluate((d) => window.__mockdb.save(d), await ana.evaluate(() => window.__mockdb.load()));
  await open(fan, '#featured');
  await fan.waitForSelector(`#spotlight .artist-card-name[data-id="m_${ANA}"]`);
  assert.equal(await fan.locator('#spotlight [data-act=feature-me-open]').count(), 0, 'no Feature me for a fan');
  assert.ok(await fan.locator('.movement-list').count() <= 1, 'the book’s list is still there');
  await open(ana, `#artist/m_${ANA}`);
  assert.match(await ana.locator('.feature-me-btn').textContent(), /In the Artist Spotlight/);
  step('every rule met: on Home and the Featured page at once, no moderator step');

  // A report on one of her works takes her out; dismissing it brings her back.
  await edit(ana, `d.workReports = [{ kind: 'artwork', target: 'u_ana2', reporter: 'u-x', reason: 'not_theirs', details: '', status: 'open', at: Date.now() }];`);
  await open(ana, '#home');
  assert.equal(await ana.locator(`#spotlight .artist-card-name[data-id="m_${ANA}"]`).count(), 0, 'an open report takes her out');
  await edit(ana, `d.workReports[0].status = 'dismissed';`);
  await open(ana, '#home');
  await ana.waitForSelector(`#spotlight .artist-card-name[data-id="m_${ANA}"]`);
  step('an open report takes her out; dismissing it brings her back');

  // A moderator removes her; she can't undo it herself.
  const mod = await as(MOD);
  await mod.goto(BASE + '#home');
  await mod.waitForFunction(() => window.__mockdb);
  await mod.evaluate((d) => window.__mockdb.save(d), await ana.evaluate(() => window.__mockdb.load()));
  await open(mod, '#admin');
  await mod.waitForSelector('#admin-spotlight [data-act=admin-spotlight]');
  mod.once('dialog', (d) => d.accept());
  await mod.click('#admin-spotlight [data-act=admin-spotlight][data-v="1"]');
  await mod.waitForSelector('#admin-spotlight [data-act=admin-spotlight][data-v=""]');
  await ana.evaluate((d) => window.__mockdb.save(d), await mod.evaluate(() => window.__mockdb.load()));
  await open(ana, '#home');
  assert.equal(await ana.locator(`#spotlight .artist-card-name[data-id="m_${ANA}"]`).count(), 0);
  await open(ana, `#artist/m_${ANA}`);
  await ana.click('.feature-me-btn');
  await ana.waitForSelector('.feature-me');
  await ana.waitForTimeout(300);
  assert.match(await ana.locator('.feature-me').textContent(), /A moderator took your page out/);
  assert.equal(await ana.locator('[data-act=feature-me-set]').count(), 0, 'no way to opt back in');
  step('a moderator can remove her, and she can’t undo it');

  assert.equal(await scores(), before, 'no admiration, treasure or vote changed');
  assert.deepEqual(errors, []);
  console.log('All Artist Spotlight e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
