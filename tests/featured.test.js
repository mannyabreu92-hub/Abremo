// Featured artists from the book: the data, the language rules, the views and the Google-readable pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { textFor, headFor, shownLang, isFeaturedSlug, FEATURED_DIR } from '../src/core/featured.js';
import { createShare } from '../api/share.js';
import { sitemapXML } from '../api/sitemap.js';
import { useDictionary } from '../src/ui/i18n.js';
import { featuredPage, featuredArtistPage } from '../src/ui/views/featured.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../${FEATURED_DIR}/${f}`, import.meta.url), 'utf8'));
const index = read('index.json');

test('featured: 84 artists from the book, each with its critique in English, Spanish and French, and nothing for sale', () => {
  assert.equal(index.length, 84);
  const files = readdirSync(new URL(`../${FEATURED_DIR}/`, import.meta.url)).filter((f) => f !== 'index.json');
  assert.equal(files.length, 84, 'one file per artist');
  const slugs = new Set();
  for (const e of index) {
    assert.ok(isFeaturedSlug(e.slug), e.slug);
    assert.ok(!slugs.has(e.slug), `duplicate ${e.slug}`); slugs.add(e.slug);
    const a = read(`${e.slug}.json`);
    assert.equal(a.name, e.name);
    assert.deepEqual(Object.keys(a.text).sort(), ['en', 'es', 'fr'], `${e.name} in three languages`);
    for (const [l, x] of Object.entries(a.text)) {
      assert.ok(x.head && x.paras.length >= 3, `${e.name} ${l}: a headline and the critique`);
      assert.equal(x.paras.length, a.text[a.original].paras.length, `${e.name} ${l}: paragraph for paragraph`);
      assert.equal(x.head, e.head[l]);
    }
    const raw = JSON.stringify(a);
    assert.doesNotMatch(raw, /startBid|price|"\$|US\$|@[a-z]+\.[a-z]|wa\.me|\+1 ?\(?8[024]9/i, `${e.name}: no prices or contact details`);
    assert.doesNotMatch(raw, /<script|<\/?[a-z]+[ >]/i, `${e.name}: plain text only`);
  }
  assert.equal(index.find((e) => e.name === 'Roberto Herrera').original, 'es', 'the one critique the book prints in Spanish');
});

test('featured: the viewer’s language when the book or the museum has it, else English', () => {
  assert.equal(shownLang(['en', 'es', 'fr'], 'es'), 'es');
  assert.equal(shownLang(['en', 'es', 'fr'], 'zh'), 'en');
  assert.equal(shownLang(['es'], 'pt'), 'es');
  const a = { slug: 'x', name: 'X', original: 'es', text: { es: { head: 'Hola', paras: ['a'] }, en: { head: 'Hello', paras: ['b'] } } };
  assert.deepEqual(textFor(a, 'es'), { lang: 'es', head: 'Hola', paras: ['a'], translated: false });
  assert.equal(textFor(a, 'en').translated, true);
  assert.equal(headFor({ head: { en: 'E', es: 'S' } }, 'fr'), 'E');
  assert.equal(isFeaturedSlug('../index'), false);
});

test('featured views: credit, disclosure, not members, original one tap away; escaped', () => {
  useDictionary('en', {});
  const list = featuredPage(index);
  assert.equal((list.match(/class="movement-card master-card featured-card"/g) || []).length, 84);
  assert.doesNotMatch(list, /Used with the author’s permission|relative of Abremi’s founder/, 'no credit or family line');
  assert.match(list, /not Abremi members unless they join/);
  assert.doesNotMatch(list, /price|\$/i);
  const herrera = read('roberto-herrera.json');
  const page = featuredArtistPage(herrera, { next: index[0] });
  assert.match(page, /Translation by Museo Abreu\. The book prints this text in Spanish\./);
  assert.match(page, /<details class="master-original" lang="es">/);
  useDictionary('es', {});
  assert.doesNotMatch(featuredArtistPage(herrera), /master-original/, 'in Spanish it is the original: nothing to unfold');
  useDictionary('en', {});
  const evil = featuredArtistPage({ slug: 'x', name: '<img src=x>', original: 'en', text: { en: { head: '<b>', paras: ['<script>'] } } });
  assert.doesNotMatch(evil, /<img src=x>|<script>/);
  assert.match(featuredArtistPage(false), /Artist not found/);
});

test('featured Google pages: /featured, /featured/SLUG and /es/… /fr/…, with alternates; in the sitemap', async () => {
  const share = createShare({ fetchImpl: async () => { throw new Error('no database needed'); }, supabaseUrl: '', supabaseKey: '' });
  const en = await share('featured', 'wilson-abreu');
  assert.equal(en.status, 200);
  assert.match(en.html, /<title>Wilson Abreu — The image as an open wound — Abremi<\/title>/);
  assert.match(en.html, /<link rel="canonical" href="https:\/\/abremi\.app\/featured\/wilson-abreu">/);
  assert.match(en.html, /hreflang="es" href="https:\/\/abremi\.app\/es\/featured\/wilson-abreu"/);
  assert.match(en.html, /"@type":"Review"/);
  assert.doesNotMatch(en.html, /relative of Abremi’s founder|Used with the author/);
  assert.match(en.html, /data-to="\/#featured\/wilson-abreu"/);
  assert.doesNotMatch(en.html, /og:image:width|price/i, 'no artwork image, no price');
  const es = await share('featured', 'wilson-abreu', 'es');
  assert.match(es.html, /<html lang="es">/);
  assert.match(es.html, /La imagen como herida abierta/);
  assert.match(es.html, /Traducción del Museo Abreu\. El libro publica este texto en inglés\./);
  const list = await share('featured', '', 'fr');
  assert.equal((list.html.match(/href="\/fr\/featured\//g) || []).length, 84);
  assert.equal((await share('featured', 'nobody')).status, 404);
  assert.equal((await share('featured', '..%2Findex')).status, 404);
  assert.equal((await share('featured', 'wilson-abreu', 'de')).status, 404);
  const xml = sitemapXML([]);
  for (const u of ['/featured', '/es/featured', '/featured/gerard-ellis', '/fr/featured/roberto-herrera']) assert.ok(xml.includes(`https://abremi.app${u}<`), u);
});

test('Spanish and French Google pages: the “not members” and date notes are in that language; no credit or family line', async () => {
  const share = createShare({ fetchImpl: async () => { throw new Error('no database needed'); }, supabaseUrl: '', supabaseKey: '' });
  const es = (await share('featured', 'wilson-abreu', 'es')).html;
  assert.doesNotMatch(es, /familiar del fundador|Usado con permiso/);
  assert.match(es, /No son miembros de Abremi a menos que se unan/);
  assert.doesNotMatch(es, /Used with the author|relative of Abremi|not Abremi members/);
  const fr = (await share('featured', '', 'fr')).html;
  assert.match(fr, /ne sont pas membres d’Abremi/);
  assert.doesNotMatch(fr, /Utilisé avec l’autorisation|proche parent/);
  assert.doesNotMatch(fr, /Used with the author|relative of Abremi|not Abremi members/);
  const tovar = (await share('master', 'ivan-tovar', 'es')).html;
  assert.match(tovar, /Las fuentes dan días distintos para su nacimiento/);
  assert.match(tovar, /Estos maestros no son miembros de Abremi/);
  assert.doesNotMatch(tovar, /Used with the author|relative of Abremi|not Abremi members|Sources give/);
  const list = (await share('foundations', '', 'fr')).html;
  assert.doesNotMatch(list, /Used with the author|relative of Abremi|not Abremi members/);
  const en = (await share('master', 'ivan-tovar')).html;
  assert.doesNotMatch(en, /Used with the author|relative of Abremi/);
  assert.match(en, /Sources give different days for his birth/);
});
