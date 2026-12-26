// End-to-end test of "Post your art" (switch post_your_art, 0049). Switch off: nothing changes.
// Switch on: every member sees the button; a Fan is asked once and lands on the upload form; a
// Collector is told what switching changes first; nothing changes on "Not now"; the upload form asks
// "I made this myself"; guests are asked to sign in first.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);
const FAN = 'u-fia@example.com', COL = 'u-cole@example.com';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  await ctx.addInitScript((u) => { if (!sessionStorage.getItem('pya-started')) { sessionStorage.setItem('pya-started', '1'); sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })); } }, FAN);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const roleOf = async (u) => (await db()).profiles[u]?.role;
  const toastSays = (re) => page.waitForFunction((src) => new RegExp(src).test(document.querySelector('#toast')?.textContent || ''), re.source);
  const signedIn = () => page.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  const open = async (hash) => { await page.goto(BASE + hash); await page.reload(); await page.waitForSelector('#view > *'); };
  const signInAs = (u) => page.evaluate((u) => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: u, email: u.slice(2) })), u);

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await page.evaluate(([fan, col]) => {
    const d = window.__mockdb.load(); const at = '2026-03-10T12:00:00.000Z';
    d.profiles[fan] = { id: fan, name: 'Fia Moss', country: 'US', role: 'fan', created_at: at };
    d.profiles[col] = { id: col, name: 'Cole Ruiz', country: 'US', role: 'collector', created_at: at };
    window.__mockdb.save(d);
  }, [FAN, COL]);

  // ——— Switch off (the default) ———
  await open('#profile');
  await signedIn();
  assert.equal(await page.locator('.post-art-cta').count(), 0);
  assert.equal(await page.locator('.publish-cta').count(), 0, 'fans still see no Publish button');
  await open('#community');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.post-art-cta').count(), 0);
  step('switch off: no Post your art button anywhere');

  await page.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), post_your_art: true }; window.__mockdb.save(d); });

  // ——— A Fan: asked once; Not now changes nothing ———
  await open('#community');
  await page.waitForSelector('.post-art-cta');
  await open('#profile');
  await signedIn();
  await page.click('.post-art-cta');
  await page.waitForSelector('.post-art-sheet');
  const fanSheet = await page.locator('.post-art-sheet').textContent();
  assert.match(fanSheet, /Post as an artist\?/);
  assert.match(fanSheet, /votes count ×3/);
  assert.match(fanSheet, /Only post work you made yourself/);
  await page.click('.post-art-sheet [data-act=close-sheet]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  assert.equal(await roleOf(FAN), 'fan', 'Not now changes nothing');
  step('a Fan sees the button on Me and Community, and one question; Not now changes nothing');

  // ——— Yes: becomes an Artist and lands on the upload form ———
  await page.click('.post-art-cta');
  await page.click('.post-art-sheet [data-act=post-art-confirm]');
  await toastSays(/You’re an artist now/);
  await page.waitForFunction(() => { const f = document.querySelector('#upload'); return f && f.getBoundingClientRect().top < innerHeight; });
  assert.equal(await roleOf(FAN), 'artist');
  assert.equal(await page.locator('.post-art-cta').count(), 0, 'artists get Publish a work instead');
  step('Yes: the Fan becomes an Artist and goes straight to the upload form');

  // ——— "I made this myself" ———
  await page.setInputFiles('#upload input[type=file]', PHOTO);
  await page.fill('#upload [name=title]', 'Window Light');
  await page.click('.intent-card:has(input[value=show])');
  await page.click('#upload-submit');
  assert.match(await page.locator('#upload-status').textContent(), /confirm you made this work yourself/);
  assert.equal(((await db()).uploads || []).length, 0);
  await page.check('#upload [name=ownwork]');
  await page.click('#upload-submit');
  await page.waitForFunction(() => (window.__mockdb.load().uploads || []).some((u) => u.title === 'Window Light'));
  step('the upload asks “I made this myself” before publishing');

  // Several at once: the same box.
  await page.click('[data-act=batch-open]');
  await page.setInputFiles('#batch-files', PHOTO);
  await page.waitForSelector('#batch-own');
  await page.fill('[data-batch="0"][data-k=title]', 'Second Light');
  await page.click('[data-act=batch-publish]');
  await toastSays(/confirm you made this work yourself/);
  assert.equal((await db()).uploads.filter((u) => u.title === 'Second Light').length, 0);
  await page.click('.modal-close');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  step('the several-works upload has the same box');

  // ——— A Collector: told what changes first ———
  await signInAs(COL);
  await open('#profile');
  await signedIn();
  await page.click('.post-art-cta');
  await page.waitForSelector('.post-art-sheet');
  const colSheet = await page.locator('.post-art-sheet').textContent();
  assert.match(colSheet, /Posting means switching to Artist/);
  assert.match(colSheet, /×3 instead of ×9/);
  assert.match(colSheet, /verified Collector\. Only a moderator can give it back/);
  assert.match(colSheet, /Nothing changes unless you choose it/);
  await page.click('.post-art-sheet [data-act=close-sheet]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  assert.equal(await roleOf(COL), 'collector', 'Not now keeps the Collector role');
  await page.click('.post-art-cta');
  await page.click('.post-art-sheet [data-act=post-art-confirm]');
  await page.waitForSelector('#upload');
  assert.equal(await roleOf(COL), 'artist');
  step('a Collector sees what switching changes (×3 instead of ×9, verified status) and chooses');

  // ——— A guest: signs in first ———
  const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await guestCtx.addInitScript(mock);
  const guest = await guestCtx.newPage();
  guest.on('pageerror', (e) => errors.push(e.message));
  await guest.goto(BASE + '#home');
  await guest.waitForFunction(() => window.__mockdb);
  await guest.evaluate(() => { const d = window.__mockdb.load(); d.features = { ...(d.features || {}), post_your_art: true }; window.__mockdb.save(d); });
  await guest.goto(BASE + '#profile'); await guest.reload();
  await guest.waitForSelector('.post-art-cta');
  await guest.click('.post-art-cta');
  await guest.waitForSelector('.post-art-sheet');
  assert.match(await guest.locator('.post-art-sheet').textContent(), /Sign in and post/);
  await guest.click('.post-art-sheet [data-act=post-art-confirm]');
  await guest.waitForSelector('#signin-email, [data-act=send-link], .auth-form, #auth-email', { timeout: 10000 });
  assert.ok(await guest.evaluate(() => Boolean(localStorage.getItem('abremi:post-art'))), 'remembers to ask again after sign-in');
  step('a guest is asked to sign in first');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('post your art: all good');
})().catch((e) => { console.error(e); process.exit(1); });
