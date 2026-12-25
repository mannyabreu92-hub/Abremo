// Invite friends (switch invite_friends, 0052). Every member gets a personal link (#invite/<code>).
// The inviter sees only how many people joined with it, never who. No rewards.
import { esc, Icon, PremiumButton, t } from '../components.js';

export const INVITE_CODE_RE = /^[a-z0-9]{8}$/;

export function inviteLink(code, origin = 'https://abremi.app') {
  return `${origin}/#invite/${code}`;
}

/** The text that goes with the link when it is shared. */
export function inviteMessage(link) {
  return t('Join me on Abremi, a home for art where the rankings come from people, not money: {link}', { link });
}

/** The card on the Me page. */
export function inviteCardHTML({ link = '', joined = 0, error = '', canShare = false } = {}) {
  return `<section class="panel invite-card">
    <p class="eyebrow">${Icon('user', { size: 14 })} ${t('Invite friends')}</p>
    <h3 class="sub-head">${t('Bring your friends to Abremi')}</h3>
    <p class="muted">${t('Share your personal link. Abremi grows with every art lover and artist who joins.')}</p>
    ${error ? `<p class="form-error">${esc(error)}</p>` : link ? `
    <label class="field invite-link"><span class="sr-only">${t('Your invite link')}</span><input id="invite-link" readonly value="${esc(link)}"></label>
    <div class="detail-actions">
      ${canShare ? PremiumButton('Share', { act: 'friend-share', icon: 'share' }) : ''}
      ${PremiumButton('Copy link', { act: 'friend-copy', variant: canShare ? 'secondary' : 'primary' })}
    </div>
    <p class="invite-count">${joined === 1 ? t('1 person joined with your link.') : joined > 1 ? t('{n} people joined with your link.', { n: joined }) : t('No one has joined with your link yet.')}</p>
    <p class="fine">${t('You see only how many people joined, never who. There are no rewards and nothing changes in the rankings.')}</p>` : `<p class="muted">${t('Getting your link…')}</p>`}
  </section>`;
}

/** The page someone sees when they open an invite link. */
export function inviteLandingHTML({ signedIn = false } = {}) {
  return `<div class="shell invite-landing">
    <p class="eyebrow">${t('You’re invited')}</p>
    <h1 class="display-md">${t('A friend invited you to Abremi')}</h1>
    <p class="lede">${t('Abremi is a home for art, where the rankings come from people, not money. Discover artists from around the world, admire the works you love and vote in Art Battles.')}</p>
    ${signedIn
    ? `<p class="muted">${t('You’re already a member. Welcome back.')}</p><div class="detail-actions"><a class="btn btn-primary" href="#discover">${t('Discover')}</a></div>`
    : `<div class="detail-actions">${PremiumButton('Join free', { act: 'sign-in' })}<a class="btn btn-secondary" href="#discover">${t('Look around first')}</a></div>
    <p class="fine">${t('Free to join. No payment needed.')}</p>`}
  </div>`;
}
