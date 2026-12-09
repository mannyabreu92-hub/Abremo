// Foundations (#foundations, #master/SLUG): the masters of Dominican art, with the critiques from
// "Top 100 Artists: ART GABANGI 2026" and sourced facts (src/core/foundations.js). These are editorial
// pages: the masters are not members, are never ranked or priced, and appear nowhere in the Shop.
// The interface is translated in full (tests/i18n-keys.js); the book's text stays in its original English.

import { esc, Icon, EmptyState, t } from '../components.js';
import { getLang } from '../i18n.js';
import { MASTERS, COMING, INTRO, BOOK, masterBySlug, credit } from '../../core/foundations.js';

const dates = (m) => `${m.born}–${m.died}`;

/** The credit, the relationship note and, in other languages, why the text is in English. */
function creditHTML() {
  return `<footer class="foundations-credit">
    <p>${esc(credit())} ${t('Used with the author’s permission.')}</p>
    <p class="fine">${t('The book’s author is a relative of Abremi’s founder.')}</p>
    ${getLang() === 'en' ? '' : `<p class="fine">${t('The book’s text is shown in its original English.')}</p>`}
  </footer>`;
}

const notMember = () => `<p class="fine foundations-note">${Icon('info', { size: 14 })} ${t('Historical masters are not Abremi members. They are never ranked, and nothing here is for sale.')}</p>`;

export function foundationsPage() {
  const cards = MASTERS.map((m) => `<a class="movement-card master-card" href="#master/${m.slug}">
      <span class="eyebrow">${esc(dates(m))}</span>
      <b>${esc(m.name)}</b>
      <small>${esc(m.heading)}</small></a>`).join('');
  return `<div class="shell foundations-page">
    <header class="page-head"><p class="eyebrow">${t('Foundations')}</p>
      <h1 class="display-md">${t('Masters of Dominican art')}</h1>
      <p class="muted">${t('The artists who made Dominican art possible, with critiques from the book {title}.', { title: BOOK.title })}</p>
      ${notMember()}
    </header>
    <blockquote class="foundations-intro">${INTRO.map((p) => `<p>${esc(p)}</p>`).join('')}</blockquote>
    <section class="movements-section"><h2 class="display-sm">${t('The masters')}</h2>
      <div class="movement-list">${cards}</div>
      ${COMING.length ? `<p class="muted foundations-coming">${t('Coming soon: {names}.', { names: esc(COMING.join(', ')) })}</p>` : ''}
    </section>
    ${creditHTML()}
  </div>`;
}

export function masterPage(slug) {
  const back = `<a class="link-arrow back-link" href="#foundations">${Icon('back', { size: 14 })} ${t('All masters')}</a>`;
  const m = masterBySlug(slug);
  if (!m) return `<div class="shell">${back}${EmptyState({ icon: 'compass', title: 'Master not found', body: 'This page may have moved.' })}</div>`;
  const i = MASTERS.indexOf(m);
  const prev = MASTERS[i - 1];
  const next = MASTERS[i + 1];
  const para = (p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`;
  return `<article class="shell master-page" data-master="${esc(m.slug)}">${back}
    <header class="page-head">
      <p class="eyebrow">${t('Foundations')} · ${t('Dominican master')}</p>
      <h1 class="display-md">${esc(m.name)}</h1>
      <p class="master-dates">${esc(dates(m))}${m.place ? ` · ${t('Born in {place}', { place: esc(m.place) })}` : ''}</p>
      ${m.dates_note ? `<p class="fine">${t('About the dates:')} ${esc(m.dates_note)}</p>` : ''}
    </header>
    <section class="master-critique">
      <h2 class="display-sm">${esc(m.heading)}</h2>
      ${m.critique.map(para).join('')}
      <p class="master-closing">${m.closing.map(esc).join('<br>')}</p>
      ${m.work ? `<p class="fine">${t('Work discussed in the book:')} <i>${esc(m.work)}</i></p>` : ''}
      ${creditHTML()}
    </section>
    <section class="master-facts"><h2 class="display-sm">${t('Facts and sources')}</h2>
      <ul class="fact-list">${m.facts.map((f) => `<li>${esc(f.text)} <a class="link" href="${esc(f.source.url)}" target="_blank" rel="noopener">${esc(f.source.label)}</a></li>`).join('')}</ul>
      <p class="fine">${t('Facts are checked against the linked sources. Where sources disagree, we say so.')}</p>
    </section>
    ${notMember()}
    <nav class="master-nav">${prev ? `<a class="link-arrow" href="#master/${prev.slug}">${Icon('back', { size: 14 })} ${esc(prev.name)}</a>` : '<span></span>'}
      ${next ? `<a class="link-arrow" href="#master/${next.slug}">${esc(next.name)} ${Icon('arrow', { size: 14 })}</a>` : ''}</nav>
  </article>`;
}
