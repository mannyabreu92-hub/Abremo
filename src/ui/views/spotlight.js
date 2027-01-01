// Artist Spotlight (0061, switch artist_spotlight). Artists tap "Feature me"; the database checks the
// rules every time the Spotlight is read, with no moderator step. It is never paid for and never
// changes rankings. Pure HTML builders; app.js supplies the data.

import { esc, Icon, PremiumButton, SectionHeader } from '../components.js';
import { t } from '../i18n.js';

/** The rules, in the order the checklist shows them. Keys match the database's checks. */
export const SPOTLIGHT_RULES = [
  ['photo', 'A profile photo'],
  ['bio', 'A short bio (at least 20 characters)'],
  ['works', 'At least 3 published works'],
  ['age', 'Your artist page is at least 7 days old'],
  ['reports', 'No open reports on you or your work'],
];

/**
 * The Spotlight row. cards: HTML of the artist cards (already built); canJoin: the viewer is an artist
 * who isn't in it yet.
 */
export function spotlightSection(cards, { canJoin = false } = {}) {
  if (!cards.length && !canJoin) return '';
  const action = canJoin ? `<button class="link-arrow" data-act="feature-me-open">${t('Feature me')} ${Icon('arrow', { size: 16 })}</button>` : '';
  return `<section class="section spotlight" id="spotlight">
    ${SectionHeader({ eyebrow: 'Artists who chose to be seen', title: 'Artist Spotlight', action })}
    <p class="muted spotlight-note">${t('Any artist can ask to be featured here. They appear as soon as they meet our rules. Not ranked, and never paid for.')}</p>
    ${cards.length ? `<div class="artist-grid">${cards.join('')}</div>`
      : `<p class="muted">${t('Nobody is in the Spotlight yet. It could be you.')}</p>`}
  </section>`;
}

/** The button on the artist's own page. status: from featureMeStatus(), or null while loading. */
export function featureMeButton(status) {
  const label = status?.listed ? t('In the Artist Spotlight') : status?.opted_in ? t('Feature me: almost there') : t('Feature me');
  return `<button class="link-arrow feature-me-btn${status?.listed ? ' is-on' : ''}" data-act="feature-me-open">${Icon('spark', { size: 14 })} ${esc(label)}</button>`;
}

/** The sheet: what the Spotlight is, the checklist, and the switch. */
export function featureMeSheet(status, { busy = false, error = '' } = {}) {
  const checks = status?.checks || {};
  const missing = SPOTLIGHT_RULES.filter(([k]) => !checks[k]);
  const list = SPOTLIGHT_RULES.map(([k, label]) => `<li class="${checks[k] ? 'is-met' : 'is-missing'}">
      ${Icon(checks[k] ? 'check' : 'x', { size: 16 })} <span>${t(label)}</span>
      <span class="sr-only">${checks[k] ? t('Done') : t('Not yet')}</span></li>`).join('');
  const state = !status ? ''
    : status.removed ? `<p class="notice">${Icon('info', { size: 16 })} ${t('A moderator took your page out of the Spotlight. Contact us if you think this is a mistake.')}</p>`
    : status.listed ? `<p class="notice">${Icon('check', { size: 16 })} ${t('You’re in the Artist Spotlight now.')}</p>`
    : status.opted_in ? `<p class="notice">${Icon('info', { size: 16 })} ${t('You asked to be featured. You’ll appear as soon as everything below is done.')}</p>`
    : '';
  const next = status?.opted_in && !status.removed
    ? PremiumButton(busy ? 'Saving…' : 'Stop featuring me', { act: 'feature-me-set', variant: 'secondary', attrs: `data-v=""${busy ? ' disabled' : ''}` })
    : status?.removed ? ''
    : PremiumButton(busy ? 'Saving…' : 'Feature me', { act: 'feature-me-set', attrs: `data-v="1"${busy ? ' disabled' : ''}` });
  return `<div class="sheet-form feature-me">
    <p class="eyebrow">${t('Artist Spotlight')}</p>
    <h2 class="display-md" id="modal-title">${t('Get featured')}</h2>
    <p class="muted">${t('Show your work next to the artists on Abremi’s Home and Featured pages. No application and no waiting for approval: you appear as soon as these are done.')}</p>
    ${state}
    <ul class="spotlight-checklist">${list}</ul>
    ${missing.length && !status?.removed ? `<p class="fine">${t('Edit your artist profile to add a photo and bio, and publish your works from the Studio.')}</p>` : ''}
    <p class="fine">${t('The Spotlight is never paid for and never changes rankings. Reports on your work take you out until a moderator checks them.')}</p>
    ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
    <div class="detail-actions">${next}
      ${missing.some(([k]) => k === 'photo' || k === 'bio') ? PremiumButton('Edit your artist profile', { act: 'edit-artist-profile', variant: 'ghost' }) : ''}</div>
  </div>`;
}

/** Admin: everyone who asked, whether each rule is met, and a way to take someone out (or back in). */
export function adminSpotlightHTML(list) {
  if (!list?.length) return `<p class="muted">Nobody has asked to be featured yet.</p>`;
  return `<ul class="plain-list admin-spotlight">${list.map((o) => {
    const met = SPOTLIGHT_RULES.filter(([k]) => o.checks?.[k]).length;
    return `<li class="panel"><a href="#artist/${esc(o.artist_id)}"><b>${esc(o.name || o.artist_id)}</b></a>
      <small class="muted">${o.removed ? 'Removed by a moderator' : met === SPOTLIGHT_RULES.length ? 'In the Spotlight' : `${met} of ${SPOTLIGHT_RULES.length} rules met`}</small>
      ${PremiumButton(o.removed ? 'Let back in' : 'Remove from Spotlight', { act: 'admin-spotlight', variant: 'secondary', attrs: `data-id="${esc(o.artist_id)}" data-v="${o.removed ? '' : '1'}"${o.removed ? '' : ' data-danger'}` })}</li>`;
  }).join('')}</ul>`;
}
