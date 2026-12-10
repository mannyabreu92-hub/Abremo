// Featured artists (#featured, #featured/SLUG): the contemporary artists in "Top 100 Artists: ART GABANGI 2026",
// with Oscar Abreu's critique of each (src/core/featured.js). Editorial pages: the artists are not Abremi members
// unless they join, are never ranked or priced, and nothing here is for sale. In Spanish and French the text is the
// museum's translation, with the book's original one tap away.

import { esc, Icon, EmptyState, t } from '../components.js';
import { getLang } from '../i18n.js';
import { textFor, headFor } from '../../core/featured.js';
import { BOOK, credit } from '../../core/foundations.js';

const langName = (code) => ({ es: t('Spanish'), fr: t('French') })[code] || t('English');

function creditHTML() {
  return `<footer class="foundations-credit">
    <p>${esc(credit())} ${t('Used with the author’s permission.')}</p>
    <p class="fine">${t('The book’s author is a relative of Abremi’s founder.')}</p>
  </footer>`;
}

const notMember = () => `<p class="fine foundations-note">${Icon('info', { size: 14 })} ${t('These artists appear in the book. They are not Abremi members unless they join, they are never ranked, and nothing here is for sale.')}</p>`;

const loadingHTML = () => `<div class="shell"><div class="skel skel-hero"></div></div>`;

/** The list. index: the entries, or null while loading, or false when it could not load. */
export function featuredPage(index) {
  if (index === null) return loadingHTML();
  const lang = getLang();
  const head = `<header class="page-head"><p class="eyebrow">${esc(BOOK.title)}</p>
      <h1 class="display-md">${t('Contemporary artists from the book')}</h1>
      <p class="muted">${t('{n} artists, each with a critique by {author}.', { n: index ? index.length : '', author: esc(BOOK.author) })}</p>
      ${notMember()}
      <p><a class="link-arrow" href="#foundations">${t('Masters of Dominican art')} ${Icon('arrow', { size: 14 })}</a></p>
    </header>`;
  if (!index) return `<div class="shell featured-page">${head}${EmptyState({ icon: 'compass', title: 'Couldn’t load the artists', body: 'Check your connection and try again.' })}</div>`;
  const cards = index.map((e) => `<a class="movement-card master-card featured-card" href="#featured/${esc(e.slug)}">
      <b>${esc(e.name)}</b><small>${esc(headFor(e, lang))}</small></a>`).join('');
  return `<div class="shell featured-page">${head}
    <section class="movements-section"><div class="movement-list">${cards}</div></section>
    ${creditHTML()}
  </div>`;
}

/** One artist. a: the artist's data, null while loading, or false when not found. nav: { prev, next } index entries. */
export function featuredArtistPage(a, nav = {}) {
  const back = `<a class="link-arrow back-link" href="#featured">${Icon('back', { size: 14 })} ${t('All featured artists')}</a>`;
  if (a === null) return loadingHTML();
  if (!a) return `<div class="shell">${back}${EmptyState({ icon: 'compass', title: 'Artist not found', body: 'This page may have moved.' })}</div>`;
  const x = textFor(a, getLang());
  const para = (p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`;
  const body = (y) => `<h2 class="display-sm">${esc(y.head)}</h2>${y.paras.map(para).join('')}`;
  const orig = a.text[a.original];
  return `<article class="shell master-page featured-artist" data-featured="${esc(a.slug)}">${back}
    <header class="page-head">
      <p class="eyebrow">${esc(BOOK.title)}</p>
      <h1 class="display-md">${esc(a.name)}</h1>
      <p class="master-dates">${t('Critique by {author}', { author: esc(BOOK.author) })}</p>
    </header>
    <section class="master-critique" lang="${esc(x.lang)}">
      ${body(x)}
      ${x.translated ? `<p class="fine master-tr-note">${t('Translation by Museo Abreu. The book prints this text in {language}.', { language: langName(a.original) })}</p>
      <details class="master-original" lang="${esc(a.original)}"><summary>${t('Read the original')}</summary>${body(orig)}</details>` : ''}
      ${creditHTML()}
    </section>
    ${notMember()}
    <nav class="master-nav">${nav.prev ? `<a class="link-arrow" href="#featured/${esc(nav.prev.slug)}">${Icon('back', { size: 14 })} ${esc(nav.prev.name)}</a>` : '<span></span>'}
      ${nav.next ? `<a class="link-arrow" href="#featured/${esc(nav.next.slug)}">${esc(nav.next.name)} ${Icon('arrow', { size: 14 })}</a>` : ''}</nav>
  </article>`;
}
