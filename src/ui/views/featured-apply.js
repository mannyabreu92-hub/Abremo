// Apply to be featured (switch featured_applications, migration 0059). Member artists ask to be a
// Founding artist; moderators approve or decline. Editorial only: it never changes rankings and
// can't be bought. Three pieces: the card on the artist's own page, the apply sheet, and the
// moderators' review list.

import { esc, PremiumButton } from '../components.js';
import { t, formatDate } from '../i18n.js';

export const STATEMENT_MIN = 40;
export const STATEMENT_MAX = 1000;

/** Only https links are shown or sent; at most 3. */
export const safeLinks = (links) => (links || []).map((l) => String(l || '').trim()).filter((l) => /^https:\/\/[^\s<>"]+$/.test(l) && l.length <= 300).slice(0, 3);

/** What's wrong with a form before it is sent ('length' | 'links' | 'honest'), or '' when it's fine. */
export function applyProblem({ statement, links, honest }) {
  const n = String(statement || '').trim().length;
  if (n < STATEMENT_MIN || n > STATEMENT_MAX) return 'length';
  const filled = (links || []).map((l) => String(l || '').trim()).filter(Boolean);
  if (filled.length > 3 || filled.length !== safeLinks(filled).length) return 'links';
  if (!honest) return 'honest';
  return '';
}
const problemText = (code) => ({
  length: t('Write between 40 and 1000 characters.'),
  links: t('Links must start with https://'),
  honest: t('Please confirm these are your own works.'),
}[code] || t(code));

/**
 * The card on the artist's own page. `data` is my_featured_application(): null while loading or
 * with the switch off (then nothing shows).
 */
export function featuredCardHTML(data) {
  if (!data || data.featured) return '';
  const app = data.application;
  const head = `<p class="eyebrow">${t('Founding artists')}</p>`;
  let body;
  if (app?.status === 'pending') {
    body = `<h3 class="feat-title">${t('Your application is being reviewed')}</h3>
      <p class="muted">${t('Sent {date}. We’ll let you know in your notifications.', { date: esc(formatDate(app.created_at)) })}</p>
      <button class="link-quiet" data-act="feat-withdraw">${t('Withdraw application')}</button>`;
  } else if (app?.status === 'declined' && data.retry_after && Date.parse(data.retry_after) > Date.now()) {
    body = `<h3 class="feat-title">${t('Not this time')}</h3>
      ${app.note ? `<p class="feat-note">“${esc(app.note)}”</p>` : ''}
      <p class="muted">${t('You can apply again on {date}.', { date: esc(formatDate(data.retry_after)) })}</p>`;
  } else if (!data.has_work) {
    body = `<h3 class="feat-title">${t('Want to be featured?')}</h3>
      <p class="muted">${t('Publish your first work, then you can apply to be a Founding artist.')}</p>`;
  } else {
    body = `<h3 class="feat-title">${t('Want to be featured?')}</h3>
      <p class="muted">${t('Founding artists get a badge and a place on the Artists page. Chosen by our team. It’s free, can’t be bought, and doesn’t change rankings.')}</p>
      ${PremiumButton('Apply to be featured', { act: 'feat-apply', variant: 'secondary', icon: 'spark' })}`;
  }
  return `<aside class="feat-card" id="feat-card">${head}${body}</aside>`;
}

/** The apply sheet. `form` keeps what was typed; `error` and `sending` show state. */
export function featuredApplySheetHTML({ statement = '', links = ['', '', ''], honest = false, error = '', sending = false } = {}) {
  const n = statement.trim().length;
  return `<div class="sheet-body feat-sheet">
    <p class="eyebrow">${t('Founding artists')}</p>
    <h2 class="display-sm">${t('Apply to be featured')}</h2>
    <p class="muted">${t('Tell us about you and your work. Our team reads every application. Being featured is free and never changes your place in the rankings.')}</p>
    <form id="feat-form" class="stack" novalidate>
      <label class="field"><span>${t('About you and your work')}</span>
        <textarea id="feat-statement" rows="6" maxlength="${STATEMENT_MAX}" required placeholder="${esc(t('What do you make, and what is it about? Where have you shown it?'))}">${esc(statement)}</textarea>
        <small class="muted feat-count" aria-live="polite">${t('{n} of {max} characters (at least {min})', { n, max: STATEMENT_MAX, min: STATEMENT_MIN })}</small>
      </label>
      <fieldset class="field"><legend>${t('Links (optional)')}</legend>
        <small class="muted">${t('Your website, portfolio or shows. Up to 3, starting with https://')}</small>
        ${[0, 1, 2].map((i) => `<input id="feat-link-${i + 1}" type="url" inputmode="url" autocomplete="url" placeholder="https://" value="${esc(links[i] || '')}" aria-label="${esc(t('Link {n}', { n: i + 1 }))}">`).join('')}
      </fieldset>
      <label class="check"><input id="feat-honest" type="checkbox"${honest ? ' checked' : ''}> <span>${t('These are my own works, and what I wrote is true.')}</span></label>
      ${error ? `<p class="form-error" role="alert">${esc(problemText(error))}</p>` : ''}
      <div class="sheet-actions">${PremiumButton(sending ? 'Sending…' : 'Send application', { act: 'feat-send', attrs: sending ? 'disabled' : '' })}</div>
    </form>
  </div>`;
}

/** The moderators' review list (English only, like the rest of Admin). */
export function featuredQueueHTML(list, { error = '' } = {}) {
  if (list == null) return '<p class="muted">Loading…</p>';
  const err = error ? `<p class="form-error" role="alert">${esc(error)}</p>` : '';
  if (!list.length) return `${err}<p class="muted">No applications waiting.</p>`;
  return `${err}<div class="feat-queue">${list.map((a) => `<article class="feat-app" data-id="${esc(a.id)}">
      <header><a class="feat-app-name" href="#artist/${esc(a.artist_id)}">${esc(a.name)}</a>
        <span class="muted">${esc(a.country || '')} · ${a.works} ${a.works === 1 ? 'work' : 'works'} · member since ${esc(formatDate(a.member_since))} · applied ${esc(formatDate(a.created_at))}${a.previous_declines ? ` · declined before: ${a.previous_declines}` : ''}</span></header>
      <p class="feat-app-statement">${esc(a.statement)}</p>
      ${safeLinks(a.links).length ? `<ul class="feat-app-links">${safeLinks(a.links).map((l) => `<li><a href="${esc(l)}" target="_blank" rel="noopener noreferrer nofollow">${esc(l)}</a></li>`).join('')}</ul>` : ''}
      <label class="field"><span>Note to the artist (optional, shown if declined)</span><input id="feat-note-${esc(a.id)}" maxlength="500"></label>
      <div class="feat-app-actions">
        ${PremiumButton('Approve', { act: 'feat-decide', icon: 'check', attrs: `data-id="${esc(a.id)}" data-v="1"` })}
        ${PremiumButton('Decline', { act: 'feat-decide', variant: 'ghost', icon: 'x', attrs: `data-id="${esc(a.id)}" data-v=""` })}
      </div>
    </article>`).join('')}</div>`;
}

