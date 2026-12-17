// The iPhone app wrapper (Capacitor): its settings, and how the web app recognizes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { isNativeApp, NATIVE_HIDDEN_VIEWS } from '../src/ui/native.js';

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const text = (p) => readFileSync(p, 'utf8');

test('the app is recognized by the user agent the web view adds, and nothing else', () => {
  const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  assert.equal(isNativeApp(safari), false);
  assert.equal(isNativeApp(`${safari} AbremiApp/1`), true);
  assert.equal(isNativeApp(`${safari} NotAbremiApp/x`), false);
  const cfg = json('capacitor.config.json');
  assert.equal(isNativeApp(`${safari} ${cfg.ios.appendUserAgent}`), true, 'the config adds what the app looks for');
});

test('Capacitor config: loads abremi.app over https, with a bundled offline page', () => {
  const cfg = json('capacitor.config.json');
  assert.equal(cfg.appId, 'app.abremi');
  assert.equal(cfg.appName, 'Abremi');
  assert.equal(cfg.server.url, 'https://abremi.app');
  assert.ok(!cfg.server.cleartext, 'no plain http');
  assert.deepEqual(cfg.server.allowNavigation, ['abremi.app'], 'other sites (payments, email links) open in Safari');
  assert.ok(existsSync(`${cfg.webDir}/${cfg.server.errorPath}`), 'the offline page exists');
  const offline = text(`${cfg.webDir}/${cfg.server.errorPath}`);
  for (const lang of ['es', 'fr', 'pt', 'zh']) assert.match(offline, new RegExp(`\\b${lang}: \\[`), `offline page in ${lang}`);
  assert.doesNotMatch(offline, /<script[^>]+src=/, 'self-contained');
});

test('Xcode project: iPhone only, portrait, permissions explained, no export-compliance prompt', () => {
  const plist = text('ios/App/App/Info.plist');
  for (const key of ['NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSPhotoLibraryAddUsageDescription']) {
    assert.match(plist, new RegExp(`<key>${key}</key>\\s*<string>Abremi [^<]{20,}</string>`), key);
  }
  assert.match(plist, /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
  assert.match(plist, /<key>CFBundleDisplayName<\/key>\s*<string>Abremi<\/string>/);
  assert.match(plist, /<key>UISupportedInterfaceOrientations<\/key>\s*<array>\s*<string>UIInterfaceOrientationPortrait<\/string>\s*<\/array>/);
  assert.doesNotMatch(plist, /armv7/);
  const pbx = text('ios/App/App.xcodeproj/project.pbxproj');
  assert.doesNotMatch(pbx, /TARGETED_DEVICE_FAMILY = "1,2"/, 'iPhone only (no iPad screenshots needed)');
  assert.match(pbx, /PRODUCT_BUNDLE_IDENTIFIER = app\.abremi;/);
});

test('app icon: 1024×1024, no transparency (App Store rule)', () => {
  const png = readFileSync('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
  assert.equal(png.toString('ascii', 12, 16), 'IHDR');
  assert.equal(png.readUInt32BE(16), 1024);
  assert.equal(png.readUInt32BE(20), 1024);
  assert.equal(png[25], 2, 'colour type 2: RGB, no alpha channel');
});

test('the iPhone project never ships with the website', () => {
  const ignore = text('.vercelignore');
  for (const p of ['ios/', 'native/', 'capacitor.config.json']) assert.ok(ignore.split('\n').includes(p), p);
});

test('cloud build (Codemagic): manual only, signs app.abremi, no secrets in the repository', () => {
  const yml = text('codemagic.yaml');
  assert.match(yml, /bundle_identifier: app\.abremi\n/);
  assert.match(yml, /distribution_type: app_store/);
  assert.match(yml, /app_store_connect: Abremi ASC/, 'keys come from the Codemagic integration');
  assert.match(yml, /submit_to_testflight: false/);
  assert.doesNotMatch(yml, /^\s*triggering:/m, 'never starts by itself');
  assert.doesNotMatch(yml, /BEGIN [A-Z ]*PRIVATE KEY|issuer_id:|key_id:|password/i);
  assert.match(yml, /--scheme "App"/);
  // The shared scheme the cloud build uses points at the App target.
  const scheme = text('ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme');
  const target = text('ios/App/App.xcodeproj/project.pbxproj').match(/(\w{24}) \/\* App \*\/ = \{\s*isa = PBXNativeTarget;/)?.[1];
  assert.ok(target);
  assert.match(scheme, new RegExp(`BlueprintIdentifier = "${target}"`));
  assert.ok(text('.vercelignore').split('\n').includes('codemagic.yaml'));
});

test('iPhone app: Auctions are hidden while in test mode; Rankings takes the tab', () => {
  const css = text('src/ui/styles.css');
  assert.match(css, /\.is-native-app a\[href="#auctions"\] \{ display: none !important; \}/);
  assert.doesNotMatch(css, /\.is-native-app a\[href="#shop"\]/, 'the Shop stays in the app');
  const app = text('src/ui/app.js');
  assert.match(app, /if \(NATIVE_HIDDEN_VIEWS\.has\(name\) && isNativeApp\(\)\) return \{ name: 'discover'/, 'deep links open Discover');
  const html = text('index.html');
  for (const v of ['shop', 'auctions']) assert.match(html, new RegExp(`<a href="#${v}" data-view="${v}"><svg`), `the website keeps the ${v} tab`);
  for (const v of ['charts']) assert.match(html, new RegExp(`<a href="#${v}" data-view="${v}" class="tab-app-only"><svg`), `the app has a ${v} tab`);
  assert.match(css, /\.tabbar a\.tab-app-only \{ display: none; \}/, 'the website does not show the app-only tabs');
  assert.match(css, /\.is-native-app \.tabbar a\.tab-app-only \{ display: grid; \}/);
});

test('the hidden views are exactly the auction ones', () => {
  assert.deepEqual([...NATIVE_HIDDEN_VIEWS].sort(), ['auction', 'auctions']);
});

test('iPhone app: the Shop page leaves out auctions (switch, "ending soon", the word in its intro)', () => {
  const app = text('src/ui/app.js');
  assert.match(app, /const ending = app \? \[\] :/);
  assert.match(app, /\$\{app \? '' : shopSwitch\('shop'\)\}/);
  assert.match(app, /app \? t\('Buy directly from the artist or make an offer\.'\)/);
});
