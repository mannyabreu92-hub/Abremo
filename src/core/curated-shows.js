// Exhibitions (switch curated_shows, migration 0056): moderator-made shows that members walk
// through one work at a time. Pure rules, so they can be tested without a browser.

/**
 * The works of a show, in its order, that can be shown here: works that exist on Abremi and
 * aren't hidden for this visitor. Missing or hidden works are skipped, never shown as gaps.
 * @param {{ artwork_ids?: string[] }} show
 * @param {Record<string, any>} byId
 * @param {(w: any) => boolean} [hidden]
 */
export function showWorks(show, byId, hidden = (_w) => false) {
  return (show?.artwork_ids || []).map((id) => byId[id]).filter((w) => w && !hidden(w));
}

/**
 * A walk through a show has an opening wall (step 0), one step per work (1…n) and a closing
 * wall (n + 1). Moving never goes past either end.
 */
export function showStep(step, dir, total) {
  const last = total + 1;
  return Math.min(last, Math.max(0, (Number.isFinite(step) ? step : 0) + dir));
}

/** Shows worth listing for members: published, with at least one work they can see. */
export function visibleShows(list, byId, hidden) {
  return (list || []).filter((s) => s.published && showWorks(s, byId, hidden).length > 0);
}

/** Check a show before saving (the server checks the same rules again). Returns an error or ''. */
export function showProblem({ title = '', intro = '', ids = [], published = false }) {
  const name = title.trim();
  if (!name || name.length > 80) return 'Give the exhibition a title (up to 80 characters)';
  if (intro.length > 800) return 'The introduction can be up to 800 characters';
  if (ids.length > 60) return 'An exhibition can have up to 60 works';
  if (new Set(ids).size !== ids.length) return 'Each work can be in an exhibition only once';
  if (published && !ids.length) return 'Add at least one work before publishing';
  return '';
}
