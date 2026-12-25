// End-to-end test of finding members and messaging them (switch member_messages, 0048; needs
// member_pages). Switch off: nothing shows. Switch on: Search finds members by name, a member page
// has Message, new accounts wait 3 days, the inbox shows unread, replies, block stops messages,
// report, and private pages can't be found.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const BEN = 'u-ben@example.com', DEE = 'u-dee@example.com', FAY = 'u-fay@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => { if (!sessionStorage.getItem('mm-started')) { sessionStorage.setItem('mm-started', '1'); sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); } }, BEN);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Rude messages' : undefined));
  const db = () => page.evaluate(() => window.__mockdb.load());
  const toastSays = (re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const edit = (fn, arg) => page.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [`(${fn})(d, a)`, arg]);
  const signInAs = async (u) => { await page.evaluate((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), u); };
  // Types into Search. Members only show once sign-in has finished, so it types again until the
  // members part appears (unless the switch is off, when it never does).
  const search = async (q, { off = false } = {}) => {
    if (!(await page.locator('#search-input').isVisible())) await page.click('[data-act=open-search]');
    await page.waitForSelector('#search-input');
    for (let i = 0; i < 20; i++) {
      await page.fill('#search-input', '');
      await page.fill('#search-input', q);
      if (off) return;
      await page.waitForTimeout(400);
      if (await page.locator('#search-members').count()) return;
    }
    throw new Error('member search never appeared');
  };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await edit((d, ids) => {
    const [ben, dee, fay] = ids;
    const at = '2026-03-10T12:00:00.000Z';
    d.profiles[ben] = { id: ben, name: 'Ben Okafor', country: 'GB', role: 'fan', created_at: at };
    d.profiles[dee] = { id: dee, name: 'Dee Park', country: 'US', role: 'collector', created_at: at };
    d.profiles[fay] = { id: fay, name: 'Fay Lund', country: 'US', role: 'fan', created_at: at, public_page: false };
  }, [BEN, DEE, FAY]);

  // ——— Switch off (the default) ———
  await open('#profile');
  await page.waitForSelector('.quick-links');
  assert.equal(await page.locator('.quick-link[href="#messages"]').count(), 0);
  await search('Dee', { off: true });
  await page.waitForTimeout(1000);
  assert.equal(await page.locator('#search-members .member-result').count(), 0);
  await open('#messages');
  assert.equal(await page.locator('.member-inbox').count(), 0, 'no inbox when off');
  step('switch off: no Messages link, Search shows no members, #messages is not found');

  await edit((d) => { d.features = { ...(d.features || {}), member_pages: true, member_messages: true, account_safety: true }; });

  // ——— Search finds members; private pages don't show ———
  await open('#home');
  await search('dee');
  await page.waitForSelector('#search-members .member-result');
  const found = await page.locator('#search-members').textContent();
  assert.match(found, /Dee Park/);
  assert.match(found, /Collector/);
  assert.doesNotMatch(found, /example\.com/, 'no email');
  await search('fay');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#search-members .member-result').count(), 0, 'a private page can’t be found');
  await search('dee');
  await page.waitForSelector('#search-members .member-result');
  await page.click('#search-members .member-result');
  await page.waitForSelector('.member-page');
  step('Search finds members by name (not private pages, no emails) and opens their page');

  // ——— New accounts wait 3 days ———
  await edit((d, u) => { d.profiles[u].created_at = new Date().toISOString(); }, BEN);
  await page.reload();
  await page.waitForSelector('.member-page [data-act=member-message]');
  await page.click('.member-page [data-act=member-message]');
  await page.waitForSelector('#member-message-form');
  await page.click('[data-act=member-message-send]');
  await page.waitForFunction(() => /Write a message first/.test(document.querySelector('#member-message-form')?.textContent || ''));
  await page.fill('#member-message-body', 'Hi Dee!');
  await page.click('[data-act=member-message-send]');
  await page.waitForFunction(() => /after 3 days/.test(document.querySelector('#member-message-form .form-error')?.textContent || ''));
  assert.equal(await page.inputValue('#member-message-body'), 'Hi Dee!', 'the message is kept');
  assert.equal(((await db()).memberThreads || []).length, 0);
  step('a brand-new account can’t start a conversation yet (3-day rule), and the text is kept');

  // ——— Message sends ———
  await edit((d, u) => { d.profiles[u].created_at = '2026-03-10T12:00:00.000Z'; }, BEN);
  await page.reload();
  await page.waitForSelector('.member-page [data-act=member-message]');
  await page.click('.member-page [data-act=member-message]');
  await page.fill('#member-message-body', 'Hi Dee! I love your seascapes.');
  await page.click('[data-act=member-message-send]');
  await page.waitForSelector('.member-chat .message.is-mine');
  assert.match(page.url(), /#chat\//);
  assert.match(await page.locator('.member-chat').textContent(), /I love your seascapes/);
  let d = await db();
  assert.equal(d.memberThreads.length, 1);
  assert.equal(d.notifications.filter((n) => n.user_id === DEE && n.kind === 'message').length, 1);
  const chatUrl = page.url();
  step('Message on a member page starts a private conversation and notifies them');

  // ——— The other member: inbox, unread, reply ———
  await signInAs(DEE);
  await open('#profile');
  await page.click('.quick-link[href="#messages"]');
  await page.waitForSelector('.member-inbox .inquiry-row');
  assert.equal(await page.locator('.member-inbox .inquiry-row.is-unread').count(), 1);
  assert.match(await page.locator('.member-inbox').textContent(), /Ben Okafor[\s\S]*I love your seascapes/);
  await page.click('.member-inbox .inquiry-row');
  await page.waitForSelector('.member-chat');
  await page.fill('#chat-body', 'Thank you, Ben!');
  await page.click('[data-act=chat-send]');
  await page.waitForFunction(() => document.querySelectorAll('.member-chat .message.is-mine').length === 1);
  d = await db();
  assert.equal(d.memberThreads[0].messages.length, 2);
  await open('#messages');
  await page.waitForSelector('.member-inbox .inquiry-row');
  assert.equal(await page.locator('.member-inbox .inquiry-row.is-unread').count(), 0, 'read after opening');
  step('the other member sees it in Messages as New, opens it and replies');

  // ——— Fay (private page) can't be messaged; strangers can't read the conversation ———
  await signInAs(FAY);
  await page.goto(chatUrl); await page.reload();
  await page.waitForSelector('.empty-state');
  assert.match(await page.locator('#view').textContent(), /Conversation not found/);
  step('only the two people in a conversation can open it');

  // ——— Report, then block ———
  await signInAs(BEN);
  await page.goto(chatUrl); await page.reload();
  await page.waitForSelector('.member-chat [data-act=chat-report]');
  assert.match(await page.locator('.member-chat').textContent(), /Thank you, Ben/);
  await page.click('.member-chat [data-act=chat-report]');
  await toastSays(/Reported/);
  assert.equal((await db()).memberThreadReports.length, 1);
  await page.click('.member-chat [data-act=chat-block]');
  await toastSays(/Blocked/);
  await page.waitForFunction(() => !document.querySelector('#chat-form'));
  assert.match(await page.locator('.member-chat').textContent(), /Neither of you can send messages/);
  await signInAs(DEE);
  await page.goto(chatUrl); await page.reload();
  await page.waitForSelector('.member-chat');
  assert.equal(await page.locator('#chat-form').count(), 0, 'the blocked member can’t write either');
  await open('#home');
  await search('ben');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#search-members .member-result').count(), 0, 'blocked members don’t find each other');
  step('report a conversation; block stops messages both ways and hides you from Search');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('member messages: all good');
})().catch((e) => { console.error(e); process.exit(1); });
