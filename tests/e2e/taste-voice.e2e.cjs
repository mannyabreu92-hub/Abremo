// End-to-end test of "The Taste Map talks back" (switch taste_voice, migration 0047).
// Switch off: Find your taste is exactly as before. Switch on: after the 10th pick, one sentence with
// the real counts from the picks, then a test pair (one with the value, one without); the test pick
// saves like any pick; the card closes; guests are offered "Keep your Taste Map", members aren't.
// Needs a running server (npm start) and Playwright:  node tests/e2e/taste-voice.e2e.cjs [baseUrl]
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
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const setFeatures = async (features) => {
    await page.waitForFunction(() => window.__mockdb);
    await page.evaluate((f) => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), ...f }; window.__mockdb.save(d); }, features);
  };
  const guest = () => page.evaluate(() => JSON.parse(localStorage.getItem('abremi:taste-guest') || '[]'));
  const open = async () => { await page.goto(BASE + '#taste'); await page.reload(); await page.waitForSelector('.taste-pair'); await page.waitForTimeout(200); };

  // 10 known picks from the real catalog: medium A always over medium B, same movement on both sides
  // (so movement says nothing), each pair from different artists.
  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  const plan = await page.evaluate(async () => {
    const { buildSeedWorld, categoryById } = await import('/src/core/seed.js');
    const works = buildSeedWorld().artworks;
    const groups = {};
    for (const w of works) (groups[`${w.style}|${w.category}`] ||= []).push(w);
    for (const [key, list] of Object.entries(groups)) {
      const [style, catA] = key.split('|');
      if (list.length < 10) continue;
      const other = Object.entries(groups).find(([k, l]) => k.startsWith(style + '|') && k !== key && l.length >= 10);
      if (!other) continue;
      const B = other[1];
      const picks = [];
      for (let i = 0; i < 10; i++) {
        const a = list[i];
        const b = B.find((w) => w.artistId !== a.artistId && !picks.some((p) => p.loser === w.id)) ;
        picks.push({ id: `g${i}`, winner: a.id, loser: b.id, at: Date.now() - i * 1000 });
      }
      const cats = Object.fromEntries(works.map((w) => [w.id, w.category]));
      return { picks, value: catA, label: categoryById[catA].label, cats };
    }
    return null;
  });
  assert.ok(plan, 'the catalog has two mediums in one movement with 10 works each');
  await setFeatures({ discovery_loop: true, taste_map: true });
  await page.evaluate((p) => localStorage.setItem('abremi:taste-guest', JSON.stringify(p)), plan.picks);

  // Switch off: nothing new.
  await open();
  assert.equal(await page.locator('.taste-voice').count(), 0);
  step('taste_voice off: after 10 picks the page is exactly as before (no card)');

  // Switch on: the card with the real counts, and a test pair.
  await setFeatures({ taste_voice: true });
  await open();
  await page.waitForSelector('.taste-voice');
  const text = await page.locator('.taste-voice').textContent();
  assert.match(text, /Your eye, so far/);
  assert.ok(text.includes(`${plan.label}: you chose it 10 of the 10 times it was offered in your last 10 picks.`), text);
  assert.match(text, /The next pair is a test/);
  assert.equal(await page.locator('.taste-voice [data-act=sign-in]').count(), 1, 'guests are offered Keep your Taste Map');
  assert.doesNotMatch(text, /colou?r/i);
  const pair = await page.locator('.taste-pick').evaluateAll((els) => els.map((e) => e.dataset.v));
  const cats = pair.map((id) => plan.cats[id]);
  assert.equal(cats.filter((c) => c === plan.value).length, 1, `test pair has exactly one ${plan.value}: ${cats}`);
  step('taste_voice on: true sentence with counts, test pair has one of each');

  // The test pick saves exactly like any pick, and the card goes away.
  const chosen = pair[0];
  await page.click('.taste-pick >> nth=0');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('abremi:taste-guest') || '[]').length === 11);
  const saved = (await guest())[0];
  assert.equal(saved.winner, chosen);
  assert.equal(saved.loser, pair[1]);
  await page.waitForFunction(() => !document.querySelector('.taste-voice'));
  step('the test pick is saved like any other pick; the card is gone after it');

  // Closing the card.
  await page.evaluate((p) => localStorage.setItem('abremi:taste-guest', JSON.stringify(p)), plan.picks);
  await open();
  await page.click('[data-act=taste-voice-close]');
  await page.waitForFunction(() => !document.querySelector('.taste-voice'));
  step('the card can be closed');

  // Members: the same sentence, without the sign-up ask (guest picks move to the account on sign-in).
  await page.evaluate(() => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: 'u-tv@example.com', email: 'tv@example.com' })));
  await page.evaluate((p) => localStorage.setItem('abremi:taste-guest', JSON.stringify(p)), plan.picks);
  await open();
  await page.waitForSelector('.taste-voice');
  assert.ok((await page.locator('.taste-voice').textContent()).includes(`${plan.label}: you chose it 10 of the 10 times`));
  assert.equal(await page.locator('.taste-voice [data-act=sign-in]').count(), 0);
  step('members see the same true sentence, without the sign-up ask');

  // Thin data: 9 picks say nothing.
  await page.evaluate(() => sessionStorage.removeItem('mockcloud-session'));
  await page.evaluate((p) => localStorage.setItem('abremi:taste-guest', JSON.stringify(p.slice(0, 9))), plan.picks);
  await open();
  assert.equal(await page.locator('.taste-voice').count(), 0);
  step('fewer than 10 picks: nothing is said');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('taste voice: all good');
})().catch((e) => { console.error(e); process.exit(1); });
