import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heldHTML } from '../src/ui/views/foundations.js';
import { MASTERS, COMING, BOOK, INTRO, MUSEUM, masterBySlug, heldWorks, credit } from '../src/core/foundations.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('foundations: every master has the book’s critique, sane dates and sourced facts', () => {
  const slugs = new Set();
  for (const m of MASTERS) {
    assert.match(m.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, m.slug);
    assert.ok(!slugs.has(m.slug), `duplicate ${m.slug}`);
    slugs.add(m.slug);
    assert.ok(m.born >= 1800 && m.died > m.born && m.died <= 2026, `${m.name} dates`);
    assert.ok(m.heading && m.critique.length >= 2 && m.closing.length === 2, `${m.name} critique`);
    assert.ok(m.facts.length >= 3, `${m.name} has at least three facts`);
    for (const f of m.facts) {
      assert.ok(f.text.length > 10, `${m.name}: fact text`);
      assert.match(f.source.url, /^https:\/\/[^ ]+$/, `${m.name}: every fact links a source`);
      assert.ok(f.source.label, `${m.name}: source label`);
    }
    assert.equal(masterBySlug(m.slug.toUpperCase()), m);
  }
  assert.equal(masterBySlug('nobody'), undefined);
  assert.ok(INTRO.length >= 1);
  assert.ok(COMING.every((n) => !MASTERS.some((m) => m.name === n)), 'a master is not both published and coming');
  // The book's Foundations section, pages 10–24, in order.
  assert.deepEqual(MASTERS.map((m) => m.slug), ['alejandro-bonilla', 'abelardo-rodriguez-urdaneta', 'celeste-woss-y-gil', 'jaime-colson',
    'gaspar-mario-cruz', 'dario-suro', 'clara-ledesma', 'paul-giudicelli', 'eligio-pichardo', 'ramon-oviedo', 'ivan-tovar',
    'gilberto-hernandez-ortega', 'candido-bido', 'ada-balcacer', 'fernando-pena-defillo']);
  assert.match(MUSEUM.website, /^https:\/\//);
});

test('foundations: masters are editorial only — no prices, no images, never in rankings, the Shop or the member catalog', () => {
  for (const m of MASTERS) {
    for (const k of ['price', 'image', 'img', 'forSale', 'rank', 'score']) assert.equal(m[k], undefined, `${m.name} has no ${k}`);
  }
  // The rankings, Shop and member lists are built from the catalog (seed) and the database; neither knows the masters.
  for (const f of ['src/core/seed.js', 'src/core/rankings.js', 'src/core/marketplace.js', 'src/core/world.js', 'src/core/leaderboards.js']) {
    const src = read(f);
    assert.ok(!/foundations/.test(src), `${f} does not import foundations`);
    for (const m of MASTERS) assert.ok(!src.includes(m.name), `${m.name} is not in ${f}`);
  }
  const importers = read('src/ui/app.js').match(/from '\.\.\/core\/foundations\.js'/g) || [];
  assert.equal(importers.length, 1, 'app.js uses foundations only for page titles');
});

test('foundations: every page credits the book, says it is used with permission, and discloses the relationship', () => {
  assert.match(credit(), /^From Top 100 Artists: ART GABANGI 2026/);
  if (BOOK.author) assert.ok(credit().includes(`by ${BOOK.author}`));
  const view = read('src/ui/views/foundations.js');
  assert.match(view, /Used with the author’s permission\./);
  assert.match(view, /The book’s author is a relative of Abremi’s founder\./);
  assert.match(view, /nothing here is for sale/);
});

test('foundations: Museo Abreu has sourced facts, and lists only works it has confirmed, for known masters', () => {
  assert.ok(MUSEUM.facts.length >= 3);
  for (const f of MUSEUM.facts) assert.match(f.source.url, /^https:\/\/[^ ]+$/);
  for (const [slug, works] of Object.entries(MUSEUM.holdings)) {
    assert.ok(masterBySlug(slug), `holdings for an unknown master: ${slug}`);
    for (const w of works) {
      assert.ok(w.title, `${slug}: every held work has a title`);
      for (const k of ['price', 'forSale', 'available']) assert.equal(w[k], undefined, `${slug}: no ${k} until sales are reviewed`);
    }
  }
  assert.deepEqual(heldWorks('nobody'), []);
  assert.match(read('src/ui/views/foundations.js'), /Museo Abreu was founded by Oscar Abreu, the author of the book and a relative of Abremi’s founder\./);
});

test('foundations: a confirmed work shows under “In the collection of Museo Abreu”, escaped, with no price', () => {
  assert.equal(heldHTML([]), '');
  const html = heldHTML([{ title: 'Metaphysical <Figures>', year: '1930', medium: 'oil on cardboard' }]);
  assert.match(html, /In the collection of Museo Abreu/);
  assert.match(html, /<i>Metaphysical &lt;Figures&gt;<\/i>, 1930, oil on cardboard/);
  assert.ok(!/price|\$|buy/i.test(html));
});

test('foundations: the museum’s Spanish and French text covers every master, in the same shape as the book', async () => {
  const { masterText, TR_LANGS } = await import('../src/core/foundations-tr.js');
  assert.deepEqual([...TR_LANGS], ['es', 'fr']);
  for (const l of TR_LANGS) {
    for (const m of MASTERS) {
      const x = masterText(m.slug, l);
      assert.ok(x, `${m.name} in ${l}`);
      assert.equal(x.critique.length, m.critique.length, `${m.name} ${l}: same paragraphs`);
      assert.equal(x.closing.length, 2, `${m.name} ${l}: two closing lines`);
      assert.ok(x.heading && x.heading !== m.heading, `${m.name} ${l}: translated heading`);
    }
  }
  assert.equal(masterText('alejandro-bonilla', 'pt'), null);
  assert.equal(masterText('nobody', 'es'), null);
});
