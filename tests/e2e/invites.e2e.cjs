// End-to-end test of Invite friends (switch invite_friends, 0052). Switch off: no card, invite links open
// the home page. Switch on: the Me page shows your link and a count; a newcomer who opens the link
// and then signs in is counted once for the friend who shared it. Never who: only a number.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const ME = 'u-ivy@example.com', NEW = 'u-newcomer@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x) => { window.__copied = x; } }, configurable: true });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const as = async (who) => page.evaluate((u) => { if (u) sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); else sessionStorage.removeItem('mockcloud-session'); }, who);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate(([me]) => {
    const d = window.__mockdb.load();
    d.profiles[me] = { id: me, name: 'Ivy Stone', country: 'US', role: 'fan', created_at: new Date(Date.now() - 90 * 864e5).toISOString() };
    window.__mockdb.save(d);
  }, [ME]);
  await as(ME);

  // ——— Switch off ———
  await open('#profile');
  await page.waitForSelector('.profile-hero');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.invite-card').count(), 0);
  await open('#invite/ab12cd34');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.invite-landing').count(), 0, 'switch off: the home page instead');
  await page.evaluate(() => localStorage.removeItem('abremi:invite'));
  step('switch off: no invite card; an invite link opens the home page');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), invite_friends: true }; window.__mockdb.save(d); });

  // ——— Your link ———
  await open('#profile');
  await page.waitForSelector('.invite-card #invite-link');
  const link = await page.inputValue('#invite-link');
  assert.match(link, /#invite\/[a-z0-9]{8}$/);
  assert.match(await page.locator('.invite-count').textContent(), /No one has joined/);
  await page.click('[data-act="friend-copy"]');
  await page.waitForFunction((l) => window.__copied === l, link);
  step('switch on: the Me page shows your link; Copy link copies it; nobody joined yet');

  // ——— A newcomer opens the link ———
  await as(null);
  await page.goto(link); await page.reload();
  await page.waitForSelector('.invite-landing');
  assert.match(await page.locator('.invite-landing h1').textContent(), /A friend invited you to Abremi/);
  assert.equal(await page.locator('.invite-landing [data-act="sign-in"]').count(), 1);
  assert.doesNotMatch(await page.locator('.invite-landing').textContent(), /Ivy/, 'the inviter is not named');
  step('the invite page: join free or look around first');

  // ——— …and signs up ———
  await as(NEW);
  await open('#discover');
  await page.waitForFunction(() => (window.__mockdb.load().friendJoins || []).length === 1);
  assert.equal(await page.evaluate(() => localStorage.getItem('abremi:invite')), null, 'used once');
  // Opening the link again (or another member's) never counts twice.
  await page.goto(link); await page.reload();
  await page.waitForSelector('.invite-landing');
  assert.match(await page.locator('.invite-landing').textContent(), /already a member/);
  await open('#discover');
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => window.__mockdb.load().friendJoins.length), 1);
  step('the newcomer is counted once after signing in');

  // ——— The inviter sees the count ———
  await as(ME);
  await open('#profile');
  await page.waitForSelector('.invite-card .invite-count');
  assert.match(await page.locator('.invite-count').textContent(), /1 person joined with your link/);
  assert.doesNotMatch(await page.locator('.invite-card').textContent(), /newcomer/i, 'never who');
  step('the inviter sees "1 person joined", never who');

  // ——— Your own link never counts for you ———
  await page.goto(link); await page.reload();
  await open('#discover');
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => window.__mockdb.load().friendJoins.length), 1);
  step('your own link never counts');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('invites e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
