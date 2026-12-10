// Foundations (#foundations, #master/SLUG): the masters of Dominican art, with the critiques from
// "Top 100 Artists: ART GABANGI 2026" and sourced facts (src/core/foundations.js). These are editorial
// pages: the masters are not members, are never ranked or priced, and appear nowhere in the Shop.
// The interface is translated in full (tests/i18n-keys.js). The book's text is in English; in Spanish and French it
// shows the museum's own translation (src/core/foundations-tr.js), with the original one tap away.

import { esc, Icon, EmptyState, t } from '../components.js';
import { getLang } from '../i18n.js';
import { MASTERS, COMING, INTRO, BOOK, MUSEUM, masterBySlug, heldWorks, credit } from '../../core/foundations.js';
import { masterText, datesNote } from '../../core/foundations-tr.js';

const dates = (m) => `${m.born}–${m.died}`;

/** The credit, the relationship note and, in other languages without the museum's translation, why the text is in English. */
function creditHTML(translated = false) {
  return `<footer class="foundations-credit">
    <p>${esc(credit())} ${t('Used with the author’s permission.')}</p>
    <p class="fine">${t('The book’s author is a relative of Abremi’s founder.')}</p>
    ${getLang() === 'en' || translated ? '' : `<p class="fine">${t('The book’s text is shown in its original English.')}</p>`}
  </footer>`;
}

const notMember = () => `<p class="fine foundations-note">${Icon('info', { size: 14 })} ${t('Historical masters are not Abremi members. They are never ranked, and nothing here is for sale.')}</p>`;

export function foundationsPage() {
  const cards = MASTERS.map((m) => `<a class="movement-card master-card" href="#master/${m.slug}">
      <span class="eyebrow">${esc(dates(m))}</span>
      <b>${esc(m.name)}</b>
      <small>${esc(masterText(m.slug, getLang())?.heading || m.heading)}</small></a>`).join('');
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
    <section class="movements-section"><h2 class="display-sm">${t('Contemporary artists from the book')}</h2>
      <div class="movement-list"><a class="movement-card featured-link" href="#featured">
        <span class="eyebrow">${esc(BOOK.title)}</span><b>${t('Featured artists')}</b>
        <small>${t('Today’s artists, each with a critique by {author}.', { author: esc(BOOK.author) })}</small></a></div>
    </section>
    <section class="movements-section"><h2 class="display-sm">${t('The museum')}</h2>
      <div class="movement-list"><a class="movement-card museum-card" href="#museum">
        <span class="eyebrow">${esc(MUSEUM.place)}</span><b>${esc(MUSEUM.name)}</b>
        <small>${t('Founded by {name}, the book’s author.', { name: esc(MUSEUM.founder) })}</small></a></div>
    </section>
    ${creditHTML()}
  </div>`;
}

/** The works by a master that the museum has confirmed it holds; nothing when there are none. */
export function heldHTML(works) {
  if (!works?.length) return '';
  return `<section class="master-held"><h2 class="display-sm">${t('In the collection of {museum}', { museum: esc(MUSEUM.name) })}</h2>
      <ul class="fact-list">${works.map((w) => `<li><i>${esc(w.title)}</i>${[w.year, w.medium, w.size].filter(Boolean).map((x) => `, ${esc(x)}`).join('')}</li>`).join('')}</ul>
      <p class="fine"><a class="link" href="#museum">${t('About {museum}', { museum: esc(MUSEUM.name) })}</a></p></section>`;
}

export function masterPage(slug) {
  const back = `<a class="link-arrow back-link" href="#foundations">${Icon('back', { size: 14 })} ${t('All masters')}</a>`;
  const m = masterBySlug(slug);
  if (!m) return `<div class="shell">${back}${EmptyState({ icon: 'compass', title: 'Master not found', body: 'This page may have moved.' })}</div>`;
  const i = MASTERS.indexOf(m);
  const prev = MASTERS[i - 1];
  const next = MASTERS[i + 1];
  const para = (p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`;
  const tr = masterText(m.slug, getLang());
  const textHTML = (x) => `<h2 class="display-sm">${esc(x.heading)}</h2>${x.critique.map(para).join('')}<p class="master-closing">${x.closing.map(esc).join('<br>')}</p>`;
  return `<article class="shell master-page" data-master="${esc(m.slug)}">${back}
    <header class="page-head">
      <p class="eyebrow">${t('Foundations')} · ${t('Dominican master')}</p>
      <h1 class="display-md">${esc(m.name)}</h1>
      <p class="master-dates">${esc(dates(m))}${m.place ? ` · ${t('Born in {place}', { place: esc(m.place) })}` : ''}</p>
      ${m.dates_note ? `<p class="fine">${t('About the dates:')} ${esc(datesNote(m, getLang()))}</p>` : ''}
    </header>
    <section class="master-critique"${tr ? ` lang="${getLang()}"` : ''}>
      ${textHTML(tr || m)}
      ${tr ? `<p class="fine master-tr-note">${t('Translation by Museo Abreu. The book is written in English.')}</p>
      <details class="master-original" lang="en"><summary>${t('Read the original English')}</summary>${textHTML(m)}</details>` : ''}
      ${m.work ? `<p class="fine">${t('Work discussed in the book:')} <i>${esc(m.work)}</i></p>` : ''}
      ${creditHTML(Boolean(tr))}
    </section>
    ${heldHTML(heldWorks(m.slug))}
    <section class="master-facts"><h2 class="display-sm">${t('Facts and sources')}</h2>
      <ul class="fact-list">${m.facts.map((f) => `<li>${esc(f.text)} <a class="link" href="${esc(f.source.url)}" target="_blank" rel="noopener">${esc(f.source.label)}</a></li>`).join('')}</ul>
      <p class="fine">${t('Facts are checked against the linked sources. Where sources disagree, we say so.')}</p>
    </section>
    ${notMember()}
    <nav class="master-nav">${prev ? `<a class="link-arrow" href="#master/${prev.slug}">${Icon('back', { size: 14 })} ${esc(prev.name)}</a>` : '<span></span>'}
      ${next ? `<a class="link-arrow" href="#master/${next.slug}">${esc(next.name)} ${Icon('arrow', { size: 14 })}</a>` : ''}</nav>
  </article>`;
}

/** Museo Abreu: the museum founded by the book's author. Facts are sourced; no opening hours or prices are guessed. */
export function museumPage() {
  const back = `<a class="link-arrow back-link" href="#foundations">${Icon('back', { size: 14 })} ${t('Masters of Dominican art')}</a>`;
  const held = MASTERS.filter((m) => heldWorks(m.slug).length);
  return `<article class="shell master-page museum-page">${back}
    <header class="page-head">
      <p class="eyebrow">${t('Museum')}</p>
      <h1 class="display-md">${esc(MUSEUM.name)}</h1>
      <p class="master-dates">${esc(MUSEUM.place)}</p>
      <p><a class="btn btn-secondary" href="${esc(MUSEUM.website)}" target="_blank" rel="noopener">${t('Visit the museum’s website')} ${Icon('arrow', { size: 14 })}</a></p>
    </header>
    <section class="master-facts"><h2 class="display-sm">${t('About the museum')}</h2>
      <ul class="fact-list">${MUSEUM.facts.map((f) => `<li>${esc(f.text)} <a class="link" href="${esc(f.source.url)}" target="_blank" rel="noopener">${esc(f.source.label)}</a></li>`).join('')}</ul>
    </section>
    <section class="master-facts"><h2 class="display-sm">${t('About the founder')}</h2>
      <ul class="fact-list">${MUSEUM.founderFacts.map((f) => `<li>${esc(f.text)} <a class="link" href="${esc(f.source.url)}" target="_blank" rel="noopener">${esc(f.source.label)}</a></li>`).join('')}</ul>
    </section>
    <section class="master-facts museum-links"><h2 class="display-sm">${t('On the museum’s website')}</h2>
      <ul class="fact-list">${MUSEUM.links.map((l) => `<li><a class="link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a></li>`).join('')}</ul>
    </section>
    <section class="master-facts"><h2 class="display-sm">${t('Masters in the collection')}</h2>
      ${held.length ? `<div class="movement-list">${held.map((m) => `<a class="movement-card master-card" href="#master/${m.slug}"><span class="eyebrow">${esc(dates(m))}</span><b>${esc(m.name)}</b>
        <small>${esc(heldWorks(m.slug).map((w) => w.title).join(', '))}</small></a>`).join('')}</div>`
        : `<p class="muted">${t('The museum’s list of works by these masters is being prepared. Only works the museum confirms are shown.')}</p>`}
    </section>
    <footer class="foundations-credit"><p class="fine">${t('Museo Abreu was founded by Oscar Abreu, the author of the book and a relative of Abremi’s founder.')}</p></footer>
  </article>`;
}
