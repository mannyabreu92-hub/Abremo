// End-to-end test of new-artist onboarding against the stand-in backend: a moderator copies an
// invite link, a newcomer opens it (the code is filled in), signs in and is set up as an artist,
// then works through a checklist that ticks itself from their real account.
// Needs a running server (npm start) and Playwright:  node tests/e2e/onboarding.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const toastSays = (page, re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast').textContent), re.source);
const countIs = (page, re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('.checklist-count')?.textContent || ''), re.source);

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
    p.on('dialog', (d) => d.accept());
    if (user) await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };

  // ——— A moderator copies an invite link ———
  const mod = await open('u-mod@example.com');
  await mod.goto(BASE + '#home');
  await mod.waitForFunction(() => window.__mockdb);
  await mod.evaluate(() => {
    const d = window.__mockdb.load();
    d.admins = ['u-mod@example.com'];
    (d.settings ||= {}).invite_required = true;
    d.invites = [{ code: 'PAINTER234', max_uses: 5, uses: 0, expires_at: null, note: 'Lisbon artists', revoked: false, created_at: new Date().toISOString() }];
    window.__mockdb.save(d);
  });
  await mod.goto(BASE + '#admin');
  await mod.reload();
  await mod.waitForSelector('[data-act=invite-link][data-v=PAINTER234]');
  await mod.click('[data-act=invite-link][data-v=PAINTER234]');
  await mod.waitForFunction(() => /Invite link copied|#join\/PAINTER234/.test(document.querySelector('#toast').textContent));
  step('a moderator copies a ready-made invite link');

  // ——— The newcomer opens it: the code is filled in, and signing in sets them up as an artist ———
  const eve = await open(null);
  await eve.goto(BASE + '#join/painter234');
  await eve.waitForSelector('.invite-banner');
  assert.match(await eve.locator('.invite-banner').textContent(), /You’re invited to Abremi.*PAINTER234/s);
  await eve.click('.join-hero [data-act=join-artist]');
  await eve.waitForSelector('#auth-invite');
  assert.equal(await eve.locator('#auth-invite').inputValue(), 'PAINTER234', 'the code from the link is filled in');
  await eve.fill('#auth-email', 'eve@example.com');
  await eve.click('[data-act=send-link]');
  await eve.waitForSelector('#auth-code');
  await eve.fill('#auth-code', '123456');
  await eve.click('[data-act=verify-code]');
  await eve.waitForFunction(() => location.hash === '#welcome');
  await eve.waitForSelector('.welcome-page .checklist');
  await countIs(eve, /1 of 7 done/);
  assert.match(await eve.locator('.welcome-page').textContent(), /Set up your artist page/);
  await eve.waitForFunction(() => window.__mockdb.load().profiles['u-eve@example.com']?.role === 'artist');
  assert.equal((await eve.evaluate(() => window.__mockdb.load().invites[0].uses)), 1);
  step('the invite link fills in the code; after signing in they are an artist and see the checklist');

  // ——— Steps tick themselves from the account ———
  assert.ok(await eve.locator('.check-step.is-next[data-step=portrait]').count(), 'the next step is highlighted');
  await eve.click('.check-step[data-step=bio] [data-act=edit-artist-profile]');
  await eve.waitForSelector('#profile-bio');
  await eve.fill('#profile-bio', 'Painter in Lisbon, working in oil on linen.');
  await eve.fill('#profile-instagram', '@eve.paints');
  await eve.fill('#profile-name', 'Eve Costa'); // the name collectors see is required
  await eve.click('[data-act=save-artist-profile]');
  await toastSays(eve, /artist profile is updated/);
  await countIs(eve, /3 of 7 done/);
  assert.ok(await eve.locator('.check-step.is-done[data-step=bio]').count());
  assert.ok(await eve.locator('.check-step.is-done[data-step=links]').count());

  await eve.click('.check-step[data-step=first-work] a[href="#profile/upload"]');
  await eve.waitForSelector('#upload');
  await eve.waitForFunction(() => { const r = document.querySelector('#upload').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  await eve.setInputFiles('#upload input[type=file]', PHOTO);
  await eve.fill('#upload [name=title]', 'Morning Tide');
  await eve.fill('#upload [name=price]', '700');
  await eve.click('#upload-submit');
  await eve.waitForSelector('#studio .work-row');
  await eve.goto(BASE + '#welcome');
  await eve.waitForSelector('.check-step.is-done[data-step=first-work]');
  await countIs(eve, /4 of 7 done/);
  assert.equal(await eve.locator('.check-step.is-done[data-step=three-works]').count(), 0, 'three works needs three');
  step('steps are ticked by real account data: bio, links and a first work');

  // ——— The Profile card, and hiding it ———
  await eve.goto(BASE + '#profile');
  await eve.waitForSelector('.checklist.is-compact');
  assert.match(await eve.locator('.checklist.is-compact').textContent(), /4 of 7 done.*Add a portrait/s);
  await eve.click('[data-act=checklist-hide]');
  await eve.waitForSelector('.checklist.is-compact', { state: 'detached' });
  assert.equal(await eve.locator('.profile-setup-link a[href="#welcome"]').count(), 1, 'the steps stay one tap away');
  step('Profile shows the next step until it’s hidden; the full list stays one tap away');

  // ——— Signed-in members become artists in one tap from #join ———
  const fan = await open('u-fan@example.com');
  await fan.goto(BASE + '#join');
  await fan.waitForSelector('.join-hero [data-act=join-artist]');
  await fan.click('.join-hero [data-act=join-artist]');
  await fan.waitForFunction(() => location.hash === '#welcome');
  await countIs(fan, /1 of 7 done/);
  const phone = await open('u-fan@example.com', { width: 360, height: 780 });
  await phone.goto(BASE + '#welcome');
  await phone.waitForSelector('.check-step');
  await phone.waitForTimeout(300);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 360, 'fits a 360px phone');
  step('a signed-in member becomes an artist in one tap; the checklist fits a phone');

  // ——— The email's button: opening the page alone never signs in (mail scanners open links too) ———
  const fresh = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await fresh.addInitScript(mock);
  const linked = await fresh.newPage();
  linked.on('pageerror', (e) => errors.push(e.message));
  await linked.goto(BASE + '#signin?t=goodhash0000');
  await linked.waitForSelector('[data-act=confirm-link]');
  assert.equal(await linked.evaluate(() => location.hash), '#home', 'the one-time hash leaves the address at once');
  assert.equal(await linked.evaluate(() => sessionStorage.getItem('mockcloud-session') || localStorage.getItem('mockcloud-session')), null, 'not signed in until the tap');
  await linked.click('[data-act=confirm-link]');
  await linked.waitForFunction(() => document.querySelector('#nav-profile .avatar') && document.querySelector('#sheet').hidden);
  await linked.evaluate(() => localStorage.removeItem('mockcloud-session'));
  const stale = await fresh.newPage();
  await stale.goto(BASE + '#signin?t=usedhash1234');
  await stale.click('[data-act=confirm-link]');
  await stale.waitForSelector('#auth-email');
  assert.match(await stale.locator('.form-error').textContent(), /expired/);
  step('the email button opens Abremi and signs in only on the person’s tap; a used link asks for a new email');

  assert.deepEqual(errors, []);
  console.log('All onboarding e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
