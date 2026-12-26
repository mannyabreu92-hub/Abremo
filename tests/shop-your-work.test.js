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
