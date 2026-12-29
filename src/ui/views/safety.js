// Safety and account control: blocking members and deleting your account.
// Pure HTML builders; app.js owns the state and the actions.

import { esc, Icon, PremiumButton, t } from '../components.js';

/** Confirm before blocking. name: who you are blocking (may be empty for a post author we can't name).
 * content: true when blocking from a post or comment, which is also sent to the moderators. */
export function blockSheetHTML({ name = '', error = '', busy = false, content = false } = {}) {
  return `<div class="auth safety-sheet">
    <p class="eyebrow">${t('Block')}</p>
    <h2 class="display-sm" id="modal-title">${name ? esc(t('Block {name}?', { name })) : t('Block this member?')}</h2>
    <ul class="safety-points">
      <li>${t('You won’t see their posts or comments, and they won’t see yours.')}</li>
      <li>${t('They can’t message you or send you inquiries.')}</li>
      <li>${t('They aren’t told. You can unblock them any time from your account.')}</li>
    </ul>
    ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
    <div class="detail-actions">
      ${PremiumButton(busy ? 'Blocking…' : 'Block', { act: 'block-confirm', attrs: busy ? 'disabled data-danger' : 'data-danger' })}
      ${PremiumButton('Cancel', { act: 'close-sheet', variant: 'ghost' })}
    </div>
    <p class="fine">${content ? t('This post or comment is also sent to our moderators, who check it and remove it if it breaks the rules.')
      : t('If they broke the rules, report the post or comment too, so a moderator can act.')}</p>
  </div>`;
}

/** The members you blocked. list: null while loading, else [{ id, name, artist_id, blocked_at }]. */
export function blockedMembersHTML(list, { error = '' } = {}) {
  const body = error ? `<p class="form-error" role="alert">${esc(error)}</p>`
    : list == null ? '<div class="skeleton-list" aria-hidden="true"><div class="skel skel-row"></div><div class="skel skel-row"></div></div>'
      : !list.length ? `<p class="muted">${t('You haven’t blocked anyone.')}</p>`
        : `<ul class="blocked-list">${list.map((m) => `<li>
            <span class="blocked-name">${m.artist_id ? `<a href="#artist/${encodeURIComponent(m.artist_id)}" data-act="close-sheet">${esc(m.name || t('Member'))}</a>` : esc(m.name || t('Member'))}</span>
            ${PremiumButton('Unblock', { act: 'unblock-member', variant: 'secondary', attrs: `data-id="${esc(m.id)}"` })}
          </li>`).join('')}</ul>`;
  return `<div class="auth safety-sheet">
    <p class="eyebrow">${t('Your account')}</p>
    <h2 class="display-sm" id="modal-title">${t('Blocked members')}</h2>
    ${body}
    <p class="fine">${t('Blocked members can’t see your posts or comments, or message you. Unblocking doesn’t tell them.')}</p>
  </div>`;
}

/** The server's reasons an account can't be deleted yet (0042 account_deletion_blocker), translated. */
function blockerText(reason) {
  /** @type {Record<string, string>} */
  const known = {
    'Your account has sales records we must keep. Contact us and we’ll close your account for you.': t('Your account has sales records we must keep. Contact us and we’ll close your account for you.'),
    'You have a live auction or a bid on one. You can delete your account once it ends.': t('You have a live auction or a bid on one. You can delete your account once it ends.'),
    'Cancel your paid plan first (Membership), so you’re not charged again.': t('Cancel your paid plan first (Membership), so you’re not charged again.'),
    'Your payout account has to be closed with the payment provider. Contact us and we’ll close your account for you.': t('Your payout account has to be closed with the payment provider. Contact us and we’ll close your account for you.'),
  };
  return known[reason] || reason;
}

/**
 * Delete your account.
 * st: { stage: 'loading' | 'blocked' | 'ready' | 'busy', blocker?: string, error?: string, email?: string }
 */
export function deleteAccountHTML(st) {
  const head = `<p class="eyebrow">${t('Your account')}</p><h2 class="display-sm" id="modal-title">${t('Delete your account')}</h2>`;
  if (st.stage === 'loading') {
    return `<div class="auth safety-sheet">${head}<div class="skeleton-list" aria-hidden="true"><div class="skel skel-row"></div><div class="skel skel-row"></div></div></div>`;
  }
  if (st.stage === 'blocked') {
    return `<div class="auth safety-sheet">${head}
      <p class="delete-blocker" role="alert">${Icon('info', { size: 16 })} <span>${esc(blockerText(st.blocker || ''))}</span></p>
      <div class="detail-actions"><a class="btn btn-secondary" href="#contact" data-act="close-sheet-go" data-href="#contact"><span>${t('Contact us')}</span></a>
        ${PremiumButton('Close', { act: 'close-sheet', variant: 'ghost' })}</div>
    </div>`;
  }
  const busy = st.stage === 'busy';
  return `<form class="auth safety-sheet" id="delete-account-form" novalidate>${head}
    ${st.email ? `<p class="muted">${esc(st.email)}</p>` : ''}
    <p>${t('This permanently deletes your account and everything tied to it:')}</p>
    <ul class="safety-points">
      <li>${t('Your profile, artist page, artworks and uploaded photos')}</li>
      <li>${t('Your admirations, treasures, follows, battle votes, collections, posts and comments')}</li>
      <li>${t('Your messages, alerts and settings')}</li>
    </ul>
    <p class="muted">${t('This can’t be undone.')}</p>
    <label class="field"><span>${t('Type DELETE to confirm')}</span><input id="delete-confirm" autocomplete="off" autocapitalize="characters" spellcheck="false" ${busy ? 'disabled' : ''}></label>
    ${st.error ? `<p class="form-error" id="delete-error" role="alert">${esc(st.error)}</p>` : '<p class="form-error" id="delete-error" role="alert" hidden></p>'}
    <div class="detail-actions">
      ${PremiumButton(busy ? 'Deleting…' : 'Delete my account', { act: 'delete-account-confirm', attrs: busy ? 'disabled data-danger' : 'data-danger' })}
      ${PremiumButton('Cancel', { act: 'close-sheet', variant: 'ghost' })}
    </div>
  </form>`;
}
