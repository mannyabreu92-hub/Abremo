// The iPhone app (Capacitor, see capacitor.config.json) loads abremi.app in a web view and adds
// "AbremiApp/<n>" to the user agent. Inside it:
// - there is nothing to install (the install card and iPhone instructions are hidden);
// - paid plans are not sold or managed (Apple requires its own in-app purchase for digital plans);
// - sharing uses the iPhone share sheet.

/** @param {string} [ua] */
export const isNativeApp = (ua = globalThis.navigator?.userAgent || '') =>
  /\bAbremiApp\/\d/.test(ua) || Boolean(/** @type {any} */ (globalThis).Capacitor?.isNativePlatform?.());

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
