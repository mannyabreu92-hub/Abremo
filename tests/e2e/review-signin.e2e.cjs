// End-to-end test of "Sign in with a password" (switch review_sign_in, 0043), for the App Store review
// account. Off by default; members keep the emailed code either way.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const step = (name) => console.log(`✓ ${name}`);
const EMAIL = 'review@abremi.app';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(mock);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const setDb = (fn, arg) => page.evaluate(([src, a]) => { const d = window.__mockdb.load(); new Function('d', 'a', src)(d, a); window.__mockdb.save(d); }, [fn, arg]);
  const openSignIn = async () => {
    await page.goto(BASE + '#profile'); await page.reload();
    await page.waitForSelector('.account-card [data-act=sign-in]');
    await page.click('.account-card [data-act=sign-in]');
    await page.waitForSelector('#auth-email');
  };

  await page.goto(BASE + '#home');
  await page.waitForFunction(() => window.__mockdb);
  await setDb('d.passwords = { [a]: "correct horse 42" };', EMAIL);

  // ——— Off (the default): only the emailed code ———
  await openSignIn();
  assert.equal(await page.locator('[data-act=auth-password]').count(), 0);
  step('switch off: no password option');

  // ——— Agreeing to the Terms (App Store 1.2) ———
  assert.match(await page.locator('#sheet-body .auth-terms').textContent(), /By continuing, you agree to the Terms of use, including zero tolerance for objectionable content and abusive members/);
  await page.click('#sheet-body .auth-terms a[href="/terms"]');
  await page.waitForFunction(() => /Zero tolerance for objectionable content and abuse/.test(document.querySelector('.legal-page')?.textContent || ''));
  assert.equal(await page.locator('#sheet-body .auth-terms').isVisible().catch(() => false), false, 'the sign-in sheet closes');
  step('sign-in shows the Terms agreement and its link opens the Terms');

  // ——— On ———
  await setDb('d.features = { ...(d.features || {}), review_sign_in: true };');
  await openSignIn();
  assert.match(await page.locator('#sheet-body').textContent(), /There’s no password to remember/, 'members still see the emailed code first');
  await page.click('[data-act=auth-password]');
  await page.waitForSelector('#password-form');
  assert.equal(await page.locator('#auth-password').getAttribute('type'), 'password');
  await page.click('[data-act=password-sign-in]');
  assert.match(await page.locator('#password-form .form-error').textContent(), /Enter your email and password/);
  await page.fill('#auth-pw-email', EMAIL);
  await page.fill('#auth-password', 'wrong');
  await page.click('[data-act=password-sign-in]');
  await page.waitForFunction(() => /Email or password is incorrect/.test(document.querySelector('#password-form')?.textContent || ''));
  step('the password form refuses an empty or wrong password');

  await page.click('[data-act=auth-back]');
  await page.waitForSelector('#auth-email');
  await page.click('[data-act=auth-password]');
  await page.fill('#auth-pw-email', EMAIL);
  await page.fill('#auth-password', 'correct horse 42');
  await page.click('[data-act=password-sign-in]');
  await page.waitForFunction((e) => new RegExp(`Signed in[\\s\\S]*${e.replace('.', '\\.')}`).test(document.querySelector('.account-card')?.textContent || ''), EMAIL);
  step('the review account signs in with its password');

  // ——— Spanish ———
  await page.click('[data-act=sign-out]');
  await page.evaluate(() => localStorage.setItem('abremi:lang', 'es'));
  await openSignIn();
  assert.match(await page.locator('[data-act=auth-password]').textContent(), /Iniciar sesión con contraseña/);
  assert.match(await page.locator('#sheet-body .auth-terms').textContent(), /Al continuar, aceptas los Términos de uso, incluida la tolerancia cero/);
  step('translated (Spanish)');

  assert.deepEqual(errors, []);
  console.log('All review sign-in e2e checks passed');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
