// The iPhone app (Capacitor, see capacitor.config.json) loads abremi.app in a web view and adds
// "AbremiApp/<n>" to the user agent. Inside it:
// - there is nothing to install (the install card and iPhone instructions are hidden);
// - paid plans are not sold or managed (Apple requires its own in-app purchase for digital plans);
// - sharing uses the iPhone share sheet;
// - Auctions are hidden while they are in test mode (practice bids only, so App Review would
//   see something that cannot really be used). Their links are hidden in styles.css, their
//   routes open Discover, and Rankings takes their place in the tab bar. Shop stays: original
//   artworks are physical goods, which Apple allows to be paid for outside in-app purchase.

/** @param {string} [ua] */
export const isNativeApp = (ua = globalThis.navigator?.userAgent || '') =>
  /\bAbremiApp\/\d/.test(ua) || Boolean(/** @type {any} */ (globalThis).Capacitor?.isNativePlatform?.());

/** Views the iPhone app does not show. A link or deep link to one opens Discover instead. */
export const NATIVE_HIDDEN_VIEWS = new Set(['auctions', 'auction']);

/** Call once at start-up. Returns true inside the iPhone app. */
export function initNative() {
  if (!isNativeApp()) return false;
  document.documentElement.classList.add('is-native-app', 'is-standalone');
  const cap = /** @type {any} */ (window).Capacitor;
  if (!navigator.share && cap) {
    /** @param {ShareData} d */
    const share = (d) => {
      const opts = { title: d.title, text: d.text, url: d.url, dialogTitle: d.title };
      if (cap.Plugins?.Share?.share) return cap.Plugins.Share.share(opts);
      if (cap.nativePromise) return cap.nativePromise('Share', 'share', opts);
      return Promise.reject(new Error('Sharing is unavailable'));
    };
    try { Object.defineProperty(navigator, 'share', { value: share, configurable: true }); } catch { /* read-only: keep the browser's */ }
  }
  return true;
}

// ——— Push notifications (0045, switch push_notifications) ———
// Talks to the PushNotifications plugin through Capacitor's bridge, which the iPhone app adds to
// every page it loads (abremi.app is loaded from the web, without Capacitor's own JavaScript).
const PUSH = 'PushNotifications';
const PUSH_KEY = 'abremi.push.token';

/** @param {any} [cap] */
export const pushAvailable = (cap = /** @type {any} */ (globalThis).Capacitor) =>
  Boolean(isNativeApp() && cap?.nativePromise && cap?.addListener && (!cap.isPluginAvailable || cap.isPluginAvailable(PUSH)));

/** The phone's push token when push is on for this phone, else ''. */
export const pushToken = () => { try { return localStorage.getItem(PUSH_KEY) || ''; } catch { return ''; } };
const savePushToken = (/** @type {string} */ t) => { try { if (t) localStorage.setItem(PUSH_KEY, t); else localStorage.removeItem(PUSH_KEY); } catch { /* private mode */ } };

/**
 * Asks iOS for permission and for this phone's push token. Resolves with the token; rejects with
 * {denied: true} when the member says no (or said no before: then only iOS Settings can change it).
 * @param {any} [cap]
 */
export async function enablePush(cap = /** @type {any} */ (globalThis).Capacitor, timeoutMs = 20000) {
  let perm = await cap.nativePromise(PUSH, 'checkPermissions', {});
  if (perm?.receive !== 'granted' && perm?.receive !== 'denied') perm = await cap.nativePromise(PUSH, 'requestPermissions', {});
  if (perm?.receive !== 'granted') throw Object.assign(new Error('Notifications are off for Abremi in iPhone Settings.'), { denied: true });
  const token = await new Promise((resolve, reject) => {
    const subs = [];
    const done = (/** @type {Function} */ fn, /** @type {any} */ v) => { clearTimeout(timer); subs.forEach((s) => s?.remove?.()); fn(v); };
    const timer = setTimeout(() => done(reject, new Error('The iPhone didn’t answer. Try again.')), timeoutMs);
    subs.push(cap.addListener(PUSH, 'registration', (/** @type {any} */ d) => (d?.value ? done(resolve, String(d.value)) : null)));
    subs.push(cap.addListener(PUSH, 'registrationError', (/** @type {any} */ d) => done(reject, new Error(d?.error || 'Couldn’t turn on notifications.'))));
    cap.nativePromise(PUSH, 'register', {}).catch((/** @type {any} */ e) => done(reject, e));
  });
  savePushToken(token);
  return token;
}

/** Forgets this phone's token here (the server copy is removed by the caller). */
export async function disablePush(cap = /** @type {any} */ (globalThis).Capacitor) {
  const token = pushToken();
  savePushToken('');
  try { await cap?.nativePromise?.(PUSH, 'unregister', {}); } catch { /* already off */ }
  return token;
}

/** Tapping a push opens its link (only pages inside the app; '' opens Home). */
export function onPushTap(/** @type {(link: string) => void} */ open, cap = /** @type {any} */ (globalThis).Capacitor) {
  if (!pushAvailable(cap)) return;
  cap.addListener(PUSH, 'pushNotificationActionPerformed', (/** @type {any} */ a) => {
    const link = String(a?.notification?.data?.link ?? '').replace(/^#\/?/, '');
    if (/^[\w\-/?=&%.]{0,200}$/.test(link) && !link.includes('..')) open(link);
  });
}

// ——— Links that open the app (Universal Links, app version 1.1+) ———
// abremi.app/.well-known/apple-app-site-association sends abremi.app links tapped in other apps
// (Mail above all) to the iPhone app instead of Safari: the sign-in button, the links in alert
// and weekly emails (abremi.app/#…, abremi.app/art/…) and shared pages. Unsubscribe links
// (/api/…) stay in the browser. The App plugin reports the link; appLinkTarget says where it goes.
const APP = 'App';
/** Share pages (abremi.app/[lang/]kind[/id]) and the app view each one opens. */
const SHARE_KINDS = new Set(['art', 'artist', 'collection', 'movement', 'master', 'featured', 'foundations', 'museum']);
/** Pages that live at a path in the app too. */
const PATH_PAGES = new Set(['/privacy', '/terms', '/contact']);

/**
 * Where an abremi.app link opens inside the app: '#…' (a view), '/privacy'-style paths, or ''
 * (Home). null for anything that isn't an https abremi.app link the app should take.
 * @param {string} url
 */
export function appLinkTarget(url) {
  let u;
  try { u = new URL(String(url || '')); } catch { return null; }
  if (u.protocol !== 'https:' || (u.hostname !== 'abremi.app' && u.hostname !== 'www.abremi.app')) return null;
  const path = u.pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/api/') || path.startsWith('/.well-known/')) return null;
  if (path === '/' || path === '/index.html') return u.hash.length > 1 ? u.hash : '';
  if (PATH_PAGES.has(path)) return path;
  const parts = path.slice(1).split('/');
  if (/^[a-z]{2}$/.test(parts[0]) && parts.length > 1) parts.shift(); // /es/master/… → master/…
  if (SHARE_KINDS.has(parts[0]) && parts.length <= 2 && parts.every((x) => x && x.length <= 120)) return `#${parts.join('/')}`;
  return null;
}

/** Calls open(target) for an abremi.app link that opened the app (at launch or later). See appLinkTarget. */
export function onAppLink(/** @type {(target: string) => void} */ open, cap = /** @type {any} */ (globalThis).Capacitor) {
  if (!isNativeApp() || !cap?.addListener || (cap.isPluginAvailable && !cap.isPluginAvailable(APP))) return;
  const take = (/** @type {any} */ d) => {
    const target = d?.url ? appLinkTarget(d.url) : null;
    if (target != null) open(target);
  };
  cap.addListener(APP, 'appUrlOpen', take);
  cap.nativePromise?.(APP, 'getLaunchUrl', {}).then(take, () => {});
}
