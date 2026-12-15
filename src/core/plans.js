// Abremi plans: what each one includes. The database (supabase/migrations/0012) holds the same
// values and is the only thing that grants them; tests/db.test.js checks the two agree.
// Prices (0036) are shown only when the paid_tiers switch is on; billing stays test-mode until the product, provider, tax and
// refund reviews. Plans never affect rankings.

/**
 * @typedef {{ code: 'free' | 'pro' | 'elite' | 'gallery', name: string, audience: 'artist' | 'gallery',
 *   coach_monthly: number, analytics_days: number, max_upcoming_drops: number, priority_review: boolean,
 *   direct_opportunities: boolean, badge: 'Pro' | 'Elite' | null, sort: number, assistant_daily: number,
 *   price_cents_monthly: number | null, max_listed_works: number | null, max_collections: number | null,
 *   early_access_hours: number, includes_analytics: boolean, includes_drops: boolean, includes_auctions: boolean, includes_instant_alerts: boolean }} Plan
 */

/** @type {Plan[]} */
export const PLANS = [
  { code: 'free', name: 'Artist Free', audience: 'artist', coach_monthly: 0, analytics_days: 90, max_upcoming_drops: 1, priority_review: false, direct_opportunities: false, badge: null, sort: 1, assistant_daily: 30, price_cents_monthly: 0, max_listed_works: 10, max_collections: 3, early_access_hours: 0, includes_analytics: false, includes_drops: false, includes_auctions: false, includes_instant_alerts: false },
  { code: 'pro', name: 'Artist Pro', audience: 'artist', coach_monthly: 60, analytics_days: 365, max_upcoming_drops: 3, priority_review: false, direct_opportunities: false, badge: 'Pro', sort: 2, assistant_daily: 60, price_cents_monthly: 1200, max_listed_works: null, max_collections: null, early_access_hours: 24, includes_analytics: true, includes_drops: true, includes_auctions: true, includes_instant_alerts: true },
  { code: 'elite', name: 'Artist Elite', audience: 'artist', coach_monthly: 150, analytics_days: 365, max_upcoming_drops: 3, priority_review: true, direct_opportunities: false, badge: 'Elite', sort: 3, assistant_daily: 100, price_cents_monthly: 3900, max_listed_works: null, max_collections: null, early_access_hours: 36, includes_analytics: true, includes_drops: true, includes_auctions: true, includes_instant_alerts: true },
  { code: 'gallery', name: 'Gallery', audience: 'gallery', coach_monthly: 100, analytics_days: 90, max_upcoming_drops: 1, priority_review: false, direct_opportunities: true, badge: null, sort: 4, assistant_daily: 60, price_cents_monthly: null, max_listed_works: null, max_collections: null, early_access_hours: 0, includes_analytics: true, includes_drops: true, includes_auctions: true, includes_instant_alerts: false },
];

/** What every plan includes, whatever it costs. */
export const EVERY_PLAN = [
  'Publishing, discovery, rankings and Art Battles',
  'Competitions, Collector Radar inquiries and the Artist Passport',
  'Studio analytics and weekly reports',
];

/**
 * The plan's benefits, in plain words, for the Plans page: each is English text (the translation
 * key) and the numbers to fill in.
 * @param {Plan} p
 * @returns {[string, Record<string, string | number>?][]}
 */
export function planBenefits(p) {
  /** @type {[string, Record<string, string | number>?][]} */
  const out = [];
  if (p.audience === 'gallery') {
    out.push(['A verified gallery page']);
    if (p.direct_opportunities) out.push(['Opportunities published without waiting for review (10 a day)']);
    out.push(['{n} Career Coach requests a month (for gallery artists’ texts)', { n: p.coach_monthly }]);
    out.push(['{n} Abremi Guide messages a day', { n: p.assistant_daily }]);
    return out;
  }
  if (p.coach_monthly) out.push(['The Career Coach: {n} drafts a month', { n: p.coach_monthly }]);
  out.push(['{n} Abremi Guide messages a day', { n: p.assistant_daily }]);
  out.push([p.analytics_days >= 365 ? 'Analytics for up to a year' : 'Analytics for up to 90 days']);
  out.push([p.max_upcoming_drops === 1 ? '{n} upcoming drop at a time' : '{n} upcoming drops at a time', { n: p.max_upcoming_drops }]);
  if (p.priority_review) out.push(['Exhibitions reviewed first for your Passport']);
  if (p.badge) out.push([/^[AEIOU]/.test(p.badge) ? 'An {badge} badge on your artist page' : 'A {badge} badge on your artist page', { badge: p.badge }]);
  return out;
}

/** @param {string | null | undefined} code */
export const planByCode = (code) => PLANS.find((p) => p.code === code) || PLANS[0];
