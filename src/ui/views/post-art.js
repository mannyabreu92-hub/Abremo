// "Post your art" (switch post_your_art, migration 0049). Every member gets a button to post their
// own work. Posting uses today's Artist role, so before anything changes:
//  - a Fan (or a guest) is asked once: "Post as an artist?"
//  - a Collector or Critic is told what switching to Artist changes (vote weight, and the verified
//    role that only a moderator can give back). Nothing changes unless they choose it.
// The upload form then asks them to confirm the work is their own. Pure HTML builders; app.js wires
// the actions. Rankings maths is unchanged: weights come from src/core/scoring.js.

import { esc, Icon, PremiumButton } from '../components.js';
import { t } from '../i18n.js';
import { ROLES } from '../../core/scoring.js';

const weightOf = (id) => ROLES.find((r) => r.id === id)?.weight ?? 1;

/** The button on Me and Community. */
export function postArtButtonHTML() {
  return `<button class="btn btn-primary publish-cta post-art-cta" data-act="post-art">${Icon('plus', { size: 16 })} ${t('Post your art')}</button>`;
}

/**
 * The question before posting. role: the member's role now ('fan' for guests).
 * @param {{ role: string, signedIn: boolean, busy?: boolean }} s
 */
export function postArtSheetHTML({ role, signedIn, busy = false }) {
  const verified = role === 'collector' || role === 'critic';
  const roleName = t(ROLES.find((r) => r.id === role)?.label || 'Fan');
  const confirm = PremiumButton(verified ? t('Switch to Artist and post') : signedIn ? t('Yes, post my art') : t('Sign in and post'),
    { act: 'post-art-confirm', attrs: busy ? 'disabled' : '' });
  const later = PremiumButton(t('Not now'), { act: 'close-sheet', variant: 'ghost' });
  return `<div class="sheet-form post-art-sheet">
    <p class="eyebrow">${t('Post your art')}</p>
    ${verified ? `<h2 class="display-sm">${t('Posting means switching to Artist')}</h2>
      <ul class="post-art-changes">
        <li>${esc(t('Your votes would count ×{a} instead of ×{b}.', { a: weightOf('artist'), b: weightOf(role) }))}</li>
        <li>${esc(t('You’d stop being a verified {role}. Only a moderator can give it back.', { role: roleName }))}</li>
      </ul>
      <p class="muted">${t('Nothing changes unless you choose it.')}</p>`
    : `<h2 class="display-sm">${t('Post as an artist?')}</h2>
      <p class="muted">${t('Your work shows under your name, on your artist page, and joins the rankings and Art Battles.')}</p>
      <p class="muted">${esc(t('You’ll be listed as an Artist, and your votes count ×{a}.', { a: weightOf('artist') }))}</p>`}
    <div class="detail-actions">${confirm}${later}</div>
    <p class="fine">${t('Only post work you made yourself.')}</p>
  </div>`;
}

/** The "this is my own work" box on the upload forms. */
export function ownWorkCheckHTML(name = 'ownwork', checked = false, attrs = '') {
  return `<label class="check own-work"><input type="checkbox" name="${name}" value="1"${checked ? ' checked' : ''} ${attrs}> ${t('I made this work myself. It isn’t someone else’s art.')}</label>`;
}
