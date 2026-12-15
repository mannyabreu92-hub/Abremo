// Share pages and the sitemap (api/share.js, api/sitemap.js), with a stand-in database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createShare, sharePageHTML } from '../api/share.js';
import { createSitemap, sitemapXML } from '../api/sitemap.js';

const WORK = { id: 'w_1', title: 'Morning Tide', medium: 'Oil on linen', year: 2026, description: 'Low tide in Cascais.', dimensions: '60 × 80 cm',
  image_path: 'u1/tide.jpg', thumb_path: 'u1/tide-t.jpg', width: 1600, height: 1200, artist: { id: 'm_u1', name: 'Eve Costa', city: 'Lisbon', country: 'PT' } };
const ARTIST = { id: 'm_u1', name: 'Eve Costa', city: 'Lisbon', country: 'PT', bio: 'Painter in Lisbon, working in oil.', avatar_path: 'u1/me.jpg' };

function fakeDb(rows) {
  const calls = [];
  return { calls, fetchImpl: async (url, init) => {
    calls.push({ url, auth: init.headers.Authorization });
    const table = new URL(url).pathname.split('/').pop();
    return Response.json(rows[table] || []);
  } };
}

test('an artwork share page carries the picture, title and artist for link previews', async () => {
  const db = fakeDb({ artworks: [WORK] });
  const share = createShare({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co/', supabaseKey: 'pk' });
  const { status, html } = await share('art', 'w_1');
  assert.equal(status, 200);
  assert.match(html, /<title>Morning Tide by Eve Costa — Abremi<\/title>/);
  assert.match(html, /<meta property="og:image" content="https:\/\/db\.example\.co\/storage\/v1\/object\/public\/artworks\/u1\/tide\.jpg">/);
  assert.match(html, /<meta property="og:image:width" content="1600">/);
  assert.match(html, /<meta property="og:description" content="Low tide in Cascais\.">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/abremi\.app\/art\/w_1">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta name="twitter:title" content="Morning Tide by Eve Costa — Abremi">/);
  assert.match(html, /<meta property="og:title" content="Morning Tide by Eve Costa — Abremi">/);
  assert.match(html, /<figure style="aspect-ratio:1600\/1200"><img /, 'a branded frame shows while the image loads');
  assert.match(html, /"@type":"VisualArtwork"/);
  assert.match(html, /data-to="\/#art\/w_1"/, 'people are sent on to the app');
  assert.match(html, /href="\/#art\/w_1">View on Abremi/);
  assert.deepEqual(db.calls.map((c) => c.auth), ['Bearer pk'], 'only the public key');
  assert.match(db.calls[0].url, /artworks\?id=eq\.w_1&select=/);
  assert.doesNotMatch(db.calls[0].url, /owner_id|email|price/, 'no private or sales fields are read');
});

test('an artist share page uses their newest work as the picture', async () => {
  const db = fakeDb({ artists: [ARTIST], artworks: [WORK] });
  const { html } = await createShare({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })('artist', 'm_u1');
  assert.match(html, /<title>Eve Costa — Abremi<\/title>/);
  assert.match(html, /og:type" content="profile"/);
  assert.match(html, /Painter in Lisbon, working in oil\./);
  assert.match(html, /Artist · Lisbon, PT/);
  assert.match(html, /artworks\/u1\/tide\.jpg/);
});

test('missing, hidden or bad ids get a not-found page; text is escaped; no database still opens the app', async () => {
  const empty = createShare({ ...fakeDb({}), supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' });
  const gone = await empty('art', 'w_hidden');
  assert.equal(gone.status, 404);
  assert.match(gone.html, /noindex/);
  assert.equal((await empty('art', '"><script>')).status, 404);
  assert.equal((await empty('post', 'w_1')).status, 404);
  const evil = sharePageHTML({ kind: 'art', id: 'w_1', title: '<script>alert(1)</script>', description: '"x', heading: '<b>', jsonld: { name: '</script><script>alert(1)</script>' } });
  assert.doesNotMatch(evil, /<script>alert/);
  assert.doesNotMatch(evil, /<\/script><script>/);
  const local = await createShare({ fetchImpl: async () => { throw new Error('no'); } })('art', 'w_1');
  assert.equal(local.status, 200);
  assert.match(local.html, /data-to="\/#art\/w_1"/);
  const down = await createShare({ fetchImpl: async () => { throw new Error('offline'); }, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })('art', 'w_1');
  assert.equal(down.status, 200, 'a database hiccup never breaks a shared link');
});

test('the sitemap lists member works and their artists, read with the public key', async () => {
  const xml = sitemapXML([{ id: 'w_1', artist_id: 'm_u1', updated_at: '2026-12-01T10:00:00Z' }, { id: 'w_2', artist_id: 'm_u1', updated_at: '2026-12-05T10:00:00Z' }, { id: 'bad id', artist_id: 'm_u1' }]);
  assert.match(xml, /<loc>https:\/\/abremi\.app\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/abremi\.app\/art\/w_1<\/loc><lastmod>2026-12-01<\/lastmod>/);
  assert.match(xml, /<loc>https:\/\/abremi\.app\/artist\/m_u1<\/loc><lastmod>2026-12-05<\/lastmod>/);
  assert.doesNotMatch(xml, /bad/);
  assert.equal((xml.match(/artist\/m_u1/g) || []).length, 1);
  const db = fakeDb({ artworks: [] });
  await createSitemap({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })();
  assert.match(db.calls[0].url, /owner_id=not\.is\.null/, 'member works only, never samples');
});

test('movement share pages: a founded movement from the database, classic styles from general art history', async () => {
  const MOVE = { slug: 'tide-school', name: 'Tide School', summary: 'Painters of the shoreline.\n\nFounded in Lisbon.', founded_year: 2026, founder_artist_id: 'm_u1', founder_name: 'Eve Costa',
    works: [{ id: 'w_1', artist_id: 'm_u1', title: 'Morning Tide', artist: 'Eve Costa', image_path: 'u1/tide.jpg', width: 1600, height: 1200 }] };
  const db = fakeDb({ movement_page: MOVE });
  const share = createShare({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' });
  const { status, html } = await share('movement', 'Tide-School');
  assert.equal(status, 200);
  assert.match(db.calls[0].url, /\/rest\/v1\/rpc\/movement_page\?p_slug=tide-school$/);
  assert.deepEqual(db.calls.map((c) => c.auth), ['Bearer pk'], 'only the public key');
  assert.match(html, /<title>Tide School — Abremi<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/abremi\.app\/movement\/tide-school">/);
  assert.match(html, /Founded by Eve Costa · 2026/);
  assert.match(html, /artworks\/u1\/tide\.jpg/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /data-to="\/#movement\/tide-school"/);
  const gone = await createShare({ ...fakeDb({}), supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })('movement', 'draft-one');
  assert.equal(gone.status, 404, 'unpublished or unknown movements are not shown');
  const none = fakeDb({});
  const classic = await createShare({ fetchImpl: none.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })('movement', 'pop-art');
  assert.equal(classic.status, 200);
  assert.match(classic.html, /<h1>Pop Art<\/h1>/);
  assert.match(classic.html, /advertising, comics/);
  assert.equal(none.calls.length, 0, 'classic pages need no database');
});

test('the sitemap lists the classic movements and published founded movements', async () => {
  const xml = sitemapXML([], [{ slug: 'tide-school' }, { slug: 'bad slug' }]);
  assert.match(xml, /<loc>https:\/\/abremi\.app\/movement\/tide-school<\/loc>/);
  assert.match(xml, /<loc>https:\/\/abremi\.app\/movement\/pop-art<\/loc>/);
  assert.doesNotMatch(xml, /bad/);
  const db = fakeDb({ artworks: [], movements_list: [{ slug: 'tide-school' }] });
  const out = await createSitemap({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })();
  assert.match(out, /movement\/tide-school/);
  const old = await createSitemap({ fetchImpl: async (url) => (url.includes('rpc/') ? new Response('', { status: 404 }) : Response.json([])), supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' })();
  assert.match(old, /movement\/impressionism/, 'still works before the movements migration is run');
});

test('Foundations share pages: real addresses with the book’s text, sourced facts, credit and disclosure; in the sitemap', async () => {
  const { createShare: make } = await import('../api/share.js');
  const share = make({ fetchImpl: async () => { throw new Error('no database needed'); }, supabaseUrl: '', supabaseKey: '' });
  const m = await share('master', 'ivan-tovar');
  assert.equal(m.status, 200);
  assert.match(m.html, /<title>Iván Tovar — Abremi<\/title>/);
  assert.match(m.html, /<link rel="canonical" href="https:\/\/abremi\.app\/master\/ivan-tovar">/);
  assert.match(m.html, /He does not describe reality\. He constructs the invisible\./);
  assert.match(m.html, /<a href="https:\/\/www\.diariolibre\.com\/[^"]+" rel="noopener">Diario Libre<\/a>/, 'facts link their sources');
  assert.doesNotMatch(m.html, /Used with the author’s permission|relative of Abremi’s founder/);
  assert.match(m.html, /"@type":"Person","name":"Iván Tovar"/);
  assert.match(m.html, /data-to="\/#master\/ivan-tovar"/);
  assert.doesNotMatch(m.html, /price|\$|og:image:width/i, 'no prices and no artwork image');
  assert.equal((await share('master', 'nobody')).status, 404);

  const f = await share('foundations', null);
  assert.match(f.html, /<link rel="canonical" href="https:\/\/abremi\.app\/foundations">/);
  assert.equal((f.html.match(/href="\/master\//g) || []).length, 15);
  assert.match(f.html, /"@type":"CollectionPage"/);
  assert.match(f.html, /data-to="\/#foundations"/);

  const mu = await share('museum', '');
  assert.match(mu.html, /"@type":"Museum"/);
  assert.match(mu.html, /1994 in Chicago/);
  assert.match(mu.html, /href="https:\/\/museo-abreu\.vercel\.app\/"/);
  assert.match(mu.html, /founded by Oscar Abreu, the author of the book\./);

  const xml = sitemapXML([]);
  for (const u of ['/foundations', '/museum', '/master/alejandro-bonilla', '/master/fernando-pena-defillo']) assert.ok(xml.includes(`https://abremi.app${u}<`), u);
});

test('Foundations in Spanish and French: the museum’s translation at /es/… and /fr/…, linked as alternates; in the sitemap', async () => {
  const { createShare: make } = await import('../api/share.js');
  const share = make({ fetchImpl: async () => { throw new Error('no database needed'); }, supabaseUrl: '', supabaseKey: '' });
  const es = await share('master', 'ivan-tovar', 'es');
  assert.equal(es.status, 200);
  assert.match(es.html, /<html lang="es">/);
  assert.match(es.html, /<link rel="canonical" href="https:\/\/abremi\.app\/es\/master\/ivan-tovar">/);
  assert.match(es.html, /No describe la realidad\. Construye lo invisible\./);
  assert.match(es.html, /Traducción del Museo Abreu/);
  assert.match(es.html, /hreflang="en" href="https:\/\/abremi\.app\/master\/ivan-tovar"/);
  assert.match(es.html, /hreflang="fr" href="https:\/\/abremi\.app\/fr\/master\/ivan-tovar"/);
  assert.match(es.html, /hreflang="x-default"/);
  assert.match(es.html, /Ver en Abremi/);
  assert.doesNotMatch(es.html, /familiar del fundador|Usado con permiso/);
  const en = await share('master', 'ivan-tovar');
  assert.match(en.html, /hreflang="es" href="https:\/\/abremi\.app\/es\/master\/ivan-tovar"/);
  const fr = await share('foundations', '', 'fr');
  assert.match(fr.html, /Maîtres de l’art dominicain/);
  assert.equal((fr.html.match(/href="\/fr\/master\//g) || []).length, 15);
  assert.equal((await share('museum', '', 'es')).status, 404, 'the museum page has no translation yet');
  assert.equal((await share('master', 'ivan-tovar', 'de')).status, 404);
  const xml = sitemapXML([]);
  for (const u of ['/es/foundations', '/fr/foundations', '/es/master/candido-bido', '/fr/master/ada-balcacer']) assert.ok(xml.includes(`https://abremi.app${u}<`), u);
});

// ——— Shareable collections (switch collection_share) ———
const COLL = { id: '11111111-2222-4333-8444-555555555555', name: 'Blue hours', description: 'Quiet seas.', is_private: false, owner_name: 'Ana', items: ['w_1', 'w_2'] };
function collectionDb({ flags = { collection_share: true }, coll = COLL } = {}) {
  const calls = [];
  return { calls, fetchImpl: async (url, init) => {
    calls.push({ url, auth: init.headers.Authorization });
    const path = new URL(url).pathname;
    if (path.endsWith('/rpc/feature_flags')) return Response.json(flags);
    if (path.endsWith('/rpc/public_collection')) return Response.json(coll);
    if (path.endsWith('/artworks')) return Response.json([{ ...WORK, id: 'w_2', title: 'Second' }, WORK]);
    return Response.json([]);
  } };
}
const shareWith = (db) => createShare({ fetchImpl: db.fetchImpl, supabaseUrl: 'https://db.example.co', supabaseKey: 'pk' });

test('collection share page: name, owner, works and picture for previews; not for search engines', async () => {
  const db = collectionDb();
  const { status, html } = await shareWith(db)('collection', COLL.id);
  assert.equal(status, 200);
  assert.match(html, /<title>Blue hours — Abremi<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /A collection by Ana · 2 works/);
  assert.match(html, /<meta property="og:description" content="Quiet seas\.">/);
  assert.match(html, /artworks\/u1\/tide\.jpg/, 'the first work in the collection is the picture');
  assert.ok(html.indexOf('Morning Tide') < html.indexOf('Second'), 'works keep the collection’s order');
  assert.match(html, /href="\/art\/w_1"/);
  assert.match(html, /data-to="\/#collection\/11111111-2222-4333-8444-555555555555"/);
  assert.ok(db.calls.every((c) => c.auth === 'Bearer pk'), 'only the public key');
  assert.ok(db.calls.every((c) => !/email|owner_id|price/.test(c.url)), 'no private or sales fields are read');
});

test('collection share page: off with the switch, and never for private, missing or bad ids', async () => {
  assert.equal((await shareWith(collectionDb({ flags: {} }))('collection', COLL.id)).status, 404, 'switch off');
  assert.equal((await shareWith(collectionDb({ flags: { collection_share: false } }))('collection', COLL.id)).status, 404);
  assert.equal((await shareWith(collectionDb({ coll: null }))('collection', COLL.id)).status, 404, 'private or missing');
  assert.equal((await shareWith(collectionDb({ coll: { ...COLL, is_private: true } }))('collection', COLL.id)).status, 404);
  const bad = collectionDb();
  assert.equal((await shareWith(bad)('collection', 'w_1')).status, 404);
  assert.equal((await shareWith(bad)('collection', '"><script>')).status, 404);
  assert.equal(bad.calls.length, 0, 'a bad id never reaches the database');
  const evil = await shareWith(collectionDb({ coll: { ...COLL, name: '<script>alert(1)</script>', owner_name: '"><b>' } }))('collection', COLL.id);
  assert.doesNotMatch(evil.html, /<script>alert|"><b>/);
});
