// The Abremi mark: one source for every size, no leftovers of the old geometric A.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markSVG, MARK_LEFT, MARK_RIGHT } from '../src/ui/brand-mark.js';
import { AbremiSymbol, AbremiLogo } from '../src/ui/components.js';

const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const pngSize = (p) => { const b = file(p); assert.equal(b.toString('ascii', 1, 4), 'PNG', p); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
const OLD_A = 'M15.3 3.2 3.6 28.8h6.2L17.9 9.6z';

test('the small mark has both strokes and the light seam, with gradient ids unique per use', () => {
  assert.ok(MARK_LEFT.startsWith('M') && MARK_LEFT.length > 200, 'left stroke outline');
  assert.ok(MARK_RIGHT.startsWith('M') && MARK_RIGHT.length > 200, 'right stroke outline');
  const a = markSVG({ size: 20 }), b = markSVG({ size: 20 });
  const ids = (s) => [...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids(a).filter((x) => ids(b).includes(x)).length, 0, 'no shared ids between two marks on a page');
  for (const id of ids(a)) assert.ok(a.includes(`url(#${id})`), `${id} is used`);
  assert.match(a, /aria-hidden="true"/);
  assert.match(markSVG({ label: 'Abremi' }), /role="img" aria-label="Abremi"/);
  assert.doesNotMatch(a, /<text/, 'no text inside the mark');
});

test('the mark replaces the old A everywhere it appeared', () => {
  assert.match(AbremiSymbol(14), /class="abremi-symbol"/);
  assert.match(AbremiLogo(), /abremi-logo[\s\S]*<span class="brand-word">Abremi<\/span>/);
  for (const f of ['index.html', '404.html', 'src/ui/components.js', 'src/ui/app.js', 'scripts/gen-icons.cjs']) {
    assert.ok(!file(f).toString().includes(OLD_A), `${f} has no old A`);
  }
  for (const f of ['index.html', '404.html']) {
    const html = file(f).toString();
    assert.match(html, /<span class="abremi-logo"><svg class="abremi-symbol"[^>]*>[\s\S]*?id="amhl"[\s\S]*?<\/svg><span class="brand-word">Abremi<\/span>/, `${f} header mark`);
    assert.match(html, /<link rel="icon" type="image\/png" sizes="16x16" href="icons\/favicon-16\.png">/);
    assert.match(html, /<meta property="og:image" content="https:\/\/abremi\.app\/brand\/share\.png">/);
  }
});

test('every brand asset is the promised size', () => {
  assert.equal(pngSize('brand/app-icon-1024.png'), '1024x1024');
  assert.equal(pngSize('icons/icon-512.png'), '512x512');
  assert.equal(pngSize('icons/icon-192.png'), '192x192');
  assert.equal(pngSize('icons/apple-touch-icon.png'), '180x180');
  assert.equal(pngSize('icons/favicon-32.png'), '32x32');
  assert.equal(pngSize('icons/favicon-16.png'), '16x16');
  assert.equal(pngSize('brand/share.png'), '1200x630');
  assert.equal(pngSize('brand/splash.png'), '1290x2796');
  for (const f of ['brand/abremi-mark.svg', 'brand/abremi-mark-on-ink.svg', 'brand/abremi-mark-small.svg', 'brand/abremi-lockup.svg', 'brand/splash.svg']) {
    assert.match(file(f).toString(), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, f);
  }
  assert.match(file('brand/abremi-mark-on-ink.svg').toString(), /fill="#060505"/, 'on-ink master');
  assert.doesNotMatch(file('brand/abremi-mark.svg').toString(), /<rect width="1000" height="1000" fill=/, 'transparent master has no background');
  assert.match(file('api/share.js').toString(), /DEFAULT_IMAGE = `\$\{SITE\}\/brand\/share\.png`/);
});

test('the installed app opens on the mark, and the start screen never blocks a tap', () => {
  const html = file('index.html').toString();
  assert.match(html, /<div class="boot-splash" id="boot-splash" aria-hidden="true" hidden><img src="icons\/splash-mark\.png"/);
  const css = file('src/ui/styles.css').toString();
  assert.match(css, /\.boot-splash \{ display: none; \}/, 'only in the installed app');
  assert.match(css, /@media \(display-mode: standalone\) \{\s*\.boot-splash \{[^}]*pointer-events: none/);
  assert.equal(JSON.parse(file('manifest.webmanifest')).background_color, '#060505');
});

test('the sign-in and confirm-signup emails wear the brand and keep the code and button', () => {
  for (const f of ['supabase/email/magic-link.html', 'supabase/email/confirm-signup.html']) {
    const html = file(f).toString();
    assert.match(html, /background:#060505/, `${f}: ink`);
    assert.match(html, /<img src="https:\/\/abremi\.app\/brand\/email-header\.png"[^>]*alt="ABREMI"/, `${f}: mark and ABREMI`);
    assert.equal((html.match(/\{\{ \.Token \}\}/g) || []).length, 1, `${f}: the code`);
    assert.match(html, /href="https:\/\/abremi\.app\/#signin\?t=\{\{ \.TokenHash \}\}"/, `${f}: the button`);
    assert.doesNotMatch(html, /#d6ad68|border-radius:999px|icon-192/, `${f}: nothing of the old design`);
  }
  assert.equal(pngSize('brand/email-header.png'), '400x240', 'the email header at 2x');
});

test('the launch splash starts hidden, so an old cached stylesheet can never leave it on the page', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<div class="boot-splash" id="boot-splash"[^>]*\shidden>/);
  const css = readFileSync(new URL('../src/ui/styles.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(display-mode: standalone\)[^{]*\{\s*\.boot-splash \{ display: grid;/, 'the installed app still shows it');
  assert.match(css, /\.boot-splash\[hidden\] \{ display: grid !important; \}/, 'and beats the global [hidden] rule');
});
