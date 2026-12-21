// End-to-end test of "Follows create news" (switch follow_news, 0050). Switch off: Discover and the
// bell are unchanged. Switch on: Discover shows "New from our artists" (members' newest works, newest
// first, at most two per artist, never your own), and when an artist you follow climbs into the top
// 10/25/100 you get one alert under the bell, once a day.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const ME = 'u-nia@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), ME);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const rowTitles = () => page.locator('[data-row="new-from-artists"] .art-title').allTextContents();

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate(([me, pixel]) => {
    const d = window.__mockdb.load();
    const now = Date.now(), day = 864e5, iso = (ago) => new Date(now - ago * day).toISOString();
    d.profiles[me] = { id: me, name: 'Nia Brooks', country: 'US', role: 'artist', created_at: iso(200) };
    const artist = (owner, name) => {
      d.profiles[owner] = { id: owner, name, country: 'DO', role: 'artist', created_at: iso(100) };
      d.artists[`m_${owner}`] = { id: `m_${owner}`, name, country: 'DO', created_at: iso(100) };
    };
    artist('fn-ana', 'Ana Vidal'); artist('fn-leo', 'Leo Park'); artist(me, 'Nia Brooks');
    const work = (owner, id, title, ago) => ({ id, artist_id: `m_${owner}`, owner, title, category: 'oil', style: 'Abstract', medium: 'Oil on canvas',
      year: 2026, price: null, availability: 'not_for_sale', image_path: pixel, thumb_path: pixel, width: 1, height: 1, created_at: iso(ago) });
    d.uploads.push(work('fn-ana', 'u_fn1', 'Ana One', 5), work('fn-ana', 'u_fn2', 'Ana Two', 3), work('fn-ana', 'u_fn3', 'Ana Three', 1),
      work('fn-leo', 'u_fn4', 'Leo Dawn', 2), work(me, 'u_fn5', 'My Own Work', 0.5));
    d.follows.push({ user_id: me, artist_id: 'm_fn-leo', role: 'artist', created_at: iso(10) });
    // Leo was #30 yesterday and is #20 today: into the top 25.
    const today = new Date().toISOString().slice(0, 10), yesterday = new Date(now - day).toISOString().slice(0, 10);
    d.rankHistory = { 'm_fn-leo': [{ d: yesterday, r: 30, c: 3, s: 40 }, { d: today, r: 20, c: 2, s: 55 }] };
    window.__mockdb.save(d);
  }, [ME, PIXEL]);

  // ——— Switch off ———
  await open('#discover');
  await page.waitForSelector('.discover-row');
  assert.equal(await page.locator('[data-row="new-from-artists"]').count(), 0);
  await page.waitForTimeout(800);
  assert.equal(((await page.evaluate(() => window.__mockdb.load().notifications)) || []).filter((n) => n.kind === 'rank_move').length, 0);
  step('switch off: no new row on Discover, no rank alerts');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), follow_news: true }; window.__mockdb.save(d); });

  // ——— New from our artists ———
  await open('#discover');
  await page.waitForSelector('[data-row="new-from-artists"]');
  assert.deepEqual(await rowTitles(), ['Ana Three', 'Leo Dawn', 'Ana Two'], 'newest first, at most two per artist, not your own');
  assert.match(await page.locator('[data-row="new-from-artists"]').textContent(), /Not ranked/);
  step('Discover: New from our artists shows members’ newest works fairly');

  // ——— Rank milestone alert ———
  await page.reload();
  await page.waitForSelector('#notif-dot:not([hidden])');
  await page.click('#notif-btn');
  await page.waitForFunction(() => /Leo Park is now in the top 25 worldwide/.test(document.querySelector('#notifications').textContent));
  let mine = (await page.evaluate(() => window.__mockdb.load().notifications)).filter((n) => n.kind === 'rank_move');
  assert.deepEqual(mine.map((n) => [n.user_id, n.title, n.link]), [
    ['u-nia@example.com', 'Leo Park is now in the top 25 worldwide', 'artist/m_fn-leo'],
    ['fn-leo', 'You’re now in the top 25 worldwide', 'artist/m_fn-leo'],
  ], 'the follower and the artist; nobody else');
  await page.reload();
  await page.waitForSelector('#view > *');
  await page.waitForTimeout(800);
  mine = (await page.evaluate(() => window.__mockdb.load().notifications)).filter((n) => n.kind === 'rank_move');
  assert.equal(mine.length, 2, 'once a day');
  step('an artist you follow climbs into the top 25: one alert under the bell, once a day');

  // ——— The alert setting says so ———
  await open('#profile');
  await page.waitForSelector('#alerts-card .alert-option');
  await page.waitForFunction(() => /climb into the top 10, 25 or 100/.test(document.querySelector('#alerts-card').textContent));
  step('the “New work from artists you follow” setting explains the new alerts');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('follow news: all good');
})().catch((e) => { console.error(e); process.exit(1); });
