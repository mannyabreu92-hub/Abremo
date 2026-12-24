import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterWorks, emptyFilters, toggle, activeCount, PRICE_BANDS } from '../src/core/shop-filters.js';

const works = [
  { id: 'a', category: 'oil', style: 'Abstract', price: 300 },
  { id: 'b', category: 'oil', style: 'Realism', price: 1500 },
  { id: 'c', category: 'sculpture', style: 'Abstract', price: 6000 },
  { id: 'd', category: 'illustration', style: 'Pop Art', price: 500 },
  { id: 'e', category: 'oil', style: 'Abstract', price: null },
];
const priceOf = (w) => w.price;
const ids = (f) => filterWorks(works, f, priceOf).map((w) => w.id);

test('no filters: everything', () => {
  assert.deepEqual(ids(emptyFilters()), ['a', 'b', 'c', 'd', 'e']);
  assert.equal(activeCount(emptyFilters()), 0);
});

test('any choice within a group, all groups together', () => {
  let f = toggle(emptyFilters(), 'categories', 'oil');
  assert.deepEqual(ids(f), ['a', 'b', 'e']);
  f = toggle(f, 'categories', 'sculpture');
  assert.deepEqual(ids(f), ['a', 'b', 'c', 'e']);
  f = toggle(f, 'styles', 'Abstract');
  assert.deepEqual(ids(f), ['a', 'c', 'e']);
  f = toggle(f, 'prices', 'u500');
  assert.deepEqual(ids(f), ['a'], 'a work with no price never matches a price band');
  assert.equal(activeCount(f), 4);
  f = toggle(f, 'categories', 'oil');
  assert.deepEqual(f.categories, ['sculpture'], 'toggling again turns it off');
});

test('price bands: lower bound included, upper bound not', () => {
  assert.deepEqual(ids(toggle(emptyFilters(), 'prices', '500-2k')), ['b', 'd']);
  assert.deepEqual(ids(toggle(emptyFilters(), 'prices', 'o5k')), ['c']);
  assert.equal(PRICE_BANDS.length, 4);
});
