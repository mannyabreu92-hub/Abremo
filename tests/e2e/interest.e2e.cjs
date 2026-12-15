// End-to-end test of purchase interest (switch purchase_interest, 0033): a collector tells the artist
// they're interested in a work that isn't for sale; the artist sees who in Studio and writes first;
// purchase conversations show "What happens next".
// Needs a running server (npm start) and Playwright:  node tests/e2e/interest.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const ANA = { id: 'u-ana@example.com', email: 'ana@example.com' };
const BEA = { id: 'u-bea@example.com', email: 'bea@example.com' };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const db = () => page.evaluate(() => window.__mockdb.load());
  const edit = (fn, arg) => page.evaluate(([f, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', f)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const signInAs = async (who, hash) => {
    await page.evaluate((s) => sessionStorage.setItem('mockcloud-session', JSON.stringify(s)), who);
    await page.goto(BASE + hash);
    await page.reload();
    await page.waitForSelector('main');
  };
  const openWork = async (id) => {
    await page.goto(BASE + `#art/${id}`);
    await page.waitForSelector('.detail-actions');
    await page.waitForTimeout(300);
  };

  // Ana, an artist, shows a work without selling it.
  await page.goto(BASE + '#home');
  await signInAs(ANA, '#profile');
  await page.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await page.click('[data-act=set-role][data-v=artist]');
  await page.waitForSelector('#upload');
  await page.setInputFiles('#upload input[type=file]', PHOTO);
  await page.fill('#upload [name=title]', 'Harbour Light');
  await page.click('.intent-card:has(input[value=show])');
  await page.click('#upload-submit');
  await page.waitForFunction(() => window.__mockdb.load().uploads.some((u) => u.title === 'Harbour Light'));
  const work = (await db()).uploads.find((u) => u.title === 'Harbour Light').id;
  assert.equal((await db()).uploads.find((u) => u.id === work).availability, 'not_for_sale');
  await edit("d.profiles['u-ana@example.com'].name = 'Ana Ruiz'; d.profiles['u-bea@example.com'] = { id: 'u-bea@example.com', name: 'Bea Collector', role: 'collector', country: 'US', created_at: new Date(Date.now() - 864e6).toISOString(), public_leaderboards: true };");

  // Switch off: Bea sees the waitlist button only, and Ana's Studio has no interest section.
  await signInAs(BEA, `#art/${work}`);
  await openWork(work);
  assert.equal(await page.locator('[data-act=buy-interest-toggle]').count(), 0);
  assert.equal(await page.locator('[data-act=watch-toggle]').count(), 1);
  step('switch off: no interest button, the waitlist is unchanged');

  // Switch on.
  await edit('d.features = { ...(d.features || {}), purchase_interest: true };');
  await page.reload();
  await openWork(work);
  await page.waitForSelector('[data-act=buy-interest-toggle]');
  assert.match(await page.locator('.interest-note').textContent(), /shares your display name.*Your email isn’t shared/s);
  await page.click('[data-act=buy-interest-toggle]');
  await page.waitForFunction(() => (window.__mockdb.load().interest || []).some((x) => x.user === 'u-bea@example.com'));
  await page.waitForFunction(() => /The artist knows you’re interested/.test(document.querySelector('[data-act=buy-interest-toggle]')?.textContent || ''));
  assert.ok((await db()).watches.some((x) => x.user === BEA.id && x.artwork === work), 'also on the waitlist');
  assert.equal(await page.locator('.interest-note').count(), 0);
  step('a collector tells the artist they’re interested, in one tap, and joins the waitlist');

  // Ana sees Bea in Studio, without an email, and writes first.
  await signInAs(ANA, '#studio');
  await page.waitForSelector('.interest-studio .interest-people');
  const studioText = await page.locator('.interest-studio').textContent();
  assert.match(studioText, /Harbour Light.*1 person on the waitlist.*Bea Collector.*Verified collector/s);
  assert.doesNotMatch(studioText, /@/);
  await page.click('[data-act=interest-write-open]');
  await page.waitForSelector('#interest-write-form');
  await page.click('[data-act=interest-write-send]');
  assert.match(await page.locator('#interest-write-error').textContent(), /at least 10/);
  await page.fill('#interest-write-message', 'Thank you! It’s 60 × 40 cm, unframed. Happy to talk.');
  await page.click('[data-act=interest-write-send]');
  await page.waitForFunction(() => location.hash.startsWith('#inquiry/'));
  const qid = (await page.evaluate(() => location.hash)).slice('#inquiry/'.length);
  await page.waitForSelector('.next-step');
  assert.match(await page.locator('.next-step').textContent(), /What happens next.*Reply here.*mark the work Available/s);
  step('the artist sees who (never an email) and writes first; the conversation says what happens next');

  // Bea gets the message, with her own next steps.
  await signInAs(BEA, `#inquiry/${qid}`);
  await page.waitForSelector('.thread .messages');
  assert.match(await page.locator('.thread .messages').textContent(), /60 × 40 cm/);
  assert.match(await page.locator('.next-step').textContent(), /The artist replies here.*Never pay anyone outside a trusted, verified checkout/s);
  assert.ok((await db()).notifications.some((n) => n.user_id === BEA.id && n.link === `inquiry/${qid}`));
  step('the collector is told, reads it, and sees their own next steps');

  // Ana's list now says she wrote; Bea can withdraw.
  await openWork(work);
  await page.click('[data-act=buy-interest-toggle]');
  await page.waitForFunction(() => !(window.__mockdb.load().interest || []).some((x) => x.user === 'u-bea@example.com'));
  await signInAs(ANA, '#studio');
  await page.waitForSelector('.interest-studio');
  await page.waitForFunction(() => /Nobody has shared their name/.test(document.querySelector('.interest-studio')?.textContent || ''));
  step('withdrawing interest removes the name from the artist’s list');

  // Ana never sees the button on her own work; works for sale keep the usual Inquire.
  await openWork(work);
  assert.equal(await page.locator('[data-act=buy-interest-toggle]').count(), 0);
  step('no button on your own work');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('interest e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
