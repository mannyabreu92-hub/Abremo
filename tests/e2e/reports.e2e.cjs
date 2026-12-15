// End-to-end test of reporting artworks and artist pages (switch work_reports, 0034): members report with
// a reason; reports never hide anything by themselves; a moderator hides, restores or dismisses in Admin.
// Needs a running server (npm start) and Playwright:  node tests/e2e/reports.e2e.cjs [baseUrl]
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
const MOD = { id: 'u-mod@example.com', email: 'mod@example.com' };
const ARTIST = 'm_u-ana@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const edit = (fn) => page.evaluate((f) => { const d = window.__mockdb.load(); new Function('d', f)(d); window.__mockdb.save(d); }, fn);
  const signInAs = async (who, hash) => {
    await page.evaluate((s) => sessionStorage.setItem('mockcloud-session', JSON.stringify(s)), who);
    await page.goto(BASE + hash);
    await page.reload();
    await page.waitForSelector('main');
  };
  const openWork = async (id) => { await page.goto(BASE + `#art/${id}`); await page.waitForSelector('.detail-actions'); await page.waitForTimeout(300); };
  const aboutTab = async () => {
    await page.goto(BASE + `#artist/${encodeURIComponent(ARTIST)}`);
    await page.waitForSelector('[data-act=artist-tab][data-v=about]');
    await page.click('[data-act=artist-tab][data-v=about]');
    await page.waitForSelector('.about-spec');
    await page.waitForTimeout(300);
  };

  // Ana publishes a work.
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
  await edit("d.artists['m_u-ana@example.com'].name = 'Ana Ruiz'; d.admins = ['u-mod@example.com'];");

  // Switch off: nothing new.
  await signInAs(BEA, `#art/${work}`);
  await openWork(work);
  assert.equal(await page.locator('[data-act=work-report-open]').count(), 0);
  await aboutTab();
  assert.equal(await page.locator('[data-act=work-report-open]').count(), 0);
  step('switch off: no report links');

  // Switch on: Bea reports the work, then the page.
  await edit('d.features = { ...(d.features || {}), work_reports: true };');
  await page.reload();
  await openWork(work);
  await page.click('[data-act=work-report-open][data-kind=artwork]');
  await page.waitForSelector('#work-report-form');
  await page.click('[data-act=work-report-send]');
  assert.match(await page.locator('#work-report-error').textContent(), /Choose a reason/);
  await page.check('input[name=work-report-reason][value=copyright]');
  await page.fill('#work-report-details', 'This is my painting from 2019: example.org/my-work');
  await page.click('[data-act=work-report-send]');
  await page.waitForFunction(() => (window.__mockdb.load().workReports || []).length === 1);
  assert.equal((await db()).uploads.find((u) => u.id === work).hidden, undefined, 'a report hides nothing by itself');
  await aboutTab();
  await page.click('[data-act=work-report-open][data-kind=artist]');
  await page.waitForSelector('#work-report-form');
  await page.check('input[name=work-report-reason][value=other]');
  await page.click('[data-act=work-report-send]');
  assert.match(await page.locator('#work-report-error').textContent(), /at least 3/);
  await page.fill('#work-report-details', 'Claims awards they never won');
  await page.click('[data-act=work-report-send]');
  await page.waitForFunction(() => (window.__mockdb.load().workReports || []).length === 2);
  step('a member reports a work and an artist page, with a reason; nothing is hidden yet');

  // Ana sees no report link on her own work.
  await signInAs(ANA, `#art/${work}`);
  await openWork(work);
  assert.equal(await page.locator('[data-act=work-report-open]').count(), 0);
  step('no report link on your own work');

  // The moderator reviews in Admin: reasons shown, reporter never named.
  await signInAs(MOD, '#admin');
  await page.waitForSelector('#admin-work-reports .work-report');
  const queue = await page.locator('#admin-work-reports').textContent();
  assert.match(queue, /This is my work, posted without my permission.*example\.org\/my-work/s);
  assert.match(queue, /Claims awards they never won/);
  assert.doesNotMatch(queue, /bea|@example/i);
  await page.click('#admin-work-reports [data-act=work-report-resolve][data-v=hide]');
  await page.waitForFunction((id) => window.__mockdb.load().uploads.find((u) => u.id === id).hidden === true, work);
  const note = (await db()).notifications.find((n) => n.user_id === ANA.id && n.kind === 'moderation');
  assert.match(note.title, /was hidden after a report/);
  assert.doesNotMatch(note.title, /bea/i);
  await page.click('#admin-work-reports [data-act=work-report-resolve][data-v=handled]');
  await page.waitForFunction(() => (window.__mockdb.load().workReports || []).every((r) => r.status !== 'open'));
  await page.waitForFunction(() => /No reported works or artist pages/.test(document.querySelector('#admin-work-reports')?.textContent || ''));
  step('a moderator hides the work (the artist is told, never who reported) and marks the page handled');

  // Restoring: a new report brings it back to the queue, where it can be shown again.
  await edit(`d.workReports.push({ kind: 'artwork', target: '${work}', reporter: 'u-bea@example.com', reason: 'spam', details: '', status: 'open', at: Date.now() });`);
  await page.reload();
  await page.waitForSelector('#admin-work-reports [data-act=work-report-resolve][data-v=restore]');
  await page.click('#admin-work-reports [data-act=work-report-resolve][data-v=restore]');
  await page.waitForFunction((id) => window.__mockdb.load().uploads.find((u) => u.id === id).hidden === false, work);
  step('a hidden work can be shown again');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('reports e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
