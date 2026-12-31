// Paid tiers (supabase/migrations/0036, behind the paid_tiers switch): the pricing page and the
// upgrade walls. Pure HTML builders. Every limit shown here is enforced by the database; these pages
// only explain it. Discovery is never gated, so nothing here appears while browsing or collecting.
// Honest by construction: prices come from src/core/plans.js (checked against the database), the
// commission rate comes from the database (commission_rates()), and features that aren't built yet are
// listed separately as "coming next", never as included.

import { esc, Icon, PremiumButton, SectionHeader } from '../components.js';
import { isNativeApp } from '../native.js';
import { planByCode } from '../../core/plans.js';
import { t, formatDate } from '../i18n.js';

export const TIERS = ['free', 'pro', 'elite'];
export const TIER_NAMES = { free: 'Free', pro: 'Pro', elite: 'Elite' };

/** "$12" from 1200 cents (prices are in US dollars). */
export const dollars = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
/** "20%" from 0.2. */
export const percent = (rate) => `${Math.round(rate * 1000) / 10}%`;

/** The paid features a wall can name: what each is, in one plain sentence. */
export const PAID_FEATURES = {
  analytics: { title: 'Studio analytics', body: 'Views, admirations, treasures, follower growth and collector interest for each of your works, over time.' },
  drops: { title: 'Drops and editions', body: 'Schedule the release of new works, or offer a work as a numbered edition of prints.' },
  auctions: { title: 'Auctions', body: 'Put one of your works up for auction with a starting price and an optional reserve.' },
  instant_alerts: { title: 'Instant email alerts', body: 'Get an email the moment an artist you follow announces a drop or a work you treasured changes price. The same alerts stay free in the app.' },
  early_access: { title: 'Early access to drops', body: 'See the works in upcoming drops before everyone else: {pro} hours early with Pro, {elite} hours early with Elite.' },
  listings: { title: 'Unlimited listings', body: 'Free accounts list up to {free} works. Works beyond that are kept, never deleted, and you choose which are listed.' },
  collections: { title: 'Unlimited collections', body: 'Free accounts keep up to {free} collections. The collections you already have are never removed.' },
};

/** The numbers a feature's sentence needs, from the plan catalog. */
function featureVars(feature) {
  const free = planByCode('free'), pro = planByCode('pro'), elite = planByCode('elite');
  if (feature === 'early_access') return { pro: pro.early_access_hours, elite: elite.early_access_hours };
  if (feature === 'listings') return { free: free.max_listed_works ?? '' };
  if (feature === 'collections') return { free: free.max_collections ?? '' };
  return {};
}

/** What each tier includes today, in plain words: [text, vars]. */
export function tierIncludes(code, { rates = null } = {}) {
  const p = planByCode(code);
  const std = rates?.free;
  const own = rates?.[code];
  /** @type {[string, Record<string, string | number>?][]} */
  const out = [];
  if (code === 'free') {
    out.push(['Full discovery: the discovery loop, Art Battles, rankings, Foundations and Featured']);
    out.push(['Admire, treasure and follow as many artists as you like']);
    out.push(['Your Taste Map']);
    out.push(['In-app alerts: new work and drops from artists you follow, and price changes on works you treasured']);
    out.push(['Up to {n} collections', { n: p.max_collections ?? '' }]);
    out.push(['Buy works, send purchase interest and report problems']);
    out.push(['Artists: a profile and up to {n} listed works', { n: p.max_listed_works ?? '' }]);
  } else {
    out.push([code === 'pro' ? 'Everything in Free' : 'Everything in Pro']);
    if (code === 'pro') {
      out.push(['Unlimited listed works']);
      out.push(['Drops and editions']);
      // The iPhone app has no auctions (App Review 2.2: no test wording in the app).
      if (!isNativeApp()) out.push(['Auctions (in test mode for now: no real money changes hands yet)']);
      out.push(['Studio analytics: views, admirations, treasures, follower growth and collector interest']);
      out.push(['Unlimited collections']);
      out.push(['Instant email alerts: drops from artists you follow and price changes on works you treasured, as they happen']);
    }
    out.push([code === 'elite' ? 'Early access to drops: {n} hours before release, so Elite sees drops first' : 'Early access to drops: {n} hours before release', { n: p.early_access_hours }]);
    out.push([code === 'elite' ? 'An Elite badge on your profile' : 'A Pro badge on your profile']);
  }
  if (std != null) {
    if (code === 'elite') out.push(own != null ? ['Reduced commission on sales: {rate}', { rate: percent(own) }] : ['Reduced commission on sales: the rate will be announced before it applies (the standard {rate} until then)', { rate: percent(std) }]);
    else out.push(['Standard commission on sales: {rate}', { rate: percent(own ?? std) }]);
  }
  return out;
}

/** What each paid tier will add but isn't built yet: shown as "coming next", never as included. */
export const TIER_COMING = {
  free: [],
  pro: ['A portfolio page for your collection', 'The full Taste Map: complete history and taste comparisons'],
  elite: ['Private, off-market works', 'Eligibility for featured placement and priority in curated sections (chosen by curators, never by rankings)', 'Verified presentation on your profile'],
};

/**
 * The pricing page (the paid_tiers switch is on).
 * native: inside the iPhone app, plans are described but not priced, sold or managed (Apple's in-app purchase rules).
 * @param {{ community: boolean, signedIn: boolean, mine: any, tier: any, rates: any, payments: boolean, busy?: string, native?: boolean }} o
 */
export function tiersPage({ community, signedIn, mine, tier, rates, payments, busy = '', native = false }) {
  const current = tier?.plan || mine?.plan?.code || 'free';
  const status = signedIn && mine && current !== 'free'
    ? `<p class="plan-status">${Icon('check', { size: 16 })} <span>${t('You’re on {plan}', { plan: `<b>${esc(t(TIER_NAMES[current] || mine.plan.name))}</b>` })}${mine.ends_at ? ` ${esc(t('until {date}', { date: formatDate(mine.ends_at) }))}` : ''}${mine.source === 'grant' ? esc(t(', granted by Abremi')) : ''}.</span>
       ${mine.manage && !native ? PremiumButton(busy === 'manage' ? 'Opening…' : 'Manage or cancel', { act: 'plan-manage', variant: 'ghost', attrs: busy ? 'disabled' : '' }) : ''}</p>`
    : '';
  const action = (code) => {
    if (code === current) return `<span class="tag tag-gold">${t('Your plan')}</span>`;
    if (code === 'free') return '';
    if (native) return '';
    if (!community || !payments) return `<span class="tag">${t('Coming soon')}</span>`;
    if (!signedIn) return PremiumButton('Sign in to choose', { act: 'sign-in', variant: 'secondary' });
    return PremiumButton(busy === code ? 'Opening checkout…' : t('Choose {plan}', { plan: t(TIER_NAMES[code]) }), { act: 'plan-checkout', variant: code === 'pro' ? 'primary' : 'secondary', attrs: `data-v="${code}"${busy ? ' disabled' : ''}` });
  };
  const card = (code) => {
    const p = planByCode(code);
    const coming = TIER_COMING[code];
    return `<div class="plan tier-card${code === current ? ' is-on' : ''}" data-tier="${code}">
      <p class="plan-name">${esc(t(TIER_NAMES[code]))}</p>
      ${native ? '' : `<p class="plan-price"><b>${dollars(p.price_cents_monthly || 0)}</b>${code === 'free' ? '' : ` <small>${t('/ month')}</small>`}</p>`}
      <ul>${tierIncludes(code, { rates }).map(([x, vars]) => `<li>${Icon('check', { size: 16 })}${esc(t(x, vars))}</li>`).join('')}</ul>
      ${coming.length ? `<p class="tier-coming-label">${t('Coming next (not included yet)')}</p><ul class="tier-coming">${coming.map((x) => `<li>${Icon('clock', { size: 16 })}${esc(t(x))}</li>`).join('')}</ul>` : ''}
      ${action(code)}</div>`;
  };
  return `<div class="shell plans-page tiers-page">
    <header class="page-head"><p class="eyebrow">${t('Membership')}</p><h1 class="display-lg">${t('Plans')}</h1>
      <p class="muted">${t('Discovery is free, forever: browsing, Art Battles, rankings, admiring, treasuring, following and buying never need a plan. Pro and Elite add tools for selling and collecting seriously.')}</p></header>
    ${native && community ? `<p class="notice">${Icon('info', { size: 16 })} ${t('Plans can’t be bought or changed in the iPhone app.')}</p>`
      : community && !payments ? `<p class="notice">${Icon('info', { size: 16 })} ${t('Paid plans aren’t on sale yet. These are the planned prices: nothing can be bought until billing is switched on, and nothing is ever charged unless you choose it.')}</p>` : ''}
    ${!community ? `<p class="notice">${Icon('info', { size: 16 })} ${t('This is the on-device preview. Plans come with accounts.')}</p>` : ''}
    ${status}
    <div class="plan-grid tier-grid">${TIERS.map(card).join('')}</div>
    <section class="section section-tight">${SectionHeader({ eyebrow: 'Plain terms', title: 'What to know' })}
      <ul class="plain-list">
        ${native ? '' : `<li>${Icon('check', { size: 16 })} ${esc(t('Prices are in US dollars, billed monthly. Cancel anytime: you keep your plan until the end of the month you paid for, then move to Free.'))}</li>`}
        <li>${Icon('check', { size: 16 })} ${esc(t('Moving to Free never deletes anything. Works over the free limit are unlisted and kept, and listed again when you upgrade. Your collections stay.'))}</li>
        <li>${Icon('check', { size: 16 })} ${esc(t('Early access is to look: admiring, votes and buying open for everyone at the release time.'))}</li>
        <li>${Icon('check', { size: 16 })} ${esc(t('Buying artwork through Abremi isn’t switched on yet. Commission applies only to sales made once it is.'))}</li>
      </ul>
      <p class="fine"><b>${t('Our ranking promise:')}</b> ${t('admirations, votes, followers and scores count exactly the same whatever plan anyone is on. If Abremi ever offers paid promotion, it will be a separate, clearly labelled placement, never a change to the rankings.')}</p>
    </section>
    ${signedIn && tier ? usageHTML(tier) : ''}
  </div>`;
}

/** The member's own limits and usage, with the works their plan has unlisted (kept). */
export function usageHTML(tier) {
  const lim = (n, max) => (max == null ? t('{n} (unlimited)', { n }) : t('{n} of {max}', { n, max }));
  return `<section class="section section-tight" id="tier-usage">${SectionHeader({ eyebrow: 'Your account', title: 'Your plan in use' })}
    <ul class="plain-list">
      <li>${Icon('grid', { size: 16 })} ${esc(t('Listed works: {x}', { x: lim(tier.listed, tier.max_listed_works) }))}</li>
      <li>${Icon('bookmark', { size: 16 })} ${esc(t('Collections: {x}', { x: lim(tier.collections, tier.max_collections) }))}</li>
    </ul>
    ${tier.unlisted?.length ? `<p class="muted">${esc(t('Kept but not listed ({n}). Nothing was deleted: list one again when there’s room, or upgrade to list them all.', { n: tier.unlisted.length }))}</p>
      <ul class="tier-unlisted">${tier.unlisted.map((w) => `<li><span>${esc(w.title)}</span>${PremiumButton('List again', { act: 'tier-relist', variant: 'ghost', attrs: `data-id="${esc(w.id)}"` })}</li>`).join('')}</ul>` : ''}
  </section>`;
}

/**
 * An upgrade wall: what the feature is and which tier unlocks it. Never a dead end: it links to Plans.
 * @param {{ tier?: string, feature: string, inline?: boolean }} o
 */
export function planWallHTML({ tier = 'pro', feature, inline = false }) {
  const f = PAID_FEATURES[feature] || { title: 'A paid feature', body: '' };
  const p = planByCode(tier);
  const name = t(TIER_NAMES[tier] || 'Pro');
  const body = `<p class="eyebrow">${Icon('lock', { size: 14 })} ${esc(t('Included with {tier}', { tier: name }))}</p>
    <h2 class="display-md"${inline ? '' : ' id="modal-title"'}>${esc(t(f.title))}</h2>
    ${f.body ? `<p>${esc(t(f.body, featureVars(feature)))}</p>` : ''}
    ${isNativeApp() ? '' : `<p class="plan-price"><b>${esc(t(TIER_NAMES[tier] || 'Pro'))}</b> · ${dollars(p.price_cents_monthly || 0)} <small>${t('/ month')}</small></p>`}
    <p class="fine">${t('Discovery stays free: browsing, admiring, treasuring, following and buying never need a plan.')}</p>
    <div class="detail-actions"><a class="btn btn-primary" href="#plans" data-act="close-sheet-go" data-href="#plans"><span>${t('See plans')}</span></a>${inline ? '' : PremiumButton('Not now', { act: 'close-sheet', variant: 'ghost' })}</div>`;
  return inline ? `<section class="plan-wall plan-wall-inline" data-wall="${esc(feature)}" data-tier="${esc(tier)}">${body}</section>`
    : `<div class="plan-wall" data-wall="${esc(feature)}" data-tier="${esc(tier)}">${body}</div>`;
}

/** Sheet: the works of upcoming drops a Pro or Elite member can see early. */
export function earlyAccessSheet(works, { image = (p) => p, dropId = null } = {}) {
  const list = dropId ? works.filter((w) => w.drop_id === dropId) : works;
  return `<div class="early-access">
    <p class="eyebrow">${Icon('clock', { size: 14 })} ${t('Early access')}</p>
    <h2 class="display-md" id="modal-title">${t('Before the release')}</h2>
    ${list.length ? `<div class="early-grid">${list.map((w) => `<figure class="early-work">
        <img src="${esc(image(w.thumb_path))}" alt="${esc(w.title)}" loading="lazy">
        <figcaption><b>${esc(w.title)}</b><span>${esc(w.artist_name)} · ${esc(t('released {date}', { date: formatDate(w.release_at) }))}</span></figcaption></figure>`).join('')}</div>`
      : `<p class="muted">${t('Nothing in your early-access window yet. Works appear here once their release is close enough.')}</p>`}
    <p class="fine">${t('Early access is to look: admiring, votes and buying open for everyone at the release time.')}</p>
    ${PremiumButton('Done', { act: 'close-sheet', variant: 'secondary' })}
  </div>`;
}
