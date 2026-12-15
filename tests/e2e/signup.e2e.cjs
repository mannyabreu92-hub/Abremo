// End-to-end test of "Make your profile" at sign-up (feature switch signup_profile, migration 0029).
// Needs a running server (npm start) and Playwright:  node tests/e2e/signup.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  // One browser profile, so the stand-in database (localStorage) is shared between the people below.
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, locale: 'es-DO' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const setDb = (fn, arg) => page.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const sheetOpen = () => page.evaluate(() => Boolean(document.querySelector('#profile-setup')) && !document.querySelector('#sheet').hidden);

  async function signIn(email) {
    await page.goto(BASE + '#profile');
    await page.waitForSelector('.account-card');
    if (await page.locator('[data-act=sign-out]').count()) {
      await page.click('[data-act=sign-out]');
      await page.waitForFunction(() => document.querySelector('#nav-profile')?.dataset.act === 'sign-in');
    }
    await page.click('[data-act=sign-in]');
    await page.fill('#auth-email', email);
    await page.click('[data-act=send-link]');
    await page.fill('#auth-code', '123456');
    await page.click('[data-act=verify-code]');
    await page.waitForFunction(() => document.querySelector('#nav-profile .avatar'));
    await page.waitForTimeout(400); // the account and switches finish loading
  }

  // Switch off (the default): a new member signs in exactly as before.
  await signIn('off@example.com');
  assert.equal(await sheetOpen(), false, 'switch off: no profile step');
  let p = Object.values((await db()).profiles).find((x) => x.id.includes('off@'));
  assert.match(p.name, /^Member [0-9A-F]{4}$/);
  step('switch off: sign-up is unchanged');

  // An admin turns it on from the Admin page.
  await setDb('d.admins = [...(d.admins || []), a]', p.id);
  await page.goto(BASE + '#admin');
  await page.reload(); // admin status is read when the account loads
  await page.waitForSelector('#admin-features');
  assert.match(await page.locator('#admin-features').textContent(), /Profile at sign-up · Off/);
  await page.click('#admin-features [data-act=feature-switch][data-v=signup_profile]');
  await page.waitForFunction(() => /Profile at sign-up · On/.test(document.querySelector('#admin-features')?.textContent || ''));
  assert.equal((await db()).features.signup_profile, true);
  step('an admin turns the switch on from Admin → New features');

  // A new member is asked right after signing in.
  await signIn('ana@example.com');
  await page.waitForFunction(() => document.querySelector('#profile-setup'));
  assert.equal(await page.locator('#setup-country').inputValue(), 'DO', 'country suggested from the browser');
  assert.equal(await page.locator('#profile-setup input[value=fan]').isChecked(), true);
  await page.click('[data-act=setup-save]');
  assert.match(await page.locator('#setup-error').textContent(), /Escribe tu nombre/, 'shown in the visitor’s language (es-DO)');
  await page.fill('#setup-name', 'Ana Ruiz');
  await page.click('.intent-card:has(input[value=artist])');
  await page.click('[data-act=setup-save]');
  await page.waitForFunction(() => location.hash === '#welcome');
  p = Object.values((await db()).profiles).find((x) => x.id.includes('ana@'));
  assert.deepEqual([p.name, p.country, p.role], ['Ana Ruiz', 'DO', 'artist']);
  step('a new member sets name, country and Artist, and lands on the artist checklist');

  // Asked once: after a reload, a member with a name isn't asked again.
  await page.goto(BASE + '#home');
  await page.reload();
  await page.waitForTimeout(800);
  assert.equal(await sheetOpen(), false);
  step('members who have a name are never asked again');

  // Skipping is remembered.
  await signIn('ben@example.com');
  await page.waitForFunction(() => document.querySelector('#profile-setup'));
  await page.click('[data-act=setup-skip]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  await page.reload();
  await page.waitForTimeout(800);
  assert.equal(await sheetOpen(), false);
  p = Object.values((await db()).profiles).find((x) => x.id.includes('ben@'));
  assert.deepEqual([p.role, /^Member /.test(p.name)], ['fan', true], 'skipping changes nothing');
  step('Skip for now closes it and it stays closed');

  // A fan choice keeps the person a fan, and saves name and country.
  await signIn('cy@example.com');
  await page.waitForFunction(() => document.querySelector('#profile-setup'));
  await page.fill('#setup-name', 'Cy Park');
  await page.selectOption('#setup-country', 'FR');
  await page.click('[data-act=setup-save]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  p = Object.values((await db()).profiles).find((x) => x.id.includes('cy@'));
  assert.deepEqual([p.name, p.country, p.role], ['Cy Park', 'FR', 'fan']);
  step('a fan saves name and country');

  // "Join Abremi" on the For artists page: after signing in the person is an artist on the welcome
  // checklist, and the profile step still asks for the name collectors will see (it used to close).
  await page.goto(BASE + '#profile');
  await page.waitForSelector('.account-card');
  await page.click('[data-act=sign-out]');
  await page.waitForFunction(() => document.querySelector('#nav-profile')?.dataset.act === 'sign-in');
  await page.goto(BASE + '#join');
  await page.click('.join-hero [data-act=join-artist]');
  await page.fill('#auth-email', 'eli@example.com');
  await page.click('[data-act=send-link]');
  await page.fill('#auth-code', '123456');
  await page.click('[data-act=verify-code]');
  await page.waitForFunction(() => location.hash === '#welcome');
  await page.waitForFunction(() => document.querySelector('#profile-setup') && !document.querySelector('#sheet').hidden);
  assert.ok(await page.locator('#profile-setup input[name=setup-role][value=artist]').isChecked(), 'Artist is already chosen');
  await page.fill('#setup-name', 'Eli Moreno');
  await page.click('[data-act=setup-save]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  await page.waitForSelector('.welcome-page .checklist');
  p = Object.values((await db()).profiles).find((x) => x.id.includes('eli@'));
  assert.deepEqual([p.name, p.role], ['Eli Moreno', 'artist']);
  step('joining as an artist asks for the name before the checklist');

  // The artist profile form shows the name and can change it; the artist page follows.
  await page.click('.check-step[data-step=bio] [data-act=edit-artist-profile]');
  await page.waitForSelector('#profile-name');
  assert.equal(await page.inputValue('#profile-name'), 'Eli Moreno');
  await page.fill('#profile-name', '');
  await page.click('[data-act=save-artist-profile]');
  await page.waitForFunction(() => { const e = document.querySelector('#profile-error'); return e && !e.hidden && e.textContent.trim(); });
  await page.fill('#profile-name', 'Eli M. Moreno');
  await page.click('[data-act=save-artist-profile]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  const d = await db();
  assert.equal(d.profiles[p.id].name, 'Eli M. Moreno');
  assert.equal(d.artists[`m_${p.id}`]?.name, 'Eli M. Moreno');
  step('the artist profile form edits the public name');

  // Turning it off restores today's behaviour for everyone.
  await setDb('d.features.signup_profile = false');
  await signIn('dan@example.com');
  assert.equal(await sheetOpen(), false);
  step('switching it off restores the old sign-up');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('signup e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
