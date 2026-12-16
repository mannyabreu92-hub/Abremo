// Terms and Privacy: the buying and refund rules, and what each page says while sales are off or on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { termsPage, privacyPage } from '../src/ui/views/legal.js';
import { useDictionary } from '../src/ui/i18n.js';

test('the Terms always state the refund policy the owner chose', () => {
  for (const salesOn of [false, true]) {
    const html = termsPage({ salesOn });
    assert.match(html, /Buying and refunds/);
    assert.match(html, /final sale: there are no returns because you changed your mind/);
    assert.match(html, /Report a problem on the order \(Orders page\) within 14 days of delivery\. A moderator reviews every report/);
    assert.match(html, /full refund, including Abremi’s commission, and the artist pays to ship the work back/);
    assert.match(html, /Import duties and customs fees .* paid by the buyer/);
  }
});

test('while sales are off the pages say so; when on they describe Stripe checkout', () => {
  const off = termsPage();
  assert.match(off, /Sales are switched off/);
  assert.match(off, /Sales are not open yet\. When they open, these rules apply/);
  const on = termsPage({ salesOn: true });
  assert.doesNotMatch(on, /Sales are switched off|Sales are not open yet/);
  assert.match(on, /A purchase happens only when you pay with the Buy button/);
  assert.match(privacyPage(), /Sales are switched off/);
  const p = privacyPage({ salesOn: true });
  assert.doesNotMatch(p, /Sales are switched off/);
  assert.match(p, /Abremi never sees or stores your card details/);
  assert.match(p, /shown only to you and the artist/);
});

test('the refund rules are translated', async () => {
  for (const lang of ['es', 'fr', 'pt', 'zh']) {
    const { default: dict } = await import(`../src/i18n/${lang}.js`);
    useDictionary(lang, dict);
    const html = termsPage({ salesOn: true }) + privacyPage({ salesOn: true });
    assert.doesNotMatch(html, /final sale|Buying and refunds|card details/, `${lang} is fully translated`);
  }
  useDictionary('en', {});
});

test('the Terms state zero tolerance for objectionable content and abuse (App Store 1.2)', () => {
  const off = termsPage();
  assert.match(off, /Zero tolerance for objectionable content and abuse/);
  assert.match(off, /By signing in, you agree to these terms/);
  assert.match(off, /We act on reports within 24 hours/);
  assert.match(off, /Artistic nudity is allowed in fine art/);
  assert.match(off, /Pornographic or sexually explicit content is not/);
  assert.match(off, /at their discretion and without notice/);
  assert.doesNotMatch(off, /You can block any member|Deleting your account/, 'blocking and deleting are described only once the switch shows them');
  const on = termsPage({ safety: true });
  assert.match(on, /You can block any member/);
  assert.match(on, /Deleting your account/);
  assert.match(privacyPage(), /have your account deleted, contact us/);
  assert.match(privacyPage({ safety: true }), /delete your account yourself from the Me page/);
});

test('the zero-tolerance rules are translated', async () => {
  for (const lang of ['es', 'fr', 'pt', 'zh']) {
    const { default: dict } = await import(`../src/i18n/${lang}.js`);
    useDictionary(lang, dict);
    const html = termsPage({ safety: true }) + privacyPage({ safety: true });
    assert.doesNotMatch(html, /Zero tolerance|zero tolerance|You can block|Deleting your account|from the Me page/, `${lang} is fully translated`);
  }
  useDictionary('en', {});
});

test('signing in shows the agreement to the Terms, with a link, on the email and password forms', async () => {
  const { signInHTML } = await import('../src/ui/views/account.js');
  const auth = { stage: 'email', email: '', busy: false, error: '' };
  for (const html of [
    signInHTML({ auth, standalone: false, local: 0, inviteRequired: false }),
    signInHTML({ auth: { ...auth, stage: 'password' }, standalone: false, local: 0, inviteRequired: false, passwordSignIn: true }),
  ]) {
    assert.match(html, /By continuing, you agree to the <a href="\/terms">Terms of use<\/a>, including zero tolerance for objectionable content and abusive members\./);
  }
});
