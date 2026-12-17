// "Contains nudity" (switch nudity_filter, migration 0044): the checkbox and the blur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ArtImage, setArtVeil } from '../src/ui/components.js';
import { artworkEditForm, nudityCheckHTML } from '../src/ui/views/forms.js';
import { useDictionary } from '../src/ui/i18n.js';

const work = { id: 'u_1', title: 'Figure Study', category: 'oil', style: 'Realism', medium: 'Oil', year: 2026, image: 'https://example.com/a.webp', thumb: 'https://example.com/a-t.webp', width: 300, height: 400 };

test('a work is blurred, with a label, only when the app says so', () => {
  setArtVeil(() => '');
  assert.doesNotMatch(ArtImage(work), /art-veil/);
  setArtVeil((w) => (w.id === 'u_1' ? 'Contains nudity' : ''));
  const html = ArtImage(work);
  assert.match(html, /<span class="art-veil"><img class="art-img is-photo"/);
  assert.match(html, /art-veil-label.*Contains nudity/s);
  assert.doesNotMatch(ArtImage({ ...work, id: 'u_2' }), /art-veil/);
  setArtVeil(() => '');
});

test('the checkbox explains the rules, and the edit form shows it only with the switch on', () => {
  const box = nudityCheckHTML('nudity', true, 'edit-nudity');
  assert.match(box, /name="nudity" id="edit-nudity" value="1" checked> Contains nudity/);
  assert.match(box, /Sexually explicit content is not allowed on Abremi/);
  assert.doesNotMatch(nudityCheckHTML('nudity', false), /checked/);
  assert.doesNotMatch(artworkEditForm(work), /edit-nudity/, 'switch off: no checkbox');
  assert.match(artworkEditForm(work, { nudity: false }), /id="edit-nudity" value="1">/);
  assert.match(artworkEditForm(work, { nudity: true }), /id="edit-nudity" value="1" checked>/);
});

test('the checkbox is translated', async () => {
  for (const [lang, word] of [['es', 'Contiene desnudos'], ['fr', 'Contient de la nudité'], ['pt', 'Contém nudez'], ['zh', '含有裸体']]) {
    const dict = (await import(`../src/i18n/${lang}.js`)).default;
    useDictionary(lang, dict);
    assert.match(nudityCheckHTML('nudity', false), new RegExp(word));
  }
  useDictionary('en', {});
});
