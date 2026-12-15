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
 * Discover row order: your own rows first, then the first styles, then Featured, then the rest.
 * Only the position on the page changes; what is in each row does not.
 */
export function arrangeDiscover({ featured = '', subscribers = '', forYou = '', styles = [] }, featuredAfterStyles = 2) {
  return [forYou, subscribers, ...styles.slice(0, featuredAfterStyles), featured, ...styles.slice(featuredAfterStyles)].filter(Boolean);
}
