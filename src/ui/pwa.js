// Installable app: service worker (offline + updates), install prompts, offline indicator.

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// The iPhone app counts as installed: it never offers to install itself.
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || /** @type {any} */ (navigator).standalone === true || /\bAbremiApp\/\d/.test(navigator.userAgent);

/** This page's build, stamped into index.html by scripts/gen-sw.js (same value as the service worker's VERSION). */
export const pageBuild = () => document.querySelector('meta[name="abremi-build"]')?.getAttribute('content') || '';

const session = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};

/** Asks a service worker which version it is; null when it doesn't answer (older workers can't). */
function workerVersion(worker, ms = 3000) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), ms);
    channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data); };
    try { worker.postMessage({ type: 'VERSION' }, [channel.port2]); } catch { clearTimeout(timer); resolve(null); }
  });
}

/** Resolves with the registration's newer worker once it has installed, or null. */
function installedWorker(reg, ms = 20000) {
  if (reg.waiting) return Promise.resolve(reg.waiting);
  const worker = reg.installing;
  if (!worker) return Promise.resolve(null);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') { clearTimeout(timer); resolve(worker); }
      if (worker.state === 'redundant') { clearTimeout(timer); resolve(null); }
    });
  });
}

/**
 * hooks: { toast(msg, opts), onChange(), report?(message) } — onChange re-renders anything showing
 * install state; report sends a line to the error log.
 */
export function initPWA(hooks) {
  let deferredPrompt = null;
  let registration = null; // the service worker registration, once registered
  let reloading = false;
  let waitingWorker = null;
  let updateRequested = false;
  const root = document.documentElement;
  root.classList.toggle('is-standalone', isStandalone());

  // ——— Install ———
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // we show our own, quieter entry points
    deferredPrompt = e;
    hooks.onChange();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hooks.toast('Abremi is on your home screen', { force: true });
    hooks.onChange();
  });
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change', () => {
    root.classList.toggle('is-standalone', isStandalone());
    hooks.onChange();
  });

  // ——— Offline indicator ———
  const network = () => {
    root.classList.toggle('is-offline', !navigator.onLine);
  };
  window.addEventListener('offline', () => { network(); hooks.toast('You’re offline. Your treasures are still here.', { force: true, duration: 3500 }); });
  window.addEventListener('online', () => { network(); hooks.toast('Back online', { force: true }); });
  network();

  // ——— Service worker ———
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && secure) {
    const offerUpdate = (worker) => {
      waitingWorker = worker;
      hooks.toast('A new version of Abremi is ready', { action: 'Refresh', act: 'pwa-update', duration: 12000, force: true });
    };
    // A newer version taking over this page (asked for here, or in another tab) reloads it, so a page
    // never runs a mix of old and new files. A first install claims the page silently.
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if ((updateRequested || hadController) && !reloading) { reloading = true; location.reload(); }
    });
    navigator.serviceWorker.register('./sw.js').then(async (reg) => {
      registration = reg;
      if (await syncVersion(reg)) return;
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(worker);
        });
      });
      const check = () => { if (!document.hidden) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', check);
      setInterval(check, 60 * 60 * 1000);
    }).catch((e) => console.warn('Service worker registration failed', e));
  }

  /**
   * The page (fetched fresh) says which build it is; the service worker serving its files says which
   * it has. When they differ, the files are from an older offline copy: switch to the newest now
   * (once per build per tab) rather than run a mix. Returns true when a reload is on its way.
   */
  async function syncVersion(reg) {
    const controller = navigator.serviceWorker.controller;
    const build = pageBuild();
    if (!controller || !build || !navigator.onLine) return false;
    const running = await workerVersion(controller);
    if (running === build) return false;
    if (session.get('abremi-sync') === build) return false; // already tried in this tab
    session.set('abremi-sync', build);
    hooks.report?.(`Offline copy ${running || 'unknown'} differs from page ${build}; updating`);
    await reg.update().catch(() => {});
    const worker = await installedWorker(reg);
    if (worker) {
      updateRequested = true;
      worker.postMessage({ type: 'SKIP_WAITING' });
      return true;
    }
    return repair('no newer offline copy to switch to');
  }

  /**
   * Last resort when the app's files don't match (e.g. "… is not a function" from an old file):
   * drop the offline copy and reload from the network. Once per tab, so it can never loop.
   * Returns true when a reload is on its way.
   */
  async function repair(reason) {
    if (session.get('abremi-repaired')) return false;
    session.set('abremi-repaired', String(Date.now()));
    hooks.report?.(`Repairing the offline copy: ${reason}`);
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('abremi-shell-')).map((k) => caches.delete(k)));
    } catch { /* caches unavailable */ }
    try { await registration?.unregister(); } catch { /* not registered */ }
    reloading = true;
    location.reload();
    return true;
  }
  return {
    repair,
    /** What to offer: a native prompt, iPhone instructions, or nothing (already installed / unsupported). */
    status() {
      const standalone = isStandalone();
      const ios = isIOS();
      return { standalone, canPrompt: Boolean(deferredPrompt), ios, available: !standalone && (Boolean(deferredPrompt) || ios) };
    },
    /** Returns 'prompted' | 'ios' | 'unavailable'. */
    async install() {
      if (deferredPrompt) {
        const prompt = deferredPrompt;
        deferredPrompt = null;
        prompt.prompt();
        await prompt.userChoice.catch(() => null);
        hooks.onChange();
        return 'prompted';
      }
      return isIOS() && !isStandalone() ? 'ios' : 'unavailable';
    },
    applyUpdate() {
      if (!waitingWorker) return location.reload();
      updateRequested = true;
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    },
  };
}
