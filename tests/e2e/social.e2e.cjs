// End-to-end test of the Community against the stand-in backend: posts (text, photo, an attached
// work), likes, comments on posts and works, reports that hide a post until a moderator decides,
// deleting, the artist page's Posts tab, artist-to-artist messages and the Home section.
// Needs a running server (npm start) and Playwright:  node tests/e2e/social.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const toastSays = (page, re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast').textContent), re.source);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(mock);
  const open = async (user, viewport) => {
    const p = await ctx.newPage();
    if (viewport) await p.setViewportSize(viewport);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    p.on('dialog', (d) => d.accept());
    if (user) await p.addInitScript((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), user);
    return p;
  };
  const publish = async (p, title) => {
    await p.goto(BASE + '#profile');
    await p.waitForSelector('#upload');
    await p.setInputFiles('#upload input[type=file]', PHOTO);
    await p.fill('#upload [name=title]', title);
    await p.fill('#upload [name=price]', '900');
    const before = await p.locator('#studio .work-row').count();
    await p.click('#upload-submit');
    await p.waitForFunction((n) => document.querySelectorAll('#studio .work-row').length > n, before);
  };
  const old = new Date(Date.now() - 30 * 864e5).toISOString();

  // ——— Ana, an artist with a work; Ben, a fan; Cleo, another artist; three more members ———
  const ana = await open('u-ana@example.com');
  await ana.goto(BASE + '#profile');
  await ana.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  await ana.click('[data-act=set-role][data-v=artist]');
  await ana.waitForSelector('#upload');
  await publish(ana, 'Harbour');
  const db = () => ana.evaluate(() => window.__mockdb.load());
  const work = (await db()).uploads[0].id;
  await ana.evaluate((at) => {
    const d = window.__mockdb.load();
    d.profiles['u-ana@example.com'].name = 'Ana Ruiz';
    d.profiles['u-ana@example.com'].created_at = at;
    d.profiles['u-ben@example.com'] = { id: 'u-ben@example.com', name: 'Ben Okafor', country: 'GB', role: 'fan', created_at: at };
    d.profiles['u-cleo@example.com'] = { id: 'u-cleo@example.com', name: 'Cleo Marsh', country: 'US', role: 'artist', created_at: at };
    d.artists['m_u-cleo@example.com'] = { id: 'm_u-cleo@example.com', name: 'Cleo Marsh', country: 'US', created_at: at };
    for (const n of ['dee', 'eli', 'fay']) d.profiles[`u-${n}@example.com`] = { id: `u-${n}@example.com`, name: n.toUpperCase(), country: 'US', role: 'fan', created_at: at };
    d.admins = ['u-mod@example.com'];
    window.__mockdb.save(d);
  }, old);

  // ——— Ana posts a photo with her work attached ———
  await ana.goto(BASE + '#community');
  await ana.waitForSelector('#composer');
  await ana.click('[data-act=post-submit]');
  assert.match(await ana.locator('#post-error').textContent(), /Write something or add a photo/);
  await ana.fill('#post-body', 'Second layer of glaze on Harbour today.\nAlmost there.');
  await ana.setInputFiles('#post-photo', PHOTO);
  await ana.waitForSelector('#post-photo-preview:not([hidden])');
  assert.equal(await ana.locator('#post-body').inputValue(), 'Second layer of glaze on Harbour today.\nAlmost there.', 'typed text survives the redraw');
  await ana.selectOption('#post-artwork', work);
  await ana.click('[data-act=post-submit]');
  await toastSays(ana, /Posted/);
  await ana.waitForSelector('.post .post-image');
  assert.match(await ana.locator('.post').first().textContent(), /Ana Ruiz.*Artist.*Second layer of glaze.*Harbour/s);
  assert.equal(await ana.locator('#post-body').inputValue(), '', 'the composer is cleared');
  const post = (await db()).posts[0].id;
  step('an artist posts a studio update with a photo and one of their works');

  // ——— Ben (a fan) likes it and comments; fans post text only ———
  const ben = await open('u-ben@example.com');
  await ben.goto(BASE + '#community');
  await ben.waitForSelector('.post');
  assert.equal(await ben.locator('#post-photo').count(), 0, 'fans post text, not photos');
  await ben.click(`.post [data-act=post-like][data-id="${post}"]`);
  await ben.waitForFunction(() => document.querySelector('.post-like')?.getAttribute('aria-pressed') === 'true' && document.querySelector('.post-like span').textContent === '1');
  await ben.click('.post a.post-count');
  await ben.waitForSelector('.post-page .comments');
  await ben.fill(`#comment-body-post-${post}`, 'The light on the water is beautiful.');
  await ben.click('.post-page [data-act=comment-submit]');
  await ben.waitForSelector('.comment');
  assert.match(await ben.locator('.comments').textContent(), /1 comment.*Ben Okafor.*The light on the water/s);
  let d = await db();
  assert.ok(d.notifications.some((n) => n.user_id === 'u-ana@example.com' && n.kind === 'comment' && n.link === `post/${post}`), 'the author is notified');
  assert.equal(d.postLikes.length, 1);
  step('a fan likes the post and comments; the artist is notified');

  // ——— Comments on the work itself ———
  await ben.goto(BASE + `#art/${work}`);
  await ben.waitForSelector('.artwork-page .comments');
  await ben.fill(`#comment-body-art-${work}`, 'Would love to see this in person.');
  await ben.click('.artwork-page [data-act=comment-submit]');
  await ben.waitForFunction(() => /Would love to see this in person/.test(document.querySelector('.artwork-page .comments')?.textContent || ''));
  step('members comment on artworks too');

  // ——— Ana's artist page has a Posts tab; Home shows recent posts ———
  await ben.goto(BASE + `#artist/${encodeURIComponent('m_u-ana@example.com')}`);
  await ben.waitForSelector('[data-act=artist-tab][data-v=posts]');
  assert.equal(await ben.locator('[data-act=artist-message]').count(), 0, 'only artists can message artists');
  await ben.click('[data-act=artist-tab][data-v=posts]');
  await ben.waitForSelector('.artist-page .post');
  await ben.goto(BASE + '#home');
  await ben.waitForSelector('.home-community .post');
  assert.match(await ben.locator('.home-community').textContent(), /From the studios.*Second layer of glaze/s);
  step('the artist page has a Posts tab, and Home shows recent posts');

  // ——— Three reports hide the post; a moderator shows it again ———
  for (const n of ['ben', 'dee', 'eli']) {
    const p = n === 'ben' ? ben : await open(`u-${n}@example.com`);
    await p.goto(BASE + `#post/${post}`);
    await p.waitForSelector('.post-page [data-act=content-report][data-kind=post]');
    await p.click('.post-page [data-act=content-report][data-kind=post]');
    await p.waitForSelector('#report-form');
    await p.fill('#report-reason', 'Spam test');
    await p.click('[data-act=report-send]');
    await toastSays(p, /moderator will review/);
  }
  const fay = await open('u-fay@example.com');
  await fay.goto(BASE + `#post/${post}`);
  await fay.waitForSelector('.post-page .empty, .post-page .empty-state');
  assert.match(await fay.locator('.post-page').textContent(), /Post not found/);
  await ana.goto(BASE + `#post/${post}`);
  await ana.reload();
  await ana.waitForSelector('.post-page .post.is-hidden');
  assert.match(await ana.locator('.post-page').textContent(), /Hidden while a moderator reviews reports/);
  const mod = await open('u-mod@example.com');
  await mod.goto(BASE + '#admin');
  await mod.waitForSelector('#admin-posts [data-act=content-resolve]');
  assert.match(await mod.locator('#admin-posts').textContent(), /Post · 3 reports · hidden now.*Ana Ruiz.*Spam test/s);
  await mod.click('#admin-posts [data-act=content-resolve][data-v=show]');
  await mod.waitForFunction(() => /No reported posts or comments/.test(document.querySelector('#admin-posts')?.textContent || ''));
  await fay.reload();
  await fay.waitForSelector('.post-page .post:not(.is-hidden)');
  step('three reports hide a post (the author still sees it); a moderator shows it again');

  // ——— Artist to artist ———
  const cleo = await open('u-cleo@example.com');
  await cleo.goto(BASE + `#artist/${encodeURIComponent('m_u-ana@example.com')}`);
  await cleo.waitForSelector('[data-act=artist-message]');
  await cleo.click('[data-act=artist-message]');
  await cleo.waitForSelector('#inquiry-form');
  assert.equal(await cleo.locator('#inquiry-kind').inputValue(), 'collaboration');
  assert.match(await cleo.locator('#inquiry-form').textContent(), /Artist to artist/);
  await cleo.fill('#inquiry-message', 'Would you like to share a booth at the spring fair?');
  await cleo.click('[data-act=send-inquiry]');
  await cleo.waitForSelector('.thread .message.is-mine');
  d = await db();
  assert.ok(d.notifications.some((n) => n.user_id === 'u-ana@example.com' && /Cleo Marsh, a fellow artist, sent you a message/.test(n.title)));
  assert.ok(d.inquiries.some((q) => q.kind === 'collaboration' && q.sender === 'u-cleo@example.com'));
  step('artists message other artists from their page, through the private inbox');

  // ——— Discover artists (step 2): suggestions by medium and country, never popularity ———
  await publish(cleo, 'Salt Flats');
  await ana.goto(BASE + '#artists');
  await ana.reload();
  await ana.waitForSelector('.artists a[href="#community/artists"]');
  await ana.click('.artists a[href="#community/artists"]');
  await ana.waitForSelector('.discover-artists');
  assert.equal(await ana.locator('#composer').count(), 0, 'no composer on the discovery tab');
  assert.match(await ana.locator('.discover-artists').textContent(), /Suggested for you.*Never by popularity or paid plans/s);
  const cleoCard = ana.locator('.discover-artists .artist-card', { hasText: 'Cleo Marsh' });
  await cleoCard.waitFor();
  assert.ok(await cleoCard.locator('.artist-card-signals .tag').count() >= 1, 'each suggestion says why');
  assert.match(await ana.locator('.discover-artists .art-grid').textContent(), /Salt Flats/, 'new work from artists you don’t follow');
  assert.doesNotMatch(await ana.locator('.discover-artists').textContent(), /Harbour/, 'never your own work');
  await cleoCard.locator('[data-act=follow]').click();
  await ana.waitForFunction(() => !/Cleo Marsh/.test(document.querySelector('.discover-artists')?.textContent || ''));
  await ana.waitForFunction(() => window.__mockdb.load().follows.some((f) => f.user_id === 'u-ana@example.com' && f.artist_id === 'm_u-cleo@example.com'));
  await ana.click('[data-act=feed-scope][data-v=all]');
  await ana.waitForSelector('#composer');
  step('artists find other artists by medium and country, with reasons, and follow them from the list');

  // ——— Deleting ———
  await ana.goto(BASE + '#community');
  await ana.reload();
  await ana.waitForSelector(`.post [data-act=post-delete][data-id="${post}"]`);
  await ana.click(`.post [data-act=post-delete][data-id="${post}"]`);
  await toastSays(ana, /Post deleted/);
  await ana.waitForFunction(() => !document.querySelector('.post'));
  d = await db();
  assert.equal(d.posts.length, 0);
  assert.equal(d.comments.filter((c) => c.post).length, 0, 'its comments go with it');
  step('authors delete their posts, with their comments');

  // ——— Rankings untouched; phones; signed out ———
  assert.equal(JSON.stringify(Object.keys(d)).includes('scores'), false);
  const phone = await open(null, { width: 360, height: 780 });
  await phone.goto(BASE + '#community');
  await phone.waitForSelector('.community');
  assert.match(await phone.locator('.community').textContent(), /Sign in to post and comment/);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 360);
  const anaPhone = await open('u-ana@example.com', { width: 360, height: 780 });
  await anaPhone.goto(BASE + '#community');
  await anaPhone.waitForSelector('#composer');
  assert.equal(await anaPhone.evaluate(() => document.documentElement.scrollWidth), 360);
  step('guests can read and are asked to sign in; it fits a 360px phone');

  assert.deepEqual(errors, []);
  console.log('All community (social) e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
