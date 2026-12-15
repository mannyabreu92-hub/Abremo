// Reporting artworks and artist pages (feature switch work_reports; migration 0034). Reports never hide
// anything by themselves: a moderator decides in Admin. Reporters are never shown to anyone.
import { esc, PremiumButton, t } from '../components.js';

/** @type {[string, () => string][]} */
export const REPORT_REASONS = [
  ['copyright', () => t('This is my work, posted without my permission')],
  ['not_theirs', () => t('It isn’t this artist’s work')],
  ['offensive', () => t('Offensive or harmful')],
  ['spam', () => t('Spam or advertising')],
  ['misleading', () => t('Misleading information')],
  ['other', () => t('Something else')],
];

/** A quiet link under a work or an artist page. */
export function reportLinkHTML(kind, id) {
  return `<p class="report-link"><button class="link-quiet" data-act="work-report-open" data-kind="${esc(kind)}" data-id="${esc(id)}">${kind === 'artist' ? t('Report this page') : t('Report this work')}</button></p>`;
}

/** The report form. */
export function workReportSheet({ kind, name }) {
  return `<form class="auth" id="work-report-form" novalidate>
    <p class="eyebrow">${t('Report')}</p>
    <h2 class="display-sm" id="modal-title">${esc(name)}</h2>
    <fieldset class="report-reasons"><legend>${kind === 'artist' ? t('What’s wrong with this page?') : t('What’s wrong with this work?')}</legend>
      ${REPORT_REASONS.map(([v, label]) => `<label class="report-reason"><input type="radio" name="work-report-reason" value="${v}"> <span>${label()}</span></label>`).join('')}
    </fieldset>
    <label class="field"><span>${t('Details (optional)')}</span><textarea id="work-report-details" rows="3" maxlength="500" placeholder="${t('Anything that helps a moderator check, such as a link to the original.')}"></textarea></label>
    <p class="form-error" id="work-report-error" role="alert" hidden></p>
    <div class="detail-actions">${PremiumButton('Send report', { act: 'work-report-send' })}</div>
    <p class="fine">${t('A moderator reviews every report. Reports alone never hide anything, and the artist never sees who reported.')}</p>
  </form>`;
}

const REASON_LABEL = Object.fromEntries(REPORT_REASONS);

/** Moderators: reported works and artist pages. ctx: { image(path) } */
export function workReportsHTML(list, { image = (p) => p } = {}) {
  if (!list?.length) return '<p class="muted">No reported works or artist pages.</p>';
  return `<ol class="admin-list">${list.map((r) => {
    const c = r.content || {};
    const attrs = (v) => `data-kind="${esc(r.kind)}" data-id="${esc(r.target_id)}" data-v="${v}"`;
    return `<li class="panel work-report">
    <p class="eyebrow">${r.kind === 'artwork' ? 'Artwork' : 'Artist page'} · ${r.reports} report${r.reports === 1 ? '' : 's'}${c.hidden ? ' · hidden now' : ''}</p>
    <div class="work-report-head">${r.kind === 'artwork' && c.thumb_path ? `<img src="${esc(image(c.thumb_path))}" alt="" loading="lazy">` : ''}
      <p>${r.kind === 'artwork' ? `<b>${esc(c.title || 'Deleted')}</b> · ` : ''}<a href="#${r.kind === 'artwork' ? `art/${encodeURIComponent(r.target_id)}` : `artist/${encodeURIComponent(c.artist_id || r.target_id)}`}">${esc(c.artist_name || 'Open')}</a></p></div>
    <ul class="muted">${(r.reasons || []).map((x) => `<li>${esc(REASON_LABEL[x.reason]?.() || x.reason)}${x.details ? `: “${esc(x.details)}”` : ''}</li>`).join('')}</ul>
    <div class="detail-actions">${r.kind === 'artwork'
      ? `${c.hidden ? PremiumButton('Show it again', { act: 'work-report-resolve', attrs: attrs('restore') }) : PremiumButton('Hide this work', { act: 'work-report-resolve', attrs: `${attrs('hide')} data-danger` })}
         ${PremiumButton('Dismiss reports', { act: 'work-report-resolve', variant: 'secondary', attrs: attrs('dismiss') })}`
      : `${PremiumButton('Mark handled', { act: 'work-report-resolve', attrs: attrs('handled') })}
         ${PremiumButton('Dismiss reports', { act: 'work-report-resolve', variant: 'secondary', attrs: attrs('dismiss') })}`}
    </div>
    ${r.kind === 'artwork' ? '<p class="fine">Hiding tells the artist (never who reported) and keeps the work visible to them only.</p>' : '<p class="fine">Artist pages aren’t hidden from here. Contact the artist, or hide individual works, then mark it handled.</p>'}
  </li>`;
  }).join('')}</ol>`;
}
