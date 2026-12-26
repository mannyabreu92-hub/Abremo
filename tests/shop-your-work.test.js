import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ArtworkCard } from '../src/ui/components.js';

const art = { id: 'm1', title: 'Harbour', category: 'oil', style: 'Realism', medium: 'Oil', year: 2026, price: 800, member: true,
  image: 'https://example.com/a.webp', thumb: 'https://example.com/a-t.webp', width: 300, height: 400 };
const artist = { id: 'm_u1', name: 'Ana' };

test('Shop: your own listed work carries a "Your work" tag; other cards do not', () => {
  const mine = ArtworkCard(art, { artist, details: true, price: 800, mine: true });
  assert.match(mine, /<span class="mine-tag">Your work<\/span>/);
  assert.match(mine, /\$800/, 'the price still shows');
  const theirs = ArtworkCard(art, { artist, details: true, price: 800 });
  assert.doesNotMatch(theirs, /mine-tag/);
});

test('Shop lists your own works (tagged) and your artwork page has no Inquire button for yourself', () => {
  const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  const shop = app.slice(app.indexOf('function renderShop('), app.indexOf('function renderAuctions('));
  assert.doesNotMatch(shop, /!isMine\(w\)/, 'own works are no longer hidden from the Shop');
  assert.match(shop, /mine: isMine\(w\)/);
  assert.match(app, /\$\{w\.sample \|\| !forSale\(w\) \|\| \(w\.member && isMine\(w\)\) \? '' : PremiumButton\(/, 'no Inquire on your own work');
  assert.match(app, /const canBuy|function canBuy\(w\) \{\n\s+return [^\n]*!isMine\(w\)/, 'you still can’t buy your own work');
});

import { publishedNote } from '../src/ui/publish-note.js';
import { useDictionary } from '../src/ui/i18n.js';
import es from '../src/i18n/es.js';

test('after publishing, the artist is told where the work went', () => {
  useDictionary('en');
  const sell = publishedNote({ intent: 'sell', availability: 'available', price: 650 });
  assert.equal(sell.text, 'Published and live for everyone. It’s in the Shop at $650.');
  assert.equal(sell.act, 'see-in-shop', 'with a button that opens the Shop');
  assert.equal(sell.action, 'See it in the Shop');
  const ask = publishedNote({ intent: 'sell', availability: 'on_request', price: 650 });
  assert.match(ask.text, /Price on request don’t appear in the Shop/);
  assert.equal(ask.act, undefined);
  const show = publishedNote({ intent: 'show', availability: 'not_for_sale', price: null });
  assert.match(show.text, /on Discover and your page\. To list it in the Shop/);
  const auction = publishedNote({ intent: 'auction', availability: 'on_request', price: 100 });
  assert.equal(auction.text, 'Published. Your work is live for everyone.', 'auctions keep their message; set-up opens next');
});

test('the after-publish message is translated, with the price filled in', () => {
  useDictionary('es', es);
  try {
    const sell = publishedNote({ intent: 'sell', availability: 'available', price: 650 });
    assert.equal(sell.text, 'Publicada y visible para todos. Está en la Tienda por $650.');
    assert.equal(sell.action, 'Ver en la Tienda');
  } finally { useDictionary('en'); }
});

test('a message with a button stops holding off other messages once the member moves to another page', () => {
  const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');
  assert.match(app, /window\.addEventListener\('hashchange', \(\) => \{ toast\.holdUntil = 0; \}\);/);
});
