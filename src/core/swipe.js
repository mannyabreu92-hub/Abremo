// Swipe discovery (feature switch swipe_discovery): one work at a time, full screen.
// Right admires, left passes, up treasures. What you see next comes from the personal feed
// (core/feed.js): mostly what your taste leans toward, with some room to be surprised.
// Pure functions, so the rules can be tested without a browser. Rankings are untouched:
// a swipe is the same admiration, treasure or pass as the buttons everywhere else.

/** How far (in CSS pixels) a card must travel, or how fast (px/ms) it must be flicked, to count. */
export const SWIPE_DISTANCE = 90;
export const SWIPE_FLICK = 0.55;

/**
 * What a drag means once the finger lifts: 'like' (right), 'pass' (left), 'super' (up), or null
 * (not far or fast enough: the card springs back). Down does nothing, so a scroll never acts.
 * @param {number} dx @param {number} dy @param {{ vx?: number, vy?: number, distance?: number, flick?: number }} [o]
 */
export function swipeAction(dx, dy, { vx = 0, vy = 0, distance = SWIPE_DISTANCE, flick = SWIPE_FLICK } = {}) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (dy < 0 && ay > ax * 1.2 && (ay >= distance || (vy <= -flick && ay >= distance / 2))) return 'super';
  if (ax > ay && (ax >= distance || (Math.abs(vx) >= flick && ax >= distance / 2))) return dx > 0 ? 'like' : 'pass';
  return null;
}

/** The hint shown on the card while it is being dragged (same rules, any distance). */
export function swipeLean(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) < 24) return null;
  if (dy < 0 && ay > ax * 1.2) return 'super';
  return ax > ay ? (dx > 0 ? 'like' : 'pass') : null;
}

/**
 * The reaction to store for a swipe, given what is already stored. Never takes anything away:
 * passing a work you admire keeps the admiration, admiring a treasure keeps the treasure.
 * Returns null when nothing needs to change.
 */
export function swipeReaction(kind, prev) {
  if (kind === 'super') return prev === 'super' ? null : 'super';
  if (kind === 'like') return prev === 'like' || prev === 'super' ? null : 'like';
  if (kind === 'pass') return prev ? null : 'pass';
  return null;
}

/**
 * Today's Art of the Day, the cover of the swipe deck: the same work that leads the homepage,
 * then the Daily Masterpiece, then the top-ranked work.
 */
export function artOfTheDay({ hung = null, masterpiece = null, top = null } = {}) {
  return hung || masterpiece || top || null;
}
