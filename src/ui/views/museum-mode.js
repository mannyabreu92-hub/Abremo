// Museum mode (switch museum_mode): the Gallery Hall, a walk through member works one at a time
// on a dark wall, and the Viewing Room, one work full screen with its story. Separate from the
// Museo Abreu page, which this does not touch.
import { esc, Icon, ArtImage, EmptyState, t } from '../components.js';

const label = (w, artist) => `<figcaption class="wall-label hall-label">
    <i class="art-title">${esc(w.title)}</i>
    <span class="art-artist">${esc(artist?.name || '')}</span>
    <span class="art-meta">${esc([w.medium, w.year, w.dimensions].filter(Boolean).join(', '))}</span>
  </figcaption>`;

/**
 * The Gallery Hall.
 * @param {{ work: any, artist: any, index: number, total: number }} o
 */
export function hallHTML({ work, artist, index, total }) {
  if (!work) {
    return `<div class="shell">${EmptyState({ title: 'The Gallery Hall is empty for now', body: 'Works by our members will hang here.',
      action: `<a class="btn btn-secondary" href="#discover"><span>${t('Discover')}</span></a>` })}</div>`;
  }
  return `<section class="museum-room hall" aria-label="${t('Gallery Hall')}">
    <header class="museum-room-head">
      <p class="eyebrow">${t('Gallery Hall')}</p>
      <p class="museum-count" aria-live="polite">${t('{n} of {total}', { n: index + 1, total })}</p>
      <a class="btn btn-icon museum-exit" href="#discover" aria-label="${t('Leave the Gallery Hall')}">${Icon('x', { size: 18 })}</a>
    </header>
    <figure class="hall-wall" data-id="${esc(work.id)}">
      <div class="hall-frame">${ArtImage(work, { eager: true, full: true })}</div>
      ${label(work, artist)}
    </figure>
    <nav class="hall-nav">
      <button class="btn btn-icon" data-act="hall-step" data-dir="-1" aria-label="${t('Previous work')}" ${total > 1 ? '' : 'disabled'}>${Icon('back', { size: 20 })}</button>
      <a class="btn btn-secondary" href="#viewing/${encodeURIComponent(work.id)}"><span>${t('Enter the Viewing Room')}</span></a>
      <button class="btn btn-icon" data-act="hall-step" data-dir="1" aria-label="${t('Next work')}" ${total > 1 ? '' : 'disabled'}>${Icon('arrow', { size: 20 })}</button>
    </nav>
    <p class="fine museum-hint">${t('Use the arrow keys or swipe to walk the hall.')}</p>
  </section>`;
}

/**
 * The Viewing Room. The story is the artist's own description; nothing is written for them.
 * @param {{ work: any, artist: any, story: string }} o
 */
export function viewingHTML({ work, artist, story }) {
  return `<section class="museum-room viewing" aria-label="${t('Viewing Room')}">
    <header class="museum-room-head">
      <p class="eyebrow">${t('Viewing Room')}</p>
      <a class="btn btn-icon museum-exit" href="#hall/${encodeURIComponent(work.id)}" aria-label="${t('Back to the Gallery Hall')}">${Icon('x', { size: 18 })}</a>
    </header>
    <figure class="viewing-wall">
      <div class="viewing-frame">${ArtImage(work, { eager: true, full: true })}</div>
      ${label(work, artist)}
    </figure>
    ${story ? `<div class="viewing-story"><h2 class="eyebrow">${t('About this work')}</h2><p>${esc(story)}</p></div>` : ''}
    <nav class="hall-nav">
      <a class="link-arrow" href="#hall/${encodeURIComponent(work.id)}">${t('Back to the Gallery Hall')}</a>
      <a class="link-arrow" href="#art/${encodeURIComponent(work.id)}">${t('See the full artwork page')}</a>
    </nav>
  </section>`;
}
