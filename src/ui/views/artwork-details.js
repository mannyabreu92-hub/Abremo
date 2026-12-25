// Artwork page upgrade (switch artwork_details): a path at the top (All artworks › Category ›
// Artist), Previous / Next through the artist's works, and "More by this artist" at the bottom.
import { esc, Icon, t } from '../components.js';

/**
 * The bar above the artwork.
 * @param {{ categoryId: string, categoryLabel: string, artist: any, prev: any, next: any, index: number, total: number }} o
 */
export function artworkTopHTML({ categoryId, categoryLabel, artist, prev, next, index, total }) {
  return `<div class="art-top">
    <nav class="art-crumbs" aria-label="${t('You are here')}">
      <button class="link-quiet" data-act="crumb-all">${t('All artworks')}</button>
      <span aria-hidden="true">›</span>
      <button class="link-quiet" data-act="crumb-cat" data-cat="${esc(categoryId)}">${esc(t(categoryLabel))}</button>
      ${artist ? `<span aria-hidden="true">›</span><button class="link-quiet" data-act="artist" data-id="${esc(artist.id)}">${esc(artist.name)}</button>` : ''}
    </nav>
    ${total > 1 ? `<div class="art-step-nav">
      <button class="btn btn-icon" data-act="art-step" data-id="${esc(prev?.id || '')}" ${prev ? '' : 'disabled'} aria-label="${t('Previous work by this artist')}">${Icon('back', { size: 18 })}</button>
      <span class="art-step-count">${t('{n} of {total}', { n: index + 1, total })}</span>
      <button class="btn btn-icon" data-act="art-step" data-id="${esc(next?.id || '')}" ${next ? '' : 'disabled'} aria-label="${t('Next work by this artist')}">${Icon('arrow', { size: 18 })}</button>
    </div>` : ''}
  </div>`;
}

/** "More by <artist>" under the artwork. cards: already-rendered artwork cards. */
export function moreByHTML(artist, cards) {
  if (!cards.length) return '';
  return `<section class="more-by">
    <header class="discover-row-head"><h2 class="display-sm">${esc(t('More by {name}', { name: artist?.name || '' }))}</h2>
      ${artist ? `<button class="link-arrow" data-act="artist" data-id="${esc(artist.id)}">${t('See all their works')}</button>` : ''}</header>
    <div class="art-rail" role="list">${cards.map((c) => `<div class="art-rail-item" role="listitem">${c}</div>`).join('')}</div>
  </section>`;
}
