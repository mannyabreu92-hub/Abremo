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

test('the phone app projects never ship with the website', () => {
  const ignore = text('.vercelignore');
  for (const p of ['ios/', 'android/', 'native/', 'capacitor.config.json']) assert.ok(ignore.split('\n').includes(p), p);
});

// ——— Android app (Google Play) ———
test('Android: same app id, recognized by the same user agent, abremi.app only, no push yet', () => {
  const cfg = json('capacitor.config.json');
  const chrome = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36';
  assert.equal(isNativeApp(chrome), false);
  assert.equal(isNativeApp(`${chrome} ${cfg.android.appendUserAgent}`), true, 'paid plans and Auctions are hidden there too');
  assert.equal(cfg.android.allowMixedContent, false);
  assert.equal(cfg.android.webContentsDebuggingEnabled, false);
  assert.ok(!cfg.android.includePlugins.includes('@capacitor/push-notifications'), 'push needs its own Google setup first');
  assert.equal(cfg.ios.includePlugins, undefined, 'the iPhone app keeps every plugin');
  const gradle = text('android/app/build.gradle');
  assert.match(gradle, /applicationId "app\.abremi"/);
  assert.match(gradle, /versionName "1\.0"/);
  assert.match(gradle, /System\.getenv\("BUILD_NUMBER"\)/, 'each upload gets a higher number');
  assert.doesNotMatch(gradle, /storePassword\s+["']/, 'no key passwords in the repository');
  const manifest = text('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest, /android\.permission\.INTERNET/);
  assert.doesNotMatch(manifest, /CAMERA|LOCATION|RECORD_AUDIO|READ_CONTACTS/, 'no permissions Google would ask us to explain');
  assert.equal(text('android/app/src/main/res/values/strings.xml').match(/<string name="app_name">([^<]+)</)[1], 'Abremi');
  const vars = text('android/variables.gradle');
  assert.ok(Number(vars.match(/targetSdkVersion = (\d+)/)[1]) >= 35, 'Google Play needs a recent target');
});

test('Android: icons and launch screen are Abremi\'s, on its dark background', () => {
  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
    for (const f of ['ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground']) assert.ok(existsSync(`android/app/src/main/res/mipmap-${d}/${f}.png`), `${d}/${f}`);
  }
  assert.match(text('android/app/src/main/res/values/ic_launcher_background.xml'), /#060505/);
  assert.match(text('android/app/src/main/res/values/styles.xml'), /windowSplashScreenBackground">@color\/abremi_background/);
  assert.match(text('android/app/src/main/res/values/abremi_colors.xml'), /#110F0D/);
});

test('Android cloud build (Codemagic): manual only, signed with a key kept in Codemagic', () => {
  const yml = text('codemagic.yaml');
  const android = yml.slice(yml.indexOf('android-play:'));
  assert.match(android, /android_signing:\s*\n\s*- abremi_upload/);
  assert.match(android, /npx cap sync android/);
  assert.match(android, /gradlew bundleRelease/);
  assert.match(android, /bundle\/release\/\*\.aab/);
  assert.doesNotMatch(android, /google_play:/, 'the first upload is done by hand in Play Console');
  assert.ok(existsSync('docs/android.md'));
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

// ——— Push notifications (0045) ———
import { pushAvailable, enablePush, disablePush, pushToken, onPushTap } from '../src/ui/native.js';
import { pushConfig, apnsToken, pushPayload, goneToken, drainPush } from '../api/_push.js';
import { generateKeyPairSync, createVerify } from 'node:crypto';

/** A stand-in for Capacitor's bridge inside the iPhone app. */
function fakeBridge({ permission = 'prompt', grant = 'granted', token = 'ab'.repeat(32), fail = '' } = {}) {
  const listeners = {};
  const calls = [];
  const cap = {
    isNativePlatform: () => true,
    isPluginAvailable: (n) => n === 'PushNotifications',
    nativePromise: async (plugin, method) => {
      calls.push(`${plugin}.${method}`);
      if (method === 'checkPermissions') return { receive: permission };
      if (method === 'requestPermissions') return { receive: grant };
      if (method === 'register') setTimeout(() => (fail ? listeners.registrationError?.({ error: fail }) : listeners.registration?.({ value: token })), 1);
      return {};
    },
    addListener: (plugin, ev, cb) => { listeners[ev] = cb; return { remove: () => { delete listeners[ev]; } }; },
  };
  return { cap, calls, listeners };
}
const memStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('push: asks iOS once, keeps the token on this phone, forgets it when turned off', async () => {
  globalThis.localStorage = memStorage();
  const { cap, calls } = fakeBridge();
  globalThis.Capacitor = cap;
  try {
    assert.equal(pushAvailable(cap), true);
    assert.equal(pushAvailable({}), false, 'no bridge: not offered');
    assert.equal(await enablePush(cap), 'ab'.repeat(32));
    assert.deepEqual(calls, ['PushNotifications.checkPermissions', 'PushNotifications.requestPermissions', 'PushNotifications.register']);
    assert.equal(pushToken(), 'ab'.repeat(32));
    assert.equal(await disablePush(cap), 'ab'.repeat(32));
    assert.equal(pushToken(), '');
  } finally { delete globalThis.Capacitor; }
});

test('push: a "no" from the member, or a registration error, is reported and nothing is kept', async () => {
  globalThis.localStorage = memStorage();
  await assert.rejects(enablePush(fakeBridge({ grant: 'denied' }).cap), (e) => e.denied === true);
  const denied = fakeBridge({ permission: 'denied' });
  await assert.rejects(enablePush(denied.cap), (e) => e.denied === true);
  assert.ok(!denied.calls.includes('PushNotifications.requestPermissions'), 'iOS asks only once; after that, Settings');
  await assert.rejects(enablePush(fakeBridge({ fail: 'no aps-environment' }).cap), /aps-environment/);
  assert.equal(pushToken(), '');
});

test('push: tapping a notification opens only links inside the app', () => {
  const { cap, listeners } = fakeBridge();
  globalThis.Capacitor = cap;
  try {
    const opened = [];
    onPushTap((l) => opened.push(l), cap);
    listeners.pushNotificationActionPerformed({ notification: { data: { link: 'art/w12' } } });
    listeners.pushNotificationActionPerformed({ notification: { data: { link: 'https://evil.example' } } });
    listeners.pushNotificationActionPerformed({ notification: { data: { link: 'javascript:alert(1)' } } });
    listeners.pushNotificationActionPerformed({ notification: { data: {} } });
    assert.deepEqual(opened, ['art/w12', '']);
  } finally { delete globalThis.Capacitor; }
});

test('iOS project: push entitlement, token forwarding, plugin installed', () => {
  assert.match(text('ios/App/App/App.entitlements'), /<key>aps-environment<\/key>\s*<string>production<\/string>/);
  assert.equal((text('ios/App/App.xcodeproj/project.pbxproj').match(/CODE_SIGN_ENTITLEMENTS = App\/App\.entitlements;/g) || []).length, 2, 'Debug and Release');
  const delegate = text('ios/App/App/AppDelegate.swift');
  assert.match(delegate, /didRegisterForRemoteNotificationsWithDeviceToken[\s\S]*capacitorDidRegisterForRemoteNotifications/);
  assert.match(delegate, /didFailToRegisterForRemoteNotificationsWithError[\s\S]*capacitorDidFailToRegisterForRemoteNotifications/);
  assert.match(text('ios/App/CapApp-SPM/Package.swift'), /CapacitorPushNotifications/);
  assert.match(json('package.json').dependencies['@capacitor/push-notifications'], /^\d+\.\d+\.\d+$/, 'exact version');
});

test('push sender: off without the Apple key; the token Apple checks is ES256 and stable for 30 minutes', () => {
  assert.equal(pushConfig({}).configured, false);
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const cfg = pushConfig({ APNS_KEY: pem.replace(/\n/g, '\\n'), APNS_KEY_ID: 'KEY1234567', SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'k' });
  assert.equal(cfg.configured, true);
  assert.equal(cfg.teamId, '98UN68ZLF5');
  assert.equal(cfg.topic, 'app.abremi');
  assert.equal(cfg.host, 'https://api.push.apple.com');
  const t0 = Date.UTC(2026, 0, 1, 10, 0, 5);
  const jwt = apnsToken(cfg, t0);
  const [h, b, s] = jwt.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'ES256', kid: 'KEY1234567' });
  assert.deepEqual(JSON.parse(Buffer.from(b, 'base64url')), { iss: '98UN68ZLF5', iat: Date.UTC(2026, 0, 1, 10, 0, 0) / 1000 });
  assert.ok(createVerify('sha256').update(`${h}.${b}`).verify({ key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  assert.equal(apnsToken(cfg, t0 + 20 * 60e3).split('.')[1], b, 'same token within the half hour');
});

test('push sender: shows the alert title, opens only app links, removes phones Apple rejects', async () => {
  assert.deepEqual(pushPayload({ title: 'New work from Ana', link: 'art/w1' }), { aps: { alert: { title: 'Abremi', body: 'New work from Ana' }, sound: 'default' }, link: 'art/w1' });
  assert.equal(pushPayload({ title: 'x', link: '#profile' }).link, 'profile');
  assert.equal(pushPayload({ title: 'x', link: 'javascript:alert(1)' }).link, '');
  assert.equal(pushPayload({ title: 'x', link: 'https://evil.example/' }).link, '');
  assert.ok(goneToken(410, '') && goneToken(400, 'BadDeviceToken') && !goneToken(429, 'TooManyRequests'));
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const env = { APNS_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }), APNS_KEY_ID: 'K', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srv' };
  const rpcs = [];
  const fetchImpl = async (url, init) => {
    const name = url.split('/').pop();
    rpcs.push([name, JSON.parse(init.body), init.headers.apikey]);
    const body = name === 'claim_push_batch' ? [{ title: 'Hi', link: '#/', tokens: ['aa', 'bb'] }, { title: 'Yo', link: '#/x', tokens: ['cc'] }] : 1;
    return { ok: true, text: async () => JSON.stringify(body) };
  };
  const sent = [];
  let closed = false;
  const sender = () => ({ send: async (tok, p) => { sent.push([tok, p.aps.alert.body]); return tok === 'bb' ? { status: 410, reason: 'Unregistered' } : { status: 200, reason: '' }; }, close: () => { closed = true; } });
  assert.deepEqual(await drainPush({ fetchImpl, env, sender }), { configured: true, sent: 2, failed: 1, dropped: 1 });
  assert.deepEqual(sent, [['aa', 'Hi'], ['bb', 'Hi'], ['cc', 'Yo']]);
  assert.ok(closed);
  assert.deepEqual(rpcs.map((r) => r[0]), ['claim_push_batch', 'drop_push_devices']);
  assert.deepEqual(rpcs[1][1], { p_tokens: ['bb'] });
  assert.ok(rpcs.every((r) => r[2] === 'srv'), 'server key only');
  assert.deepEqual(await drainPush({ fetchImpl: async () => { throw new Error('no calls'); }, env: {} }), { configured: false, sent: 0, failed: 0, dropped: 0 });
});

test('link preview (texts, social posts): an inviting title and an honest description', () => {
  for (const f of ['index.html']) { // 404.html is built from it
    const html = text(f);
    assert.match(html, /<meta property="og:title" content="Find the art you’ll fall in love with">/, f);
    assert.match(html, /<meta property="og:description" content="[^"]{40,160}">/, f);
    assert.match(html, /<meta property="og:image" content="https:\/\/abremi\.app\/brand\/share\.png">/, f);
  }
});

// ——— The sign-in email's button opens the app (Universal Links, 1.1) ———
import { onAppLink, appLinkTarget } from '../src/ui/native.js';

test('app links: only abremi.app sign-in links reach the app, at launch or later', async () => {
  const listeners = {};
  const cap = {
    isNativePlatform: () => true,
    isPluginAvailable: (n) => n === 'App',
    nativePromise: async (plugin, method) => (plugin === 'App' && method === 'getLaunchUrl' ? { url: 'https://abremi.app/#signin?t=launchtoken123' } : {}),
    addListener: (plugin, ev, cb) => { listeners[`${plugin}.${ev}`] = cb; return { remove() {} }; },
  };
  const opened = [];
  globalThis.Capacitor = cap;
  try {
    onAppLink((h) => opened.push(h), cap);
    await new Promise((r) => setTimeout(r, 5));
    listeners['App.appUrlOpen']({ url: 'https://abremi.app/#signin?t=abcdefghijk' });
    listeners['App.appUrlOpen']({ url: 'https://evil.example/#signin?t=abcdefghijk' });
    listeners['App.appUrlOpen']({ url: 'http://abremi.app/#signin?t=abcdefghijk' });
    listeners['App.appUrlOpen']({ url: 'not a url' });
  } finally { delete globalThis.Capacitor; }
  assert.deepEqual(opened, ['#signin?t=launchtoken123', '#signin?t=abcdefghijk']);
});

test('app links: email and shared links open the right place in the app; server links never do', () => {
  const cases = {
    'https://abremi.app/#signin?t=abc': '#signin?t=abc',
    'https://abremi.app/#art/w12': '#art/w12', // alert emails
    'https://abremi.app/#profile/alerts': '#profile/alerts',
    'https://abremi.app/art/u_abc-123': '#art/u_abc-123', // weekly email, shared links
    'https://www.abremi.app/artist/m_x/': '#artist/m_x',
    'https://abremi.app/es/master/jaime-colson': '#master/jaime-colson',
    'https://abremi.app/fr/featured': '#featured',
    'https://abremi.app/foundations': '#foundations',
    'https://abremi.app/': '', // "Open Abremi": Home
    'https://abremi.app/privacy': '/privacy',
  };
  for (const [url, want] of Object.entries(cases)) assert.equal(appLinkTarget(url), want, url);
  for (const url of ['https://abremi.app/api/unsubscribe?t=x', 'https://abremi.app/.well-known/apple-app-site-association', 'http://abremi.app/#art/w1',
    'https://evil.example/#art/w1', 'https://abremi.app.evil.example/art/w1', 'https://abremi.app/brand/email-header.png', 'https://abremi.app/art/a/b/c', 'nope'])
    assert.equal(appLinkTarget(url), null, url);
});

test('app links: the website names the app for its links (not server links), and the app claims abremi.app', () => {
  const aasa = json('.well-known/apple-app-site-association');
  const d = aasa.applinks.details[0];
  assert.deepEqual(d.appIDs, ['98UN68ZLF5.app.abremi']);
  const comps = d.components;
  assert.deepEqual(comps.slice(0, 2).map((c) => [c['/'], c.exclude]), [['/api/*', true], ['/.well-known/*', true]], 'unsubscribe and server links are excluded first');
  assert.deepEqual([comps[2]['/'], comps[2]['#']], ['/', 'signin*'], 'the sign-in button');
  // Every path the app claims is one appLinkTarget knows how to open.
  for (const c of comps.filter((x) => !x.exclude)) {
    const sample = `https://abremi.app${c['/'].replace('??', 'es').replace('*', 'x1')}${c['#'] ? `#${c['#'].replace('*', '')}` : ''}`;
    assert.notEqual(appLinkTarget(sample), null, sample);
  }
  const h = json('vercel.json').headers.find((x) => x.source === '/.well-known/apple-app-site-association');
  assert.equal(h.headers.find((x) => x.key === 'Content-Type').value, 'application/json');
  assert.match(text('ios/App/App/App.entitlements'), /com\.apple\.developer\.associated-domains<\/key>\s*<array>\s*<string>applinks:abremi\.app<\/string>/);
  assert.match(text('ios/App/App/SceneDelegate.swift'), /continue userActivity[\s\S]*SceneDelegateProxy\.shared\.scene\(scene, continue: userActivity\)/);
  assert.match(text('src/ui/app.js'), /standalone: Boolean\(pwa\?\.status\(\)\.standalone\) \|\| isNativeApp\(\)/, 'the app asks for the code, not the link');
});

test('speed: the app keeps its files (service worker) via App-Bound Domains, and phones skip see-through blur', () => {
  assert.equal(json('capacitor.config.json').ios.limitsNavigationsToAppBoundDomains, true);
  assert.match(text('ios/App/App/Info.plist'), /<key>WKAppBoundDomains<\/key>\s*<array>\s*<string>abremi\.app<\/string>\s*<\/array>/);
  const css = text('src/ui/styles.css');
  const phones = css.slice(css.lastIndexOf('@media (hover: none) {'));
  for (const sel of ['.nav', '.trail', '.tabbar']) assert.ok(phones.includes(sel), sel);
  assert.match(phones, /backdrop-filter: none !important/);
});

test('search: Google can read the site name and logo (structured data), and new visitors see Join free', () => {
  const html = text('index.html');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const byType = Object.fromEntries(ld['@graph'].map((x) => [x['@type'], x]));
  assert.equal(byType.WebSite.name, 'Abremi');
  assert.equal(byType.WebSite.url, 'https://abremi.app/');
  assert.equal(byType.Organization.logo, 'https://abremi.app/brand/app-icon-1024.png');
  assert.ok(existsSync(new URL('../brand/app-icon-1024.png', import.meta.url)));
  assert.match(text('src/ui/app.js'), /nav-signin">\$\{t\('Join free'\)\}/);
});

test('version 1.1: the project says 1.1 (Debug and Release); What\'s New is ready in 5 languages', () => {
  const pbx = text('ios/App/App.xcodeproj/project.pbxproj');
  assert.equal((pbx.match(/MARKETING_VERSION = 1\.1;/g) || []).length, 2);
  assert.doesNotMatch(pbx, /MARKETING_VERSION = 1\.0;/);
  const listing = text('docs/app-store-listing.md');
  const notes = listing.slice(listing.indexOf("### What's New in This Version"));
  for (const lang of ['English (U.S.)', 'Spanish (Mexico)', 'French', 'Portuguese (Brazil)', 'Chinese (Simplified)']) assert.ok(notes.includes(`**${lang}**`), lang);
  assert.doesNotMatch(notes, /\b(buy|purchase|checkout|comprar|acheter)\b/i, 'no claim that buying works');
});
