// Contextual rankings (feature switch context_rankings; migration 0031). They sit alongside the
// Rankings and never replace them. Each view says what it measures, who contributed, over what
// period and with how many votes. They count people, never "credibility", and never show who.
// Sample works aren't ranked here; too little activity is said plainly, never filled in.
import { esc, Icon, ArtImage, EmptyState, lotNumber, t } from '../components.js';
import { tn, formatDate } from '../i18n.js';

/** @type {[string, () => string][]} */
const TABS = [
  ['new', () => t('New this week')],
  ['medium', () => t('By medium')],
  ['movement', () => t('By movement')],
];

function measureHTML({ measures, who, from, to }) {
  return `<dl class="ctx-measure">
    <div><dt>${t('What it measures')}</dt><dd>${measures}</dd></div>
    <div><dt>${t('Who contributed')}</dt><dd>${who}</dd></div>
    <div><dt>${t('Period')}</dt><dd>${esc(formatDate(from))} – ${esc(formatDate(to))}</dd></div>
  </dl>`;
}

function rowsHTML(rows) {
  return `<ol class="ctx-list">${rows.map((r, i) => `<li class="ctx-row">
    <span class="lot">${lotNumber(i + 1)}</span>
    <button class="ctx-thumb" data-act="artwork" data-id="${esc(r.work.id)}" aria-label="${esc(r.work.title)}">${ArtImage(r.work)}</button>
    <span class="ctx-label">
      <button class="ctx-title" data-act="artwork" data-id="${esc(r.work.id)}">${esc(r.work.title)}</button>
      <span class="muted">${esc(r.artistName || '')}</span>
      <small>${tn(r.people, '{n} person', '{n} people')} · ${tn(r.admirations, '{n} admiration', '{n} admirations')} · ${tn(r.treasures, '{n} treasure', '{n} treasures')}</small>
    </span>
  </li>`).join('')}</ol>`;
}

/**
 * @param {{ tab: string, choices?: {href: string, label: string, on: boolean}[], chosen?: string,
 *   data: any, rows: any[], loading: boolean, failed: boolean, originals?: boolean }} p
 */
export function contextPage({ tab, choices = [], chosen = '', data, rows, loading, failed, originals = false }) {
  const tabs = TABS.map(([id, label]) => `<a class="${tab === id ? 'is-on' : ''}" href="#context/${id}" role="tab" aria-selected="${tab === id}">${label()}</a>`).join('');
  let body;
  if (tab !== 'new' && !chosen) {
    body = `<p class="muted ctx-hint">${tab === 'medium' ? t('Choose a medium to see what the people who love it admire.') : t('Choose a movement to see what the people who love it admire.')}</p>`;
  } else if (loading) {
    body = `<p class="muted">${t('Loading…')}</p>`;
  } else if (failed || !data) {
    body = EmptyState({ icon: 'info', title: t('This view couldn’t be loaded'), body: t('Check your connection and try again.') });
  } else if (tab === 'new') {
    body = `${measureHTML({
      measures: t('How many people admired or treasured each member work published in the last 30 days, counted over the last 7 days. Each person counts once per work.'),
      who: tn(data.contributors, '{n} member', '{n} members'),
      from: data.from, to: data.to,
    })}
    ${rows.length ? rowsHTML(rows) : EmptyState({ icon: 'spark', title: t('Not enough activity yet'), body: t('No new member work was admired or treasured this week. This list fills in as members respond to new work.') })}`;
  } else {
    body = `${measureHTML({
      measures: t('Members who admired or treasured at least 3 works of {name} make up this audience. The list is the member works they admired or treasured most, counted in people. A work needs at least 2 of them.', { name: chosen }),
      who: data.enough ? tn(data.audience, '{n} member in this audience', '{n} members in this audience') : tn(data.audience, '{n} member so far', '{n} members so far'),
      from: data.from, to: data.to,
    })}
    ${!data.enough
      ? EmptyState({ icon: 'spark', title: t('Not enough activity yet'), body: t('This view needs at least 5 members who love {name} before it shows anything, so no one’s choices can be singled out.', { name: chosen }) })
      : rows.length ? rowsHTML(rows) : EmptyState({ icon: 'spark', title: t('Not enough activity yet'), body: t('No member work has been admired by at least 2 people in this audience yet.') })}`;
  }
  return `<div class="shell ctx">
    <header class="page-head">
      <p class="eyebrow">${t('Rankings')}</p>
      <h1 class="display-lg">${t('Rankings in context')}</h1>
      <p class="muted">${t('Smaller lists that show who is responding to what. They sit alongside the main Rankings and never change them.')}</p>
    </header>
    <div class="seg seg-gold" role="tablist">${tabs}</div>
    ${choices.length ? `<div class="chip-row pill-row ctx-choices">${choices.map((c) => `<a class="chip${c.on ? ' is-on' : ''}" href="${esc(c.href)}"${c.on ? ' aria-current="true"' : ''}>${esc(c.label)}</a>`).join('')}</div>` : ''}
    ${chosen && tab !== 'new' ? `<h2 class="display-sm ctx-title-line">${esc(t('Popular with people who like {name}', { name: chosen }))}</h2>` : tab === 'new' ? `<h2 class="display-sm ctx-title-line">${t('New and gaining attention this week')}</h2>` : ''}
    ${body}
    <p class="fine">${originals ? t('Counts are of people, not weighted scores. Abremi Originals, the studio’s own works, aren’t ranked here, and nobody can pay to appear.') : t('Counts are of people, not weighted scores. Sample works from the starter catalog aren’t ranked here, and nobody can pay to appear.')}</p>
    <a class="link-arrow" href="#charts">${t('Back to Rankings')} ${Icon('arrow', { size: 14 })}</a>
  </div>`;
}
