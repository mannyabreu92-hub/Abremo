// End-to-end test of blocking and account deletion (0042), the two App Store requirements:
// block a member from their artist page or from a post or comment, see and undo it in Blocked members,
// and delete your account from the account card (refused with a reason while a paid plan is active).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const BEN = 'u-ben@example.com', CLEO = 'u-cleo@example.com', DEE = 'u-dee@example.com', FAY = 'u-fay@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => { if (!sessionStorage.getItem('safety-started')) { sessionStorage.setItem('safety-started', '1'); sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); } }, BEN);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const db = () => page.evaluate(() => window.__mockdb.load());
  const toastSays = (re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  const at = new Date(Date.now() - 30 * 864e5).toISOString();
  await page.evaluate(([at, ids]) => {
    const [ben, cleo, dee, fay] = ids;
    const d = window.__mockdb.load();
    d.profiles[ben] = { id: ben, name: 'Ben Okafor', country: 'GB', role: 'fan', created_at: at };
    d.profiles[cleo] = { id: cleo, name: 'Cleo Marsh', country: 'US', role: 'artist', created_at: at };
    d.artists[`m_${cleo}`] = { id: `m_${cleo}`, name: 'Cleo Marsh', country: 'US', created_at: at };
    d.profiles[dee] = { id: dee, name: 'Dee Park', country: 'US', role: 'fan', created_at: at };
    d.profiles[fay] = { id: fay, name: 'Fay Lund', country: 'US', role: 'fan', created_at: at };
    const post = (id, author, body, mins) => ({ id, author, body, image_path: null, artwork_id: null, created_at: new Date(Date.now() - mins * 6e4).toISOString(), hidden_at: null });
    d.posts = [post('p-cleo', cleo, 'Cleo’s studio today', 30), post('p-dee', dee, 'Dee’s first post', 20), post('p-fay', fay, 'Fay asks about glazes', 10)];
    d.comments = [{ id: 'c-dee', author: dee, post: 'p-fay', artwork: null, body: 'Dee replies rudely', created_at: new Date().toISOString(), hidden_at: null }];
    window.__mockdb.save(d);
  }, [at, [BEN, CLEO, DEE, FAY]]);

  // ——— Switch off (the default): nothing shows ———
  await open(`#artist/m_${CLEO}`);
  await page.click('[data-act=artist-tab][data-v=about]');
  await page.waitForSelector('.about-spec');
  assert.equal(await page.locator('[data-act=block-open]').count(), 0);
  await open('#post/p-fay');
  await page.waitForSelector('.comment');
  assert.equal(await page.locator('[data-act=block-open]').count(), 0);
  await open('#profile');
  await page.waitForSelector('.account-card');
  assert.equal(await page.locator('.account-links').count(), 0);
  step('switch off: no Block or Delete account anywhere');
  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), account_safety: true }; window.__mockdb.save(d); });

  // ——— Block from an artist page ———
  await open(`#artist/m_${CLEO}`);
  await page.click('[data-act=artist-tab][data-v=about]');
  await page.click('[data-act=block-open][data-kind=member]');
  await page.waitForSelector('.safety-sheet');
  assert.match(await page.locator('#modal-title').textContent(), /Block Cleo Marsh\?/);
  assert.match(await page.locator('.safety-sheet').textContent(), /They aren’t told/);
  assert.match(await page.locator('.safety-sheet').textContent(), /report the post or comment too/, 'a member-page block has no post to send');
  await page.click('[data-act=block-confirm]');
  await toastSays(/Blocked/);
  assert.deepEqual((await db()).blocks.map((b) => [b.user, b.blocked]), [[BEN, CLEO]]);
  await page.waitForSelector('[data-act=unblock-member]');
  assert.match(await page.locator('[data-act=unblock-member]').textContent(), /Unblock Cleo Marsh/);
  step('block a member from their artist page; the link turns into Unblock');

  await open('#community');
  await page.waitForSelector('.post');
  let feed = await page.locator('#view').textContent();
  assert.doesNotMatch(feed, /Cleo’s studio today/, 'a blocked member’s posts are gone');
  assert.match(feed, /Dee’s first post/);
  step('their posts disappear from the Community feed');

  // ——— Block the author of a comment ———
  await open('#post/p-fay');
  await page.waitForSelector('.comment');
  await page.click('.comment [data-act=block-open][data-kind=comment]');
  assert.match(await page.locator('#modal-title').textContent(), /Block Dee Park\?/);
  assert.match(await page.locator('.safety-sheet').textContent(), /also sent to our moderators/);
  await page.click('[data-act=block-confirm]');
  await toastSays(/Blocked/);
  await page.waitForFunction(() => !/Dee replies rudely/.test(document.querySelector('#view')?.textContent || ''));
  const sent = ((await db()).contentReports || []).filter((r) => r.kind === 'comment' && r.reporter === BEN);
  assert.equal(sent.length, 1, 'blocking from a comment tells the moderators (App Review 1.2)');
  assert.match(sent[0].reason, /Blocked the author/);
  await open('#community');
  await page.waitForSelector('.post');
  feed = await page.locator('#view').textContent();
  assert.doesNotMatch(feed, /Dee’s first post/);
  assert.match(feed, /Fay asks about glazes/);
  assert.equal(await page.locator(`.post[data-post="p-fay"] [data-act=block-open]`).count(), 1, 'posts by others offer Block next to Report');
  step('block a comment’s author: their comment and posts disappear');

  // ——— Blocked members: see and undo ———
  await open('#profile');
  await page.click('.account-card [data-act=blocked-members]');
  await page.waitForSelector('.blocked-list li');
  assert.equal(await page.locator('.blocked-list li').count(), 2);
  assert.match(await page.locator('.blocked-list').textContent(), /Dee Park.*Cleo Marsh/s);
  await page.click(`.blocked-list [data-act=unblock-member][data-id="${CLEO}"]`);
  await toastSays(/Unblocked/);
  await page.waitForFunction(() => document.querySelectorAll('.blocked-list li').length === 1);
  assert.deepEqual((await db()).blocks.map((b) => b.blocked), [DEE]);
  await open('#community');
  await page.waitForSelector('.post');
  assert.match(await page.locator('#view').textContent(), /Cleo’s studio today/, 'unblocked: their posts are back');
  step('Blocked members lists everyone you blocked; Unblock brings them back');

  // ——— Delete account: refused while a paid plan is active ———
  await page.evaluate((u) => { const d = window.__mockdb.load(); (d.subs ||= {})[u] = { source: 'billing', status: 'active', plan: 'pro' }; window.__mockdb.save(d); }, BEN);
  await open('#profile');
  await page.click('.account-card [data-act=delete-account]');
  await page.waitForSelector('.delete-blocker');
  assert.match(await page.locator('.delete-blocker').textContent(), /Cancel your paid plan first/);
  assert.equal(await page.locator('[data-act=delete-account-confirm]').count(), 0, 'no delete button while something blocks it');
  assert.ok((await db()).profiles[BEN], 'nothing deleted');
  step('a paid plan blocks deletion, with the reason and a way to contact us');

  // ——— Delete account ———
  await page.evaluate((u) => { const d = window.__mockdb.load(); delete d.subs[u]; window.__mockdb.save(d); }, BEN);
  await open('#profile');
  await page.click('.account-card [data-act=delete-account]');
  await page.waitForSelector('#delete-account-form');
  assert.match(await page.locator('#delete-account-form').textContent(), /permanently deletes your account.*can’t be undone/s);
  await page.fill('#delete-confirm', 'delete');
  await page.click('[data-act=delete-account-confirm]');
  assert.match(await page.locator('#delete-error').textContent(), /Type DELETE in capital letters/);
  assert.ok((await db()).profiles[BEN], 'a wrong word deletes nothing');
  await page.fill('#delete-confirm', 'DELETE');
  await page.click('[data-act=delete-account-confirm]');
  await toastSays(/Your account was deleted/);
  const after = await db();
  assert.equal(after.profiles[BEN], undefined, 'the profile is gone');
  assert.equal((after.blocks || []).filter((b) => b.user === BEN).length, 0, 'and the blocks with it');
  assert.equal(after.audit[0].action, 'account.deleted');
  await open('#profile');
  await page.waitForSelector('.account-card.is-invite');
  step('delete account: type DELETE, everything is removed and you are signed out');

  // ——— Spanish ———
  await page.evaluate((u) => { localStorage.setItem('abremi:lang', 'es'); sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); }, FAY);
  await open('#profile');
  await page.waitForSelector('.account-links');
  assert.match(await page.locator('.account-links').textContent(), /Miembros bloqueados.*Eliminar cuenta/s);
  step('translated (Spanish)');

  assert.deepEqual(errors, []);
  console.log('All Safety e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
