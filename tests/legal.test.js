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
