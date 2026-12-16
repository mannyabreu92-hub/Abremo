// End-to-end test of the paid tiers (0036, behind the paid_tiers switch) against the stand-in backend:
// with the switch off the site is as before; with it on, a Free member discovers, admires, treasures and
// follows with no walls; paid tools show a wall naming the tier; the backend itself refuses them;
// a downgrade keeps every work (unlisted, not deleted) and a re-upgrade lists them again.
// Needs a running server (npm start) and Playwright:  node tests/e2e/tiers.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const textOf = (page, sel) => page.locator(sel).first().textContent();

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    return p;
  };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(mock);
  const open = async (user) => {
    const p = watch(await ctx.newPage());
    if (user) await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const signedIn = (p) => p.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  const db = (p) => p.evaluate(() => window.__mockdb.load());
  const edit = (p, fn, arg) => p.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const setTiers = (p, on) => edit(p, 'd.features = { ...(d.features || {}), paid_tiers: a };', on);
  const asAdmin = (p, method, ...args) => p.evaluate(async ([m, a]) => { const c = await window.__abremiCloud(); return c[m](...a); }, [method, args]);
  // Tabs share the mock's localStorage, but another tab sees a write a moment later: wait until this
  // tab sees the plan change before reading it here.
  const sees = (p, uid, hasPlan) => p.waitForFunction(([u, h]) => Boolean(JSON.parse(localStorage.getItem('mockcloud') || '{}').subs?.[u]) === h, [uid, hasPlan]);
  const publish = async (p, title) => {
    await p.goto(BASE + '#profile');
    await p.waitForSelector('#upload');
    await p.setInputFiles('#upload input[type=file]', PHOTO);
    await p.fill('#upload [name=title]', title);
    await p.fill('#upload [name=price]', '900');
    await p.click('#upload-submit');
  };

  // ——— Set up: a moderator, an artist (Tia) with 10 listed works, a collector (Kai) ———
  const mod = await open('u-mod@example.com');
  await mod.goto(BASE + '#profile');
  await signedIn(mod);
  await edit(mod, `d.admins = ['u-mod@example.com']; const old = new Date(Date.now() - 30 * 864e5).toISOString();
    for (const [id, name] of [['u-tia@example.com', 'Tia Ruiz'], ['u-kai@example.com', 'Kai Mori']]) d.profiles[id] = { id, name, country: 'US', role: 'fan', created_at: old, public_leaderboards: true };`);
  const tia = await open('u-tia@example.com');
  await tia.goto(BASE + '#profile');
  await signedIn(tia);
  await tia.click('[data-act=set-role][data-v=artist]');
  await publish(tia, 'Harbour');
  await tia.waitForSelector('#studio .work-row');
  await edit(tia, `const first = d.uploads.find((u) => u.owner === 'u-tia@example.com');
    for (let i = 1; i < 10; i++) d.uploads.push({ ...first, id: 'u_tia' + i, title: 'Study ' + i, created_at: new Date(Date.parse(first.created_at) - i * 864e5).toISOString() });
    d.uploads.push({ ...first, id: 'u_tia_drop', title: 'Night Tide', created_at: new Date().toISOString(), drop_id: 'drop-tia', release_at: new Date(Date.now() + 2 * 36e5).toISOString() });
    (d.drops ||= []).push({ id: 'drop-tia', owner: 'u-tia@example.com', artist_id: 'm_u-tia@example.com', title: 'Night Tide', description: '', release_at: new Date(Date.now() + 2 * 36e5).toISOString(), created_at: new Date().toISOString() });`);
  // the drop's work is the 11th: keep Tia at 10 listed by hiding Study 9 for now (as a moderator would)
  await edit(tia, `d.uploads.find((u) => u.id === 'u_tia9').hidden = true;`);
  const kai = await open('u-kai@example.com');
  await kai.goto(BASE + '#profile');
  await signedIn(kai);

  // ——— Switch off: the site is exactly as before ———
  await kai.goto(BASE + '#plans');
  await kai.waitForSelector('.plans-page');
  assert.equal(await kai.locator('.tier-grid').count(), 0);
  assert.match(await textOf(kai, '.plans-page'), /Price to be announced/);
  await tia.goto(BASE + '#studio');
  await tia.waitForSelector('#view .shell');
  await tia.waitForFunction(() => !document.querySelector('.skeleton, .loading-skeleton'));
  assert.equal(await tia.locator('.plan-wall').count(), 0, 'no walls with the switch off');
  await kai.goto(BASE + '#drop/drop-tia');
  await kai.waitForSelector('.drop-page');
  assert.equal(await kai.locator('[data-act=drop-early]').count(), 0);
  step('switch off: Plans, Studio and drops are as before');

  // ——— Switch on ———
  await setTiers(mod, true);
  for (const p of [kai, tia]) await p.reload(); // switches are read when the app loads

  // A Free member discovers, admires, treasures and follows with zero walls.
  await kai.goto(BASE + '#explore');
  await kai.waitForSelector('.art-grid .quick-btn[data-v=like]');
  const firstId = await kai.locator('.art-grid .quick-btn[data-v=like]').first().getAttribute('data-id');
  await kai.locator(`.art-grid .quick-btn[data-v=like][data-id="${firstId}"]`).first().click();
  const secondId = await kai.locator('.art-grid .quick-btn[data-v=super]').nth(1).getAttribute('data-id');
  await kai.locator(`.art-grid .quick-btn[data-v=super][data-id="${secondId}"]`).first().click();
  await kai.goto(BASE + '#artist/m_u-tia@example.com');
  await kai.waitForSelector('.artist-header [data-act=follow]');
  await kai.click('.artist-header [data-act=follow]');
  await kai.waitForTimeout(400);
  for (const route of ['#home', '#battle', '#rankings', '#explore']) {
    await kai.goto(BASE + route);
    await kai.waitForSelector('#view .shell, #view section, #view .hero');
    await kai.waitForTimeout(150);
    assert.equal(await kai.locator('.plan-wall').count(), 0, `no wall on ${route}`);
  }
  let d = await db(kai);
  assert.ok(d.reactions.some((r) => r.user_id === 'u-kai@example.com' && r.kind === 'like'));
  assert.ok(d.reactions.some((r) => r.user_id === 'u-kai@example.com' && r.kind === 'super'));
  assert.ok(d.follows.some((f) => f.user_id === 'u-kai@example.com'));
  step('Free: discover, admire, treasure and follow with no paywall');

  // The pricing page: exactly what each tier includes, honest prices, no invented claims.
  await kai.goto(BASE + '#plans');
  await kai.waitForSelector('.tier-grid');
  assert.equal(await kai.locator('.tier-card').count(), 3);
  const pricing = await textOf(kai, '.tiers-page');
  for (const re of [/\$0/, /\$12/, /\$39/, /Cancel anytime/, /never deletes anything/, /Coming next \(not included yet\)/, /rate will be announced before it applies/, /Standard commission on sales: 20%/])
    assert.match(pricing, re);
  assert.doesNotMatch(pricing, /\bwas \$|save \d+%|members (have|joined)|\d[\d,]* (members|artists) /i, 'no fake discounts or member counts');
  assert.match(await textOf(kai, '.tier-card.is-on'), /Free/);
  assert.equal(await kai.locator('[data-act=plan-checkout]').count(), 0, 'billing stays off: nothing to buy');
  step('pricing page: $0 / $12 / $39, what each includes, cancel anytime, no invented claims');

  // Walls: early access (collector), collections (collector), analytics and listings (artist).
  await kai.goto(BASE + '#drop/drop-tia');
  await kai.waitForSelector('.drop-page [data-act=drop-early]');
  await kai.click('[data-act=drop-early]');
  await kai.waitForSelector('#sheet .plan-wall[data-wall=early_access][data-tier=pro]');
  assert.match(await textOf(kai, '#sheet .plan-wall'), /Included with Pro[\s\S]*Early access to drops[\s\S]*\$12/);
  await kai.click('#sheet [data-act=close-sheet-go]');
  await kai.waitForSelector('.tier-grid');
  await edit(kai, `d.collections = [1, 2, 3].map((n) => ({ id: 'kc' + n, owner_id: 'u-kai@example.com', name: 'Mine ' + n, description: null, is_private: true, created_at: new Date().toISOString() }));`);
  await kai.goto(BASE + '#collections');
  await kai.waitForSelector('[data-act=new-collection]');
  await kai.locator('[data-act=new-collection]').first().click();
  await kai.waitForSelector('#collection-name');
  await kai.fill('#collection-name', 'Fourth');
  await kai.click('[data-act=collection-create]');
  await kai.waitForSelector('#sheet .plan-wall[data-wall=collections][data-tier=pro]');
  step('Free collector: early access and a 4th collection show a wall naming Pro');

  await tia.goto(BASE + '#studio');
  await tia.reload();
  await tia.waitForSelector('.plan-wall-inline[data-wall=analytics][data-tier=pro]');
  assert.match(await textOf(tia, '.plan-wall-inline'), /Included with Pro[\s\S]*Studio analytics[\s\S]*See plans/);
  await publish(tia, 'Eleventh');
  await tia.waitForSelector('#sheet .plan-wall[data-wall=listings][data-tier=pro]');
  assert.equal((await db(tia)).uploads.filter((u) => u.title === 'Eleventh').length, 0);
  step('Free artist: analytics and an 11th listing show a wall naming Pro');

  // The backend refuses on its own (what a direct API call gets).
  const refused = await tia.evaluate(async () => {
    const c = await window.__abremiCloud();
    const out = {};
    for (const [k, fn] of Object.entries({ analytics: () => c.studio(30), auctions: () => c.createAuction({ artworkId: 'u_tia1', startCents: 10000, endsAt: new Date(Date.now() + 864e5).toISOString() }),
      drops: () => c.createDrop({ title: 'Later', releaseAt: new Date(Date.now() + 864e5).toISOString(), artworkIds: ['u_tia1'] }), early_access: () => c.earlyAccessWorks() })) {
      try { await fn(); out[k] = 'allowed'; } catch (e) { out[k] = e.planRequired ? `${e.planRequired.tier}:${e.planRequired.feature}` : e.message; }
    }
    return out;
  });
  assert.deepEqual(refused, { analytics: 'pro:analytics', auctions: 'pro:auctions', drops: 'pro:drops', early_access: 'pro:early_access' });
  step('the backend itself refuses Free calls to Pro features');

  // ——— Pro, then a downgrade: nothing deleted; re-upgrade restores ———
  const until = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  await asAdmin(mod, 'grantPlan', 'u-tia@example.com', 'pro', until, 'e2e');
  await sees(tia, 'u-tia@example.com', true);
  await tia.goto(BASE + '#studio');
  await tia.reload();
  await tia.waitForFunction(() => document.querySelector('#view .shell') && !document.querySelector('.plan-wall'));
  await publish(tia, 'Eleventh');
  await tia.waitForFunction(() => JSON.parse(localStorage.getItem('mockcloud')).uploads.some((u) => u.title === 'Eleventh'));
  await asAdmin(mod, 'revokePlan', 'u-tia@example.com');
  await sees(tia, 'u-tia@example.com', false);
  d = await db(tia);
  const mine = d.uploads.filter((u) => u.owner === 'u-tia@example.com');
  assert.equal(mine.length, 12, 'every work is kept');
  assert.equal(mine.filter((u) => !u.hidden).length, 10, 'ten stay listed');
  const kept = mine.filter((u) => u.plan_unlisted).map((u) => u.title);
  assert.equal(kept.length, 1);
  await tia.goto(BASE + '#plans');
  await tia.reload();
  await tia.waitForSelector('#tier-usage .tier-unlisted [data-act=tier-relist]');
  assert.match(await textOf(tia, '#tier-usage'), /Listed works: 10 of 10[\s\S]*Kept but not listed \(1\)/);
  await tia.click('#tier-usage [data-act=tier-relist]');
  await tia.waitForSelector('#sheet .plan-wall[data-wall=listings]');
  await asAdmin(mod, 'grantPlan', 'u-tia@example.com', 'pro', until, 'back');
  await sees(tia, 'u-tia@example.com', true);
  d = await db(tia);
  assert.equal(d.uploads.filter((u) => u.owner === 'u-tia@example.com' && u.plan_unlisted).length, 0);
  assert.equal(d.uploads.filter((u) => u.owner === 'u-tia@example.com' && !u.hidden).length, 11, 'all listed again (the moderated one stays hidden)');
  step('Pro → Free keeps every work (unlisted, not deleted); re-upgrade lists them again');

  // ——— Instant email alerts: offered to everyone, included with Pro ———
  await kai.goto(BASE + '#profile/alerts');
  await kai.reload();
  await kai.waitForSelector('#alerts-card input[data-alert=instant_email]:not([disabled])');
  assert.equal(await kai.locator('#alerts-card input[data-alert=instant_email]:checked').count(), 0, 'off unless you turn it on');
  await kai.click('#alerts-card input[data-alert=instant_email]');
  await kai.waitForSelector('#sheet .plan-wall[data-wall=instant_alerts]');
  assert.match(await textOf(kai, '#sheet .plan-wall'), /Pro/);
  assert.ok(!(await db(kai)).alertSettings?.['u-kai@example.com']?.instant_email, 'Free cannot turn it on');
  await kai.keyboard.press('Escape');
  await asAdmin(mod, 'grantPlan', 'u-kai@example.com', 'pro', until, 'e2e');
  await sees(kai, 'u-kai@example.com', true);
  await kai.reload();
  await kai.waitForSelector('#alerts-card input[data-alert=instant_email]:not([disabled])');
  await kai.click('#alerts-card input[data-alert=instant_email]');
  await kai.waitForFunction(() => JSON.parse(localStorage.getItem('mockcloud')).alertSettings?.['u-kai@example.com']?.instant_email === true);
  await asAdmin(mod, 'revokePlan', 'u-kai@example.com');
  step('instant email alerts: Free gets the Pro wall, Pro can turn them on; in-app alerts stay free');

  // ——— Switch off again: as before ———
  await setTiers(mod, false);
  await kai.goto(BASE + '#plans');
  await kai.reload();
  await kai.waitForSelector('.plans-page');
  assert.equal(await kai.locator('.tier-grid').count(), 0);
  step('switch off: Plans page as before');

  const phone = watch(await ctx.newPage());
  await phone.setViewportSize({ width: 390, height: 844 });
  await setTiers(mod, true);
  await phone.goto(BASE + '#plans');
  await phone.waitForSelector('.tier-grid');
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 390, 'no sideways scroll on a phone');
  await setTiers(mod, false);
  step('pricing page fits a phone');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('tiers e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
