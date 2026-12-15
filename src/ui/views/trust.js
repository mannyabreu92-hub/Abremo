// Artist trust (feature switch artist_insights; migration 0032). Additive sections only: the artist and
// artwork pages keep their structure. Three kinds of information are kept apart, so nobody mistakes one
// for another: what the artist states, what Abremi has verified, and what the community has done.
// No authenticity claims: verification confirms who the artist is, nothing more.
import { Icon, PremiumButton, t } from '../components.js';
import { tn } from '../i18n.js';

export const IMAGE_USE = ['credit', 'ask', 'none'];
const USE_TITLE = { credit: () => t('Share with credit'), ask: () => t('Ask first'), none: () => t('No reuse') };
const USE_BODY = {
  credit: () => t('You may share images of these works online or in the press, with the artist’s name and a link to Abremi.'),
  ask: () => t('Please ask the artist before using images of these works.'),
  none: () => t('Please don’t reuse images of these works.'),
};
const useText = (policy) => (policy ? `<b>${USE_TITLE[policy]()}.</b> ${USE_BODY[policy]()}` : t('Not stated by the artist. Ask them before reusing images of their work.'));

/** One line under an artwork's details. */
export function imageUseLineHTML(policy, loading) {
  return `<p class="image-use-line"><span class="eyebrow">${t('Image use')}</span> ${loading ? t('Loading…') : useText(policy)}</p>`;
}

/**
 * @param {{ stated: { bio: boolean, statement: boolean, links: boolean, place: boolean }, verified: boolean, managed: boolean,
 *   community: { followers: number, admirations: number, treasures: number }, policy: string|null, loading: boolean, isMe: boolean }} p
 */
export function trustPanelHTML({ stated, verified, managed, community, policy, loading, isMe }) {
  return `<section class="trust-panel" aria-labelledby="trust-head">
    <h2 class="eyebrow" id="trust-head">${t('Where this information comes from')}</h2>
    <div class="trust-part">
      <h3 class="sub-head">${t('Stated by the artist')}</h3>
      <p class="muted">${t('Written by the artist. Abremi doesn’t check it.')}</p>
      <ul>
        <li>${t('Name')}</li>
        ${stated.place ? `<li>${t('City and country')}</li>` : ''}
        ${stated.bio ? `<li>${t('Bio')}</li>` : ''}
        ${stated.statement ? `<li>${t('Artist statement')}</li>` : ''}
        ${stated.links ? `<li>${t('Website and Instagram')}</li>` : ''}
        <li>${t('Each work’s title, medium, year, size and description')}</li>
      </ul>
    </div>
    <div class="trust-part">
      <h3 class="sub-head">${t('Verified by Abremi')}</h3>
      ${verified
        ? `<ul><li>${Icon('check', { size: 12 })} ${t('Identity confirmed by Abremi')}</li>${managed ? `<li>${Icon('check', { size: 12 })} ${t('Studio managed by the artist’s family, confirmed by Abremi')}</li>` : ''}</ul>`
        : `<p>${t('Nothing verified yet. Abremi hasn’t confirmed this artist’s identity.')}</p>`}
      <p class="fine">${t('Verification confirms who the artist is. It isn’t an appraisal, and it doesn’t authenticate individual works.')}</p>
    </div>
    <div class="trust-part">
      <h3 class="sub-head">${t('Community activity')}</h3>
      <p>${tn(community.followers, '{n} follower', '{n} followers')} · ${tn(community.admirations, '{n} admiration', '{n} admirations')} · ${tn(community.treasures, '{n} treasure', '{n} treasures')}</p>
      <p class="fine">${t('From members’ actions on Abremi. The artist’s own admirations don’t count.')}</p>
    </div>
    <div class="trust-part">
      <h3 class="sub-head">${t('Image use')}</h3>
      <p>${loading ? t('Loading…') : useText(policy)}</p>
      <p class="fine">${t('This is the artist’s own statement. Copyright stays with the artist.')}</p>
      ${isMe ? `<button class="link-arrow" data-act="image-use-open">${Icon('pen', { size: 14 })} ${t('Set how your images may be used')}</button>` : ''}
    </div>
  </section>`;
}

/** The artist's own setting, in a sheet. */
export function imageUseSheet(current) {
  return `<div class="sheet-body image-use-sheet">
    <h2 class="display-sm">${t('How may people use images of your work?')}</h2>
    <p class="muted">${t('Shown on your artist page and under each of your works. It states your wish; copyright stays with you.')}</p>
    <div class="image-use-options" role="radiogroup">
      ${IMAGE_USE.map((p) => `<button class="image-use-option${current === p ? ' is-on' : ''}" role="radio" aria-checked="${current === p}" data-act="image-use-set" data-v="${p}">
        <b>${USE_TITLE[p]()}</b><span>${USE_BODY[p]()}</span></button>`).join('')}
    </div>
    ${current ? `<button class="link-arrow" data-act="image-use-set" data-v="">${t('Clear my choice')}</button>` : ''}
    ${PremiumButton('Done', { act: 'close-sheet', variant: 'secondary' })}
  </div>`;
}
