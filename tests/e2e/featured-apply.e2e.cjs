// End-to-end test of "Apply to be featured" (switch featured_applications, 0059). An artist applies
// from their own page; a moderator declines with a note, then (30 days later) approves, which makes
// them a Founding artist. Switch off: no card. The form checks its fields before sending.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.argv[2] || process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const TIA = 'u-tia@example.com';
const MOD = 'u-mod@example.com';
const AID = `m_${TIA}`;
const TEXT = 'I paint the coast of Puerto Plata at dawn, in oil, and showed in two group exhibitions this year.';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const open = async (user) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('dialog', (d) => d.accept());
    await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const edit = (p, fn, arg) => p.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const go = async (p, hash) => { await p.goto(BASE + hash); await p.reload(); await p.waitForSelector('#view > *'); };

  const tia = await open(TIA);
  await tia.goto(BASE + '#home');
  await tia.waitForFunction(() => window.__mockdb);
  const img = await tia.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; const g = c.getContext('2d');
    g.fillStyle = '#3a6ea5'; g.fillRect(0, 0, 300, 400); g.fillStyle = '#f2e3c6'; g.beginPath(); g.arc(190, 130, 50, 0, 7); g.fill(); return c.toDataURL('image/jpeg', 0.8); });
  await edit(tia, `
    const old = new Date(Date.now() - 60 * 864e5).toISOString();
    d.admins = [a.mod];
    d.profiles[a.tia] = { id: a.tia, name: 'Tia Ruiz', country: 'DO', role: 'artist', created_at: old, public_leaderboards: true };
    d.profiles[a.mod] = { id: a.mod, name: 'Mo Admin', country: 'US', role: 'fan', created_at: old };
    d.artists[a.aid] = { id: a.aid, name: 'Tia Ruiz', country: 'DO', created_at: old };
    d.uploads.push({ id: 'u_tia_dawn', artist_id: a.aid, owner: a.tia, title: 'Dawn Coast', category: 'oil', style: 'Abstract', medium: 'Oil on canvas', year: 2026,
      price: null, availability: 'not_for_sale', image_path: a.img, thumb_path: a.img, width: 300, height: 400, created_at: old, image_type: 'image/jpeg', image_bytes: 20000 });
    d.features = { ...(d.features || {}), featured_applications: false };`, { tia: TIA, mod: MOD, aid: AID, img });

  await go(tia, `#artist/${AID}`);
  await tia.waitForSelector('.artist-bio, .artist-stats');
  await tia.waitForTimeout(400);
  assert.equal(await tia.locator('#feat-card').count(), 0);
  step('switch off: no "Apply to be featured" card');

  await edit(tia, 'd.features.featured_applications = true;');
  await go(tia, `#artist/${AID}`);
  await tia.waitForSelector('#feat-card [data-act="feat-apply"]');
  assert.match(await tia.textContent('#feat-card'), /can’t be bought, and doesn’t change rankings/);
  step('switch on: the artist sees the card on their own page');

  await tia.click('#feat-card [data-act="feat-apply"]');
  await tia.waitForSelector('#feat-form');
  await tia.click('[data-act="feat-send"]');
  await tia.waitForSelector('.form-error');
  assert.match(await tia.textContent('.form-error'), /between 40 and 1000/);
  await tia.fill('#feat-statement', TEXT);
  assert.match(await tia.textContent('.feat-count'), new RegExp(`${TEXT.length} of 1000`));
  await tia.fill('#feat-link-1', 'http://insecure.example');
  await tia.click('[data-act="feat-send"]');
  await tia.waitForFunction(() => /https:\/\//.test(document.querySelector('.form-error')?.textContent || ''));
  assert.equal(await tia.inputValue('#feat-statement'), TEXT, 'keeps what was typed');
  await tia.fill('#feat-link-1', 'https://tia.example/portfolio');
  await tia.click('[data-act="feat-send"]');
  await tia.waitForFunction(() => /own works/.test(document.querySelector('.form-error')?.textContent || ''));
  await tia.check('#feat-honest');
  await tia.click('[data-act="feat-send"]');
  await tia.waitForSelector('#feat-form', { state: 'hidden' });
  await tia.waitForFunction(() => /being reviewed/.test(document.querySelector('#feat-card')?.textContent || ''));
  step('the form checks length, https links and the honesty box; then the application is sent');

  const mod = await open(MOD);
  await go(mod, '#admin');
  await mod.waitForSelector('#admin-featured .feat-app');
  const card = await mod.textContent('#admin-featured .feat-app');
  assert.match(card, /Tia Ruiz/);
  assert.match(card, /1 work/);
  assert.ok(!card.includes('tia@example.com'), 'no email shown');
  assert.equal(await mod.getAttribute('#admin-featured .feat-app-links a', 'rel'), 'noopener noreferrer nofollow');
  await mod.fill('#admin-featured input[id^="feat-note-"]', 'Add a few more works first');
  await mod.click('#admin-featured [data-act="feat-decide"][data-v=""]');
  await mod.waitForFunction(() => /No applications waiting/.test(document.querySelector('#admin-featured')?.textContent || ''));
  step('a moderator sees the application (no email, safe links) and declines it with a note');

  await go(tia, `#artist/${AID}`);
  await tia.waitForFunction(() => /Not this time[\s\S]*Add a few more works first/.test(document.querySelector('#feat-card')?.textContent || ''));
  assert.equal(await tia.locator('#feat-card [data-act="feat-apply"]').count(), 0, 'must wait 30 days');
  const note = await tia.evaluate(() => window.__mockdb.load().notifications.filter((n) => n.kind === 'featured_application').at(-1).title);
  assert.match(note, /wasn’t accepted.*Add a few more works first/);
  step('the artist sees the decision and the note, and must wait 30 days');

  await edit(tia, `for (const x of d.featuredApps) x.decided_at = new Date(Date.now() - 31 * 864e5).toISOString();`);
  await go(tia, `#artist/${AID}`);
  await tia.click('#feat-card [data-act="feat-apply"]');
  await tia.fill('#feat-statement', TEXT);
  await tia.check('#feat-honest');
  await tia.click('[data-act="feat-send"]');
  await tia.waitForFunction(() => /being reviewed/.test(document.querySelector('#feat-card')?.textContent || ''));
  await go(mod, '#admin');
  await mod.waitForSelector('#admin-featured .feat-app');
  assert.match(await mod.textContent('#admin-featured .feat-app'), /declined before: 1/);
  await mod.click('#admin-featured [data-act="feat-decide"][data-v="1"]');
  await mod.waitForFunction(() => /No applications waiting/.test(document.querySelector('#admin-featured')?.textContent || ''));
  await go(tia, `#artist/${AID}`);
  await tia.waitForSelector('.founding-badge');
  await tia.waitForTimeout(400);
  assert.equal(await tia.locator('#feat-card').count(), 0, 'no card once featured');
  step('30 days later they apply again; approval makes them a Founding artist');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('featured-apply e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
