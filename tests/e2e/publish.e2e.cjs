// End-to-end test of the publish form's three choices: Sell it, Auction it, Just show it.
// Needs a running server (npm start) and Playwright:  node tests/e2e/publish.e2e.cjs [baseUrl]
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:5173/';
const mock = readFileSync(path.join(__dirname, 'mock-cloud.js'), 'utf8');
const PHOTO = path.join(__dirname, '..', '..', 'icons', 'screenshot-wide.jpg');
const step = (name) => console.log(`✓ ${name}`);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(mock);
  await ctx.addInitScript(() => sessionStorage.setItem('mockcloud-session', JSON.stringify({ id: 'u-ana@example.com', email: 'ana@example.com' })));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  const db = () => page.evaluate(() => window.__mockdb.load());
  const upload = async (title) => (await db()).uploads.find((u) => u.title === title);
  const pick = (v) => page.click(`.intent-card:has(input[value=${v}])`);
  const fill = async (title) => {
    await page.waitForSelector('#upload');
    await page.setInputFiles('#upload input[type=file]', PHOTO);
    await page.fill('#upload [name=title]', title);
  };
  const publish = async () => {
    const title = await page.locator('#upload [name=title]').inputValue();
    await page.click('#upload-submit');
    await page.waitForFunction((t) => window.__mockdb.load().uploads.some((u) => u.title === t) && !document.querySelector('#upload-submit').disabled
      && document.querySelector('#upload [name=title]').value === '', title);
  };

  await page.goto(BASE + '#profile');
  await page.waitForFunction(() => /Signed in/.test(document.querySelector('.account-card')?.textContent || ''));
  assert.equal(await page.locator('.publish-cta').count(), 0, 'fans see no Publish button');
  await page.click('[data-act=set-role][data-v=artist]');
  await page.waitForSelector('.publish-cta');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('.publish-cta');
  await page.waitForFunction(() => location.hash === '#profile' && document.querySelector('#upload').getBoundingClientRect().top < innerHeight);
  step('artists get a Publish a work button that jumps to the form');

  // Sell it (the default): a price is needed.
  assert.equal(await page.locator('#upload').getAttribute('data-intent'), 'sell');
  await fill('Harbour');
  await page.click('#upload-submit');
  assert.match(await page.locator('#upload-status').textContent(), /Set a price, tick Price on request, or choose Just show it/);
  await page.fill('#upload [name=price]', '900');
  await publish();
  let w = await upload('Harbour');
  assert.equal(w.price, 900);
  await page.waitForFunction(() => /in the Shop at \$900/.test(document.querySelector('#toast').textContent));
  assert.equal(w.availability || 'available', 'available');
  assert.equal(await page.locator('#upload [name=title]').inputValue(), '', 'the form is cleared after publishing');
  step('Sell it: published at a listed price, and told it’s in the Shop at $900');

  // Sell it, price on request: no price needed.
  await fill('Quiet Room');
  await page.check('#upload [name=onrequest]');
  await publish();
  w = await upload('Quiet Room');
  assert.equal(w.price, null);
  assert.equal(w.availability, 'on_request');
  await page.waitForFunction(() => /Price on request don’t appear in the Shop/.test(document.querySelector('#toast').textContent));
  step('Sell it, Price on request: published without a price, and told how to list it in the Shop');

  // Just show it: the price field goes away and the work is not for sale.
  await fill('Morning Study');
  await pick('show');
  assert.equal(await page.locator('#upload [name=price]').isVisible(), false, 'no price field when only showing');
  await publish();
  w = await upload('Morning Study');
  assert.equal(w.price, null);
  assert.equal(w.availability, 'not_for_sale');
  await page.waitForFunction(() => /on Discover and your page\. To list it in the Shop/.test(document.querySelector('#toast').textContent));
  await page.goto(BASE + `#art/${w.id}`);
  await page.waitForSelector('.artwork-page');
  const page1 = await page.locator('.artwork-page').textContent();
  assert.match(page1, /Not for sale/);
  assert.doesNotMatch(page1, /\$0/);
  assert.equal(await page.locator('.artwork-page [data-act=checkout-buy], .artwork-page [data-act=buy]').count(), 0, 'nothing to buy or inquire about');
  await page.goto(BASE + '#shop');
  await page.waitForSelector('.shop');
  assert.doesNotMatch(await page.locator('.shop').textContent(), /Morning Study|Quiet Room/, 'only works with a listed price are in the Shop');
  step('Just show it: on the artist’s page, not in the Shop, never priced');

  // Auction it: the price becomes the starting bid and the auction sheet opens, filled in.
  await page.goto(BASE + '#profile/upload');
  await fill('Tide Line');
  await pick('auction');
  assert.match(await page.locator('#upload-submit').textContent(), /Publish and set up the auction/);
  await page.click('#upload-submit');
  assert.match(await page.locator('#upload-status').textContent(), /starting bid/);
  await page.fill('#upload [name=price]', '300');
  await page.click('#upload-submit');
  await page.waitForSelector('#auction-form');
  w = await upload('Tide Line');
  assert.equal(w.availability, 'on_request');
  assert.equal(await page.locator('#auction-work').inputValue(), w.id);
  assert.equal(await page.locator('#auction-start').inputValue(), '300');
  await page.click('[data-act=auction-create]');
  await page.waitForFunction(() => location.hash.startsWith('#auction/'));
  step('Auction it: published, then the test auction starts from the starting bid');

  // Editing: a shown work can be put up for sale later, and Available still needs a price.
  const shown = await upload('Morning Study');
  await page.goto(BASE + `#art/${shown.id}`);
  await page.waitForSelector('.artwork-page [data-act=edit-artwork]');
  await page.click('.artwork-page [data-act=edit-artwork]');
  await page.waitForSelector('#artwork-edit-form');
  await page.selectOption('#edit-availability', 'available');
  await page.click('[data-act=save-artwork]');
  assert.match(await page.locator('#edit-error').textContent(), /Set a price/);
  await page.fill('#edit-price', '450');
  await page.click('[data-act=save-artwork]');
  await page.waitForFunction(() => document.querySelector('#sheet').hidden);
  w = await upload('Morning Study');
  assert.deepEqual([w.price, w.availability], [450, 'available']);
  step('a shown work can be put up for sale later; Available needs a price');

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('publish e2e passed');
})().catch((e) => { console.error(e); process.exit(1); });
