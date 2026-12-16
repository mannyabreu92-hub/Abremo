// End-to-end test of collector alerts against the stand-in backend: following an artist brings an
// alert when they post (several works become one alert), a saved work going up for auction and an
// auction ending soon are announced, and each member chooses which alerts they get on their Profile.
// Needs a running server (npm start) and Playwright:  node tests/e2e/alerts.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(mock);
  const open = async (user) => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    p.on('dialog', (d) => d.accept()); // "Place this practice bid?"
    await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const upload = async (p, title) => {
    await p.goto(BASE + '#profile');
    await p.waitForSelector('#upload');
    await p.setInputFiles('#upload input[type=file]', PHOTO);
    await p.fill('#upload [name=title]', title);
    await p.fill('#upload [name=price]', '500');
    const before = await p.locator('#studio .work-row').count();
    await p.click('#upload-submit');
    await p.waitForFunction((n) => document.querySelectorAll('#studio .work-row').length > n, before);
  };
  // Reload, open the bell, and wait for an alert matching re (alerts load from the server).
  const bell = async (p, re) => {
    await p.reload();
    await p.waitForSelector('#notif-dot:not([hidden])');
    await p.click('#notif-btn');
    await p.waitForFunction((src) => new RegExp(src).test(document.querySelector('#notifications').textContent), re.source);
    return p.locator('#notifications').textContent();
  };
  const mine = (p, who) => p.evaluate((u) => window.__mockdb.load().notifications.filter((n) => n.user_id === u), who);

  // ——— An artist, and a collector who follows them ———
  const ana = await open('u-ana@example.com');
  await ana.goto(BASE + '#profile');
  await ana.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await ana.click('[data-act=set-role][data-v=artist]');
  await upload(ana, 'Harbour at Dawn');
  const cy = await open('u-cy@example.com');
  await cy.goto(BASE + '#artist/m_u-ana@example.com');
  await cy.locator('[data-act=follow][data-id="m_u-ana@example.com"]').first().click();
  await cy.waitForFunction(() => window.__mockdb.load().follows.some((f) => f.user_id === 'u-cy@example.com' && f.artist_id === 'm_u-ana@example.com'));
  // Tabs share the mock's localStorage, but another tab sees a write a moment later: the artist's
  // tab must see the follow before it writes, or it would save its older copy over it.
  await ana.waitForFunction(() => window.__mockdb.load().follows.some((f) => f.user_id === 'u-cy@example.com'));
  step('a collector follows an artist');

  // ——— New work: one alert, then grouped ———
  await upload(ana, 'Salt Flats');
  await bell(cy, /posted a new work: “Salt Flats”/);
  await cy.click('#notifications .notif >> nth=0');
  await cy.waitForFunction(() => location.hash.startsWith('#art/'));
  assert.equal((await mine(ana, 'u-ana@example.com')).filter((n) => n.kind === 'new_work').length, 0, 'never for your own work');
  await upload(ana, 'Tide Line');
  await upload(ana, 'Low Water');
  const grouped = (await mine(cy, 'u-cy@example.com')).filter((n) => n.kind === 'new_work' && !n.read_at);
  assert.equal(grouped.length, 1, 'several works become one alert');
  assert.match(grouped[0].title, /posted 2 new works/);
  assert.match(grouped[0].link, /^artist\//);
  step('following brings a new-work alert; several works arrive as one; the alert opens the work');

  // ——— A saved work goes up for auction; bidders hear when it is ending ———
  const work = await ana.evaluate(() => window.__mockdb.load().uploads.find((u) => u.title === 'Salt Flats').id);
  await cy.evaluate(({ w, at }) => {
    const d = window.__mockdb.load();
    d.reactions.push({ user_id: 'u-cy@example.com', artwork_id: w, kind: 'super', role: 'fan', at: Date.now() });
    for (const id of ['u-cy@example.com', 'u-ben@example.com']) d.profiles[id] = { ...d.profiles[id], id, name: id.slice(2, 5), country: 'US', role: 'collector', created_at: at };
    window.__mockdb.save(d);
  }, { w: work, at: new Date(Date.now() - 30 * 864e5).toISOString() });
  await ana.goto(BASE + `#art/${work}`);
  await ana.click('.artwork-page [data-act=auction-new]');
  await ana.waitForSelector('#auction-form');
  await ana.fill('#auction-start', '100');
  await ana.selectOption('#auction-days', '1');
  await ana.click('[data-act=auction-create]');
  await ana.waitForSelector('.auction-page');
  const auc = await ana.evaluate(() => window.__mockdb.load().auctions[0].id);
  await bell(cy, /“Salt Flats”, a work you treasured, is up for auction \(test mode\)/);
  const bid = async (p, amount) => {
    await p.goto(BASE + `#auction/${auc}`);
    await p.waitForSelector('#bid-amount');
    await p.fill('#bid-amount', String(amount));
    await p.click('[data-act=bid-place]');
    await p.waitForFunction((n) => (window.__mockdb.load().bids || []).some((b) => b.amount === n), amount * 100);
  };
  const ben = await open('u-ben@example.com');
  await bid(cy, 100);
  await bid(ben, 200);
  await ana.evaluate((id) => { const d = window.__mockdb.load(); d.auctions.find((a) => a.id === id).ends_at = new Date(Date.now() + 30 * 60e3).toISOString(); window.__mockdb.save(d); }, auc);
  // The server checks every 5 minutes, and whenever anyone opens the auctions.
  await cy.goto(BASE + '#auctions');
  await cy.waitForFunction(() => window.__mockdb.load().auctions[0].ending_alert_at);
  await bell(cy, /Ending within the hour: “Salt Flats”\. You’ve been outbid\./);
  assert.match((await mine(ben, 'u-ben@example.com')).find((n) => n.kind === 'auction_ending').title, /You’re the highest bidder/);
  await ben.reload();
  await ben.waitForSelector('#notif-btn');
  assert.equal((await mine(ben, 'u-ben@example.com')).filter((n) => n.kind === 'auction_ending').length, 1, 'once');
  step('a saved work going up for auction, and an auction ending within the hour, are announced');

  // ——— Choose which alerts you get ———
  await cy.click('#notifications .popover-foot'); // the bell is still open
  await cy.waitForFunction(() => location.hash === '#profile/alerts');
  await cy.waitForSelector('#alerts-card input[data-alert=new_work]:not([disabled])');
  assert.match(await cy.locator('#alerts-card').textContent(), /New work from artists you follow.*Auctions.*Works you treasured.*Comments.*always sent/s);
  assert.equal(await cy.locator('#alerts-card input[data-alert]:checked').count(), 4, 'all on by default');
  await cy.uncheck('#alerts-card input[data-alert=new_work]');
  await cy.waitForFunction(() => /Alert settings saved/.test(document.querySelector('#toast').textContent));
  assert.equal(await cy.evaluate(() => window.__mockdb.load().alertSettings['u-cy@example.com'].new_work), false);
  await cy.reload();
  await cy.waitForSelector('#alerts-card input[data-alert=new_work]:not([disabled])');
  assert.equal(await cy.locator('#alerts-card input[data-alert=new_work]').isChecked(), false, 'kept after a reload');
  await cy.evaluate(() => { const d = window.__mockdb.load(); for (const n of d.notifications) n.read_at ||= new Date().toISOString(); window.__mockdb.save(d); });
  await upload(ana, 'Quiet Tide');
  await cy.click('#notif-btn');
  await cy.waitForSelector('#notifications.open');
  assert.doesNotMatch(await cy.locator('#notifications').textContent(), /Quiet Tide/, 'switched off');
  step('members choose their alerts on the Profile; switched-off alerts don’t arrive');

  // ——— The weekly email: off unless turned on; its unsubscribe link asks before acting ———
  assert.equal(await cy.locator('#alerts-card input[data-alert=weekly_email]').isChecked(), false, 'the weekly email is off by default');
  // Before the email is set up on the server, its switch isn't shown at all.
  await cy.evaluate(() => { const d = window.__mockdb.load(); d.digestReady = false; delete d.alertSettings; window.__mockdb.save(d); });
  await cy.reload();
  await cy.waitForSelector('#alerts-card input[data-alert=new_work]:not([disabled])');
  assert.equal(await cy.locator('#alerts-card input[data-alert=weekly_email]').count(), 0, 'hidden until the email can go out');
  await cy.evaluate(() => { const d = window.__mockdb.load(); delete d.digestReady; window.__mockdb.save(d); });
  await cy.reload();
  await cy.waitForSelector('#alerts-card input[data-alert=weekly_email]:not([disabled])');
  await cy.check('#alerts-card input[data-alert=weekly_email]');
  await cy.waitForFunction(() => window.__mockdb.load().alertSettings?.['u-cy@example.com']?.weekly_email === true);
  const token = '3f2b8c1e-9d4a-4b7e-8c21-5a6f0e9d1c42';
  const unsub = await cy.context().newPage();
  await unsub.goto(BASE + `api/unsubscribe?t=${token}`);
  assert.match(await unsub.textContent('h1'), /Stop the weekly email\?/);
  await unsub.click('button[type=submit]');
  await unsub.waitForSelector('h1');
  assert.match(await unsub.textContent('h1'), /Something went wrong|You’re unsubscribed/, 'the button posts back to the same address');
  await unsub.goto(BASE + 'api/unsubscribe?t=nope');
  assert.match(await unsub.textContent('h1'), /This link doesn’t work/);
  await unsub.close();
  step('the weekly email is opt-in, and its unsubscribe link asks before turning it off');

  // ——— Fits a phone ———
  await cy.setViewportSize({ width: 360, height: 780 });
  await cy.goto(BASE + '#profile/alerts');
  await cy.waitForSelector('#alerts-card input[data-alert]:not([disabled])');
  assert.equal(await cy.evaluate(() => document.documentElement.scrollWidth), 360);
  step('the alert settings fit a phone');

  assert.deepEqual(errors, []);
  console.log('All alerts e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
