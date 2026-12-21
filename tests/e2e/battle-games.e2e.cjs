// End-to-end test of the new ways to play Art Battle (switch battle_games, 0051). Switch off: the
// Battle page is unchanged. Switch on: Classic, Blind, Lightning round and "Which would you live
// with?". Every pick is saved as a normal vote. Lightning ignores a pick made before a short look.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const ME = 'u-bg@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), ME);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const myVotes = () => page.evaluate((me) => (window.__mockdb.load().votes || []).filter((v) => v.user_id === me).length, ME);
  const counted = async (n) => page.waitForFunction(([me, n]) => (window.__mockdb.load().votes || []).filter((v) => v.user_id === me).length === n, [ME, n]);

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate((me) => {
    const d = window.__mockdb.load();
    d.profiles[me] = { id: me, name: 'Bea Gray', country: 'US', role: 'fan', created_at: new Date(Date.now() - 864e6).toISOString() };
    window.__mockdb.save(d);
  }, ME);

  // ——— Switch off: unchanged ———
  await open('#battle');
  await page.waitForSelector('.arena .battle-card');
  assert.equal(await page.locator('.battle-games').count(), 0);
  assert.equal(await page.locator('.battle-card.is-blind').count(), 0);
  await page.locator('.vote-btn').first().click();
  await counted(1);
  step('switch off: no game picker; a vote counts as before');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), battle_games: true }; window.__mockdb.save(d); });
  await open('#battle');
  await page.waitForSelector('.battle-games');
  assert.deepEqual(await page.locator('.battle-game-tabs button').evaluateAll((b) => b.map((x) => x.dataset.v)), ['classic', 'blind', 'lightning', 'live']);
  assert.equal(await page.locator('.battle-game-tabs button.is-on').getAttribute('data-v'), 'classic');
  assert.equal(await page.locator('.battle-game-tabs .battle-today').count(), 1);
  assert.notEqual(await page.locator('.battle-game-tabs button:has(.battle-today)').getAttribute('data-v'), 'classic');
  step('switch on: Classic, Blind, Lightning, Live with; one is today’s game; Classic is the default');

  // ——— Blind ———
  await page.click('.battle-game-tabs [data-v="blind"]');
  await page.waitForSelector('.battle-card.is-blind');
  const captions = await page.locator('.battle-caption').allTextContents();
  assert.match(captions[0], /Work A/);
  assert.match(captions[1], /Work B/);
  assert.equal(await page.locator('.arena .elo').count(), 0, 'no ratings before the pick');
  await page.locator('.vote-btn').nth(1).click();
  await page.waitForSelector('.battle-card.is-won');
  assert.equal(await page.locator('.battle-card.is-blind').count(), 0, 'names show after the pick');
  assert.doesNotMatch((await page.locator('.battle-caption').allTextContents()).join(' '), /Work A|Work B/);
  await counted(2);
  step('Blind: no titles, names or ratings until the pick; then revealed; saved as a normal vote');

  // ——— Which would you live with? ———
  await page.click('.battle-game-tabs [data-v="live"]');
  await page.waitForSelector('.battle-game-tabs [data-v="live"].is-on');
  assert.equal((await page.locator('.battle-head .lede').textContent()).trim(), 'Which would you live with?');
  await page.waitForSelector('.vote-btn:not([disabled])');
  await page.locator('.vote-btn').first().click();
  await counted(3);
  step('Which would you live with?: the question changes; the pick is a normal vote');

  // ——— Lightning ———
  await page.click('.battle-game-tabs [data-v="lightning"]');
  await page.waitForSelector('.lightning-bar');
  assert.equal(await page.locator('.arena.is-looking').count(), 1, 'buttons wait for a short look');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  assert.equal(await myVotes(), 3, 'a pick before the look is not taken');
  assert.match(await page.locator('.lightning-bar').textContent(), /Pair 1 of 10/);
  for (let i = 0; i < 10; i++) {
    await page.waitForSelector('.arena:not(.is-looking) .vote-btn:not([disabled])', { timeout: 5000 });
    await page.locator('.vote-btn').nth(i % 2).click();
    await counted(4 + i);
  }
  await page.waitForSelector('.lightning-done');
  assert.match(await page.locator('.lightning-done h2').textContent(), /10 picks in \d+ seconds/);
  assert.match(await page.locator('.lightning-done').textContent(), /Every pick counted as a normal vote/);
  const gaps = await page.evaluate((me) => { const v = window.__mockdb.load().votes.filter((x) => x.user_id === me).slice(-10).map((x) => x.time); return v.slice(1).map((t, i) => t - v[i]); }, ME);
  assert.ok(gaps.every((g) => g >= 1000), `at least a second between picks (${gaps.join(', ')})`);
  step('Lightning: 10 pairs, each after a short look; summary; every pick saved, never faster than 1 a second');

  await page.click('.lightning-done [data-v="classic"]');
  await page.waitForSelector('.battle-game-tabs [data-v="classic"].is-on');
  assert.equal(await page.locator('.lightning-bar').count(), 0);
  step('back to Classic');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('battle-games e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
