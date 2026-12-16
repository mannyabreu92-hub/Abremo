// End-to-end test of the Rankings upgrade (0041): the Emerging Artists board (switch emerging_rankings)
// and the rank history chart on artist pages (switch rank_history). Both are off by default.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const DAY = 86400e3;
const iso = (ms) => new Date(ms).toISOString();
const day = (n) => iso(Date.now() - n * DAY).slice(0, 10);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const setDb = (patch) => page.evaluate((x) => { const d = window.__mockdb.load(); Object.assign(d, x, { features: { ...(d.features || {}), ...(x.features || {}) } }); window.__mockdb.save(d); }, patch);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  // Two member artists: one joined a month ago, one two years ago. Follows give both a score.
  await page.evaluate(([newAt, oldAt]) => {
    const d = window.__mockdb.load();
    d.artists['m_u-nova@example.com'] = { id: 'm_u-nova@example.com', name: 'Nova Reyes', country: 'DO', created_at: newAt };
    d.artists['m_u-olden@example.com'] = { id: 'm_u-olden@example.com', name: 'Olden Marsh', country: 'FR', created_at: oldAt };
    for (const [u, a] of [['u-f1@x.com', 'nova'], ['u-f2@x.com', 'nova'], ['u-f3@x.com', 'olden'], ['u-f4@x.com', 'olden'], ['u-f5@x.com', 'olden']]) {
      d.follows.push({ user_id: u, artist_id: `m_u-${a}@example.com`, role: 'fan', created_at: new Date().toISOString() });
    }
    window.__mockdb.save(d);
  }, [iso(Date.now() - 30 * DAY), iso(Date.now() - 800 * DAY)]);

  // ——— Switches off ———
  await open('#charts');
  await page.waitForSelector('[data-board=artists]');
  assert.equal(await page.locator('[data-board=emerging]').count(), 0, 'no Emerging board while off');
  await open('#artist/m_u-nova@example.com');
  await page.click('[data-act=artist-tab][data-v=about]');
  await page.waitForSelector('.about-spec');
  assert.equal(await page.locator('.rank-history').count(), 0, 'no rank history while off');
  step('switches off: no Emerging board, no rank history');

  // ——— Emerging Artists board ———
  await setDb({ features: { emerging_rankings: true, rank_history: true } });
  await open('#charts');
  await page.waitForSelector('[data-board=emerging] .rank-row');
  const emerging = await page.locator('[data-board=emerging]').textContent();
  assert.match(emerging, /Nova Reyes/);
  assert.doesNotMatch(emerging, /Olden Marsh/, 'joined two years ago: not emerging');
  assert.match(emerging, /last 12 months/);
  assert.match(await page.locator('[data-board=emerging] .rank-num').first().textContent(), /1/, 'ranked within the board');
  assert.match(await page.locator('[data-board=artists]').textContent(), /Olden Marsh/, 'Top Artists unchanged');
  step('Emerging Artists: members who joined in the last 12 months, ranked by the same score');

  // ——— Rank history ———
  await page.evaluate((rows) => { const d = window.__mockdb.load(); d.rankHistory = { 'm_u-nova@example.com': rows }; window.__mockdb.save(d); },
    [{ d: day(6), r: 9, c: 3, s: 1 }, { d: day(5), r: 8, c: 3, s: 1 }, { d: day(2), r: 4, c: 1, s: 2 }, { d: day(1), r: 3, c: 1, s: 2 }, { d: day(0), r: 2, c: 1, s: 2 }]);
  await open('#artist/m_u-nova@example.com');
  await page.click('.artist-stats .stat-link');
  await page.waitForSelector('.rank-history .rank-chart');
  assert.match(await page.locator('.rank-headline').textContent(), /No\. 2 worldwide · No\. 1 in their country/);
  assert.match(await page.locator('.rank-trend').textContent(), /Up 7 since/);
  assert.equal(await page.locator('.rank-chart polyline.rank-line').count(), 2, 'a missing day breaks the line instead of inventing data');
  assert.match(await page.locator('.rank-end-label').textContent(), /No\. 2/);
  await page.locator('.rank-chart svg').scrollIntoViewIfNeeded();
  const box = await page.locator('.rank-chart svg').boundingBox();
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2);
  await page.waitForSelector('.rank-tip:not([hidden])');
  assert.match(await page.locator('.rank-tip').textContent(), /No\. (9|8)/, 'the tooltip snaps to the nearest day');
  await page.mouse.move(5, 5);
  await page.waitForSelector('.rank-tip[hidden]', { state: 'attached' });
  await page.click('.rank-table summary');
  assert.equal(await page.locator('.rank-table tbody tr').count(), 5, 'every recorded day is in the table');
  assert.match(await page.locator('.rank-table tbody tr').first().textContent(), /2\s*1\s*2/);
  step('rank history: headline, trend, a gap-aware line, crosshair tooltip and a table');

  // A first day only: no line yet, said plainly. An unranked artist: said plainly.
  await page.evaluate((r) => { const d = window.__mockdb.load(); d.rankHistory = { 'm_u-olden@example.com': [r] }; window.__mockdb.save(d); }, { d: day(0), r: 1, c: 1, s: 3 });
  await open('#artist/m_u-olden@example.com');
  await page.click('[data-act=artist-tab][data-v=about]');
  await page.waitForFunction(() => /The line appears after the second day/.test(document.querySelector('.rank-history')?.textContent || ''));
  assert.equal(await page.locator('.rank-chart').count(), 0);
  await page.evaluate(() => { const d = window.__mockdb.load(); d.rankHistory = {}; window.__mockdb.save(d); });
  await open('#artist/m_u-nova@example.com');
  await page.click('[data-act=artist-tab][data-v=about]');
  await page.waitForFunction(() => /Not ranked yet/.test(document.querySelector('.rank-history')?.textContent || ''));
  step('first day and no history yet are explained, never drawn');

  // Spanish
  await page.evaluate(() => localStorage.setItem('abremi:lang', 'es'));
  await page.evaluate((rows) => { const d = window.__mockdb.load(); d.rankHistory = { 'm_u-nova@example.com': rows }; window.__mockdb.save(d); },
    [{ d: day(1), r: 5, c: 2, s: 1 }, { d: day(0), r: 2, c: 1, s: 2 }]);
  await open('#artist/m_u-nova@example.com');
  await page.click('[data-act=artist-tab][data-v=about]');
  await page.waitForSelector('.rank-history .rank-chart');
  assert.match(await page.locator('.rank-history').textContent(), /Historial de posiciones/);
  step('translated (Spanish)');

  assert.deepEqual(errors, []);
  console.log('All Rankings e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
