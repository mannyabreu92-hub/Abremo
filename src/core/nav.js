// Way-finding: which pages are "home bases" (the tabs), where Back goes, and where the
// Featured row sits on Discover. Pure functions so they can be tested without a browser.

/** The pages you reach from the tab bar. Every other page shows a Back bar. */
export const ROOT_VIEWS = ['home', 'discover', 'shop', 'auctions', 'community', 'profile'];

/** True when the page is a sub-page (needs a Back bar). */
export function isSubPage(name, param = '') {
  return !ROOT_VIEWS.includes(name) || !!param;
}

/**
 * Where Back goes. With in-app history (depth > 0) the browser goes back one step;
 * otherwise (opened from a link, or the app was just launched) we go up to the page's section.
 * @returns {{ history: true } | { hash: string }}
 */
export function backTarget(name, param, depth, sections = {}) {
  if (depth > 0) return { history: true };
  if (ROOT_VIEWS.includes(name) && param) return { hash: name };
  const up = sections[name] || 'home';
  return { hash: up === name ? 'home' : up };
}

/** A left-edge swipe to the right that counts as "go back". */
export function isBackSwipe(start, end) {
  if (!start || !end) return false;
  const dx = end.x - start.x;
  const dy = Math.abs(end.y - start.y);
  return start.x <= 28 && dx >= 72 && dy <= 60 && dx > dy * 2;
}

/**
 * Discover row order: your own rows first, then New from our artists (switch follow_news), then the
 * first styles, then Featured, then the rest.
 * Only the position on the page changes; what is in each row does not.
 */
export function arrangeDiscover({ featured = '', subscribers = '', forYou = '', fresh = '', life = '', styles = [] }, featuredAfterStyles = 2) {
  return [forYou, fresh, subscribers, life, ...styles.slice(0, featuredAfterStyles), featured, ...styles.slice(featuredAfterStyles)].filter(Boolean);
}

/**
 * A work strong enough to lead the homepage: a real uploaded photo of a member's work, or a
 * finished Abremi Original (not a street mural). Paid plans play no part in this.
 */
export function isHeroWorthy(w) {
  return !!w && ((!!w.image && !w.sample) || (!!w.original && w.category !== 'street'));
}

/**
 * The homepage's lead artwork. Today's Masterpiece when it is strong; otherwise one of the
 * highest-ranked strong works (in ranking order, changing each day). Falls back to the
 * masterpiece or the top work when nothing qualifies.
 */
export function heroArtwork({ ranked = [], masterpiece = null, day = 0, among = 8 }) {
  if (isHeroWorthy(masterpiece)) return masterpiece;
  const strong = ranked.filter(isHeroWorthy).slice(0, among);
  const pick = (list) => list[((day % list.length) + list.length) % list.length];
  if (strong.length) return pick(strong);
  // Nothing finished yet (e.g. only sample works): a top-ranked work in a style that paints well.
  const paintable = ranked.filter((w) => w && w.category !== 'street' && !WEAK_LEAD_STYLES.includes(w.style)).slice(0, among);
  if (paintable.length) return pick(paintable);
  return masterpiece || ranked[0] || null;
}

/** Styles whose sample pictures are too sparse to lead the page (a colour field, a few marks). */
export const WEAK_LEAD_STYLES = ['Abstract', 'Minimalism', 'Vaporwave'];

/**
 * The paintings from A Life in Pictures that hang at the top of the home page, one a day, in this
 * order: the boldest of the series. Only Abremi's own Originals hang here; members' photos are shown
 * as Today's Masterpiece further down. Paid plans play no part.
 */
export const HERO_SCENES = ['twoflags', 'colonial', 'malecon', 'firstnight', 'twoshadows', 'homecoming'];
export function heroOriginal(works = [], day = 0) {
  const list = HERO_SCENES.map((scene) => works.find((w) => w && w.series === 'life' && w.scene === scene)).filter(Boolean);
  return list.length ? list[((day % list.length) + list.length) % list.length] : null;
}
