// Phase 6 member views: Plans, gallery accounts, and the feedback form.
// Pure HTML builders; app.js supplies the data. What each account gets is decided by the database
// (supabase/migrations/0012); these pages only show it.

import { esc, Icon, PremiumButton, EmptyState, SectionHeader, flag, countryName } from '../components.js';
import { PLANS, EVERY_PLAN, planBenefits } from '../../core/plans.js';
import { opportunityCard } from './careers.js';
import { t, formatDate } from '../i18n.js';

const day = (d) => formatDate(d);

/**
 * The Plans page. native: inside the iPhone app, plans are not sold or managed (Apple’s in-app purchase rules).
 * @param {{ community: boolean, signedIn: boolean, mine: any, payments: boolean, gallery: any, busy?: string, native?: boolean }} o
 */
export function plansPage({ community, signedIn, mine, payments, gallery, busy = '', native = false }) {
  const current = mine?.plan?.code || 'free';
  const verifiedGallery = gallery?.status === 'verified';
  const status = mine && current !== 'free'
    ? `<p class="plan-status">${Icon('check', { size: 16 })} <span>${t('You’re on {plan}', { plan: `<b>${esc(mine.plan.name)}</b>` })}${mine.ends_at ? ` ${esc(t('until {date}', { date: formatDate(mine.ends_at) }))}` : ''}${mine.source === 'grant' ? esc(t(', granted by Abremi')) : ''}.</span>
       ${mine.manage && !native ? PremiumButton(busy === 'manage' ? 'Opening…' : 'Manage or cancel', { act: 'plan-manage', variant: 'ghost', attrs: busy ? 'disabled' : '' }) : ''}</p>
     ${mine.plan.badge ? `<p class="plan-badge-switch"><button class="switch" role="switch" data-act="plan-badge" aria-pressed="${mine.show_badge !== false}" aria-checked="${mine.show_badge !== false}"><span></span></button>
       ${esc(t('Show my {badge} badge on my artist page', { badge: mine.plan.badge }))}</p>` : ''}`
    : '';
  const action = (p) => {
    if (p.code === current) return `<span class="tag tag-gold">${t('Your plan')}</span>`;
    if (p.code === 'free') return '';
    if (p.code === 'gallery' && !verifiedGallery) {
      return community && signedIn ? PremiumButton(gallery ? 'Your gallery application' : 'Apply as a gallery', { act: 'gallery-open', variant: 'secondary' }) : `<span class="tag">${t('For verified galleries')}</span>`;
    }
    if (native) return '';
    if (!community || !payments) return `<span class="tag">${t('Coming soon')}</span>`;
    if (!signedIn) return PremiumButton('Sign in to choose', { act: 'sign-in', variant: 'secondary' });
    return PremiumButton(busy === p.code ? 'Opening checkout…' : t('Choose {plan}', { plan: p.name }), { act: 'plan-checkout', variant: p.code === 'pro' ? 'primary' : 'secondary', attrs: `data-v="${p.code}"${busy ? ' disabled' : ''}` });
  };
  return `<div class="shell plans-page">
    <header class="page-head"><p class="eyebrow">${t('Membership')}</p><h1 class="display-lg">${t('Plans')}</h1>
      <p class="muted">${t('Every plan sees and is seen the same way. Plans add tools for your practice; they never change how work is ranked.')}</p></header>
    ${community && !payments ? `<p class="notice">${Icon('info', { size: 16 })} ${t('Paid plans aren’t on sale yet. Abremi is in beta: prices will be announced before anything can be bought, and nothing is charged unless you choose it.')}</p>` : ''}
    ${!community ? `<p class="notice">${Icon('info', { size: 16 })} ${t('This is the on-device preview. Plans come with accounts.')}</p>` : ''}
    ${native && community ? `<p class="notice">${Icon('info', { size: 16 })} ${t('Plans can’t be bought or changed in the iPhone app.')}</p>` : ''}
    ${status}
    <div class="plan-grid plan-grid-4">${PLANS.map((p) => `<div class="plan${p.code === current ? ' is-on' : ''}">
      <p class="plan-name">${esc(p.name)}</p>
      <p class="plan-price">${p.code === 'free' ? t('Free') : `<small class="plan-tba">${t('Price to be announced')}</small>`}</p>
      <ul>${planBenefits(p).map(([x, vars]) => `<li>${Icon('check', { size: 16 })}${esc(t(x, vars))}</li>`).join('')}</ul>
      ${action(p)}</div>`).join('')}</div>
    <section class="section section-tight">${SectionHeader({ eyebrow: 'Included in every plan', title: 'The essentials stay free' })}
      <ul class="plain-list">${EVERY_PLAN.map((x) => `<li>${Icon('check', { size: 16 })} ${esc(t(x))}</li>`).join('')}</ul>
      <p class="fine"><b>${t('Our ranking promise:')}</b> ${t('admirations, votes, followers and scores count exactly the same whatever plan anyone is on. If Abremi ever offers paid promotion, it will be a separate, clearly labelled placement, never a change to the rankings.')}</p>
    </section>
    ${community && signedIn ? gallerySummaryHTML(gallery) : ''}
  </div>`;
}

/** Gallery account status, with the way to apply or edit. */
export function gallerySummaryHTML(gallery) {
  const state = !gallery ? null : gallery.status;
  return `<section class="section section-tight" id="gallery-account">${SectionHeader({ eyebrow: 'For galleries', title: 'Gallery account' })}
    ${state === 'verified' ? `<p>${Icon('check', { size: 16 })} ${t('{gallery} is a verified gallery.', { gallery: `<a href="#gallery/${esc(gallery.id)}"><b>${esc(gallery.name)}</b></a>` })}</p>`
      : state === 'pending' ? `<p class="muted">${esc(t('{gallery}: waiting for a moderator to verify it.', { gallery: gallery.name }))}</p>`
      : state === 'rejected' ? `<p class="muted">${esc(t('{gallery} couldn’t be verified.', { gallery: gallery.name }))}${gallery.review_note ? ` ${esc(gallery.review_note)}` : ''} ${t('You can update the details and apply again.')}</p>`
      : `<p class="muted">${t('Galleries get a verified page on Abremi and can post open calls, exhibitions and residencies. A moderator checks every application.')}</p>`}
    ${PremiumButton(state ? 'Edit gallery details' : 'Apply as a gallery', { act: 'gallery-open', variant: 'secondary' })}
  </section>`;
}

/** Sheet: apply as a gallery, or edit the details (a new name goes back for review). */
export function galleryForm(g, { busy = false, error = '' } = {}) {
  const v = (k) => esc(g?.[k] || '');
  return `<form class="sheet-form" id="gallery-form">
    <p class="eyebrow">${t('Gallery account')}</p><h2 class="display-md" id="modal-title">${g ? t('Gallery details') : t('Apply as a gallery')}</h2>
    <p class="muted">${t('A moderator checks the website before the gallery is verified.')}${g?.status === 'verified' ? ` ${t('Changing the name sends it back for review.')}` : ''}</p>
    <label class="field"><span>${t('Gallery name')}</span><input id="gal-name" maxlength="120" required value="${v('name')}"></label>
    <div class="field-row">
      <label class="field"><span>${t('City')}</span><input id="gal-city" maxlength="80" required value="${v('city')}"></label>
      <label class="field"><span>${t('Country code')}</span><input id="gal-country" maxlength="2" required placeholder="PT" autocapitalize="characters" value="${v('country')}"></label>
    </div>
    <label class="field"><span>${t('Website (https)')}</span><input id="gal-website" type="url" maxlength="300" required placeholder="https://" value="${v('website')}"></label>
    <label class="field"><span>${t('About the gallery')}</span><textarea id="gal-bio" rows="4" maxlength="1000">${v('bio')}</textarea></label>
    ${error ? `<p class="form-error" id="gal-error" role="alert">${esc(error)}</p>` : '<p class="form-error" id="gal-error" role="alert" hidden></p>'}
    <div class="detail-actions">${PremiumButton(busy ? t('Sending…') : g ? t('Save') : t('Send for verification'), { act: 'gallery-submit', attrs: busy ? 'disabled' : '' })}</div>
  </form>`;
}

/** #gallery/<id>: a verified gallery's public page and its open listings. */
export function galleryPageHTML(g, { signedIn = false, artist = false } = {}) {
  if (!g) return `<div class="shell">${EmptyState({ icon: 'search', title: 'Gallery not found', body: 'It may not be verified yet.', action: `<a class="btn btn-secondary" href="#opportunities"><span>${t('Opportunities')}</span></a>` })}</div>`;
  return `<div class="shell gallery-page">
    <header class="page-head"><p class="eyebrow">${Icon('check', { size: 14 })} ${g.verified_at ? esc(t('Verified gallery since {date}', { date: day(g.verified_at) })) : t('Verified gallery')}</p>
      <h1 class="display-lg">${esc(g.name)}</h1>
      <p class="muted">${esc(g.city)} · <span class="flag">${flag(g.country)}</span> ${esc(countryName(g.country) || g.country)}</p>
      ${g.bio ? `<p class="lede">${esc(g.bio)}</p>` : ''}
      <a class="btn btn-secondary" href="${esc(g.website)}" target="_blank" rel="noopener noreferrer nofollow"><span>${t('Visit their website')}</span>${Icon('arrow', { size: 16 })}</a></header>
    <section class="section section-tight">${SectionHeader({ eyebrow: 'Open now', title: 'Opportunities' })}
      ${g.opportunities?.length ? `<div class="opportunity-list">${g.opportunities.map((o) => opportunityCard({ ...o, organizer: g.name, gallery_id: null }, { signedIn, artist })).join('')}</div>`
        : `<p class="muted">${t('No open listings right now.')}</p>`}</section>
  </div>`;
}

export const FEEDBACK_KINDS = { bug: 'Something’s broken', idea: 'An idea', other: 'Something else' };

/** Sheet: send feedback to the Abremi team. */
export function feedbackSheet({ kind = 'bug', busy = false, error = '' } = {}) {
  return `<form class="sheet-form" id="feedback-form">
    <p class="eyebrow">${t('Beta')}</p><h2 class="display-md" id="modal-title">${t('Send feedback')}</h2>
    <p class="muted">${t('It goes straight to the people building Abremi.')}</p>
    <div class="chip-row chip-row-wrap" role="radiogroup" aria-label="${t('Kind of feedback')}">${Object.entries(FEEDBACK_KINDS).map(([k, v]) => `<button type="button" class="chip${k === kind ? ' is-on' : ''}" role="radio" aria-checked="${k === kind}" data-act="feedback-kind" data-v="${k}">${esc(t(v))}</button>`).join('')}</div>
    <label class="field"><span>${t('What happened, or what would help?')}</span><textarea id="feedback-message" rows="5" maxlength="2000" required></textarea></label>
    ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
    <p class="fine">${t('Sent with the page you’re on and your browser type, nothing else.')}</p>
    <div class="detail-actions">${PremiumButton(busy ? t('Sending…') : t('Send'), { act: 'feedback-submit', attrs: busy ? 'disabled' : '' })}</div>
  </form>`;
}

/** The plan line on Profile. */
export function membershipCardHTML(mine, { community }) {
  const name = mine?.plan?.name || 'Artist Free';
  return `<section class="section section-tight">${SectionHeader({ eyebrow: 'Membership', title: 'Your plan', action: `<a class="link-arrow" href="#plans">${t('See plans')} ${Icon('arrow', { size: 16 })}</a>` })}
    <p>${community ? `<b>${esc(name)}</b>${mine?.ends_at ? ` · ${esc(t('until {date}', { date: day(mine.ends_at) }))}` : ''}` : t('Plans come with accounts.')}</p>
    <p class="fine">${t('Plans never change rankings.')}</p>
  </section>`;
}
