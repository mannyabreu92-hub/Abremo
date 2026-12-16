// Swipe discovery (feature switch swipe_discovery). The artwork fills the screen: one work at a
// time, the title in capitals over the picture, the artist and a Follow button, and three moves:
// right to admire, left to pass, up to treasure. The first card each visit is the Art of the Day.
import { esc, Icon, ArtImage, Avatar, EmptyState, countryName, t } from '../components.js';

/** Why this work is on screen, in the reader's language (the feed says it in English). */
export function swipeReason(reason, style) {
  if (/^Because you admire /.test(reason || '')) return t('Because you admire {style}', { style: t(style) });
  if (reason === 'Something new for you') return t('Something new for you');
  return t('Trending worldwide');
}

function stamps() {
  return `<span class="swipe-stamp is-like" aria-hidden="true">${Icon('admire', { size: 18 })} ${t('Admire')}</span>
    <span class="swipe-stamp is-pass" aria-hidden="true">${Icon('x', { size: 18 })} ${t('Pass')}</span>
    <span class="swipe-stamp is-super" aria-hidden="true">${Icon('treasure', { size: 18 })} ${t('Treasure')}</span>`;
}

/**
 * One card. `top` is the card you act on; the one under it only shows its picture.
 * @param {any} w the artwork
 * @param {{ top?: boolean, cover?: boolean, artist?: any, following?: boolean, eyebrow?: string, story?: string, medium?: string }} [o]
 */
export function swipeCardHTML(w, { top = false, cover = false, artist = null, following = false, eyebrow = '', story = '', medium = '' } = {}) {
  if (!top) return `<div class="swipe-card is-under" aria-hidden="true"><div class="swipe-art">${ArtImage(w, { full: true })}</div></div>`;
  const followable = artist && !artist.sample && !artist.isMe;
  return `<article class="swipe-card is-top${cover ? ' is-cover' : ''}" data-id="${esc(w.id)}" aria-label="${esc(t('{title} by {artist}', { title: w.title, artist: artist?.name || '' }))}">
    <button class="swipe-art" data-act="artwork" data-id="${esc(w.id)}" aria-label="${esc(t('View {title}', { title: w.title }))}">${ArtImage(w, { eager: true, full: true })}</button>
    ${stamps()}
    <div class="swipe-info">
      ${cover ? `<p class="swipe-badge">${esc(eyebrow)}</p>` : `<p class="eyebrow swipe-eyebrow">${esc(eyebrow)}</p>`}
      <h2 class="swipe-title">${esc(w.title)}</h2>
      ${story ? `<p class="swipe-story">${esc(story)}</p>` : medium ? `<p class="swipe-medium">${esc(medium)}</p>` : ''}
      <div class="swipe-by">
        ${artist ? `<button class="swipe-artist" data-act="artist" data-id="${esc(artist.id)}">${Avatar(artist, 'sm')}<span><b>${esc(artist.name)}</b>${artist.country ? `<small>${esc(countryName(artist.country))}</small>` : ''}</span></button>` : ''}
        ${followable ? `<button class="swipe-follow${following ? ' is-on' : ''}" data-act="follow" data-id="${esc(artist.id)}" aria-pressed="${following}">${following ? t('Following') : t('Follow')}</button>` : ''}
      </div>
      ${cover ? `<button class="btn btn-primary swipe-begin" data-act="swipe-begin"><span>${t('Start swiping')}</span>${Icon('arrow', { size: 16 })}</button>` : ''}
    </div>
  </article>`;
}

/**
 * The whole screen.
 * @param {{ top?: string, under?: string, reaction?: string|null, canUndo?: boolean, done?: boolean, count?: number }} o
 */
export function swipePage({ top = '', under = '', reaction = null, canUndo = false, done = false, count = 0 }) {
  if (done) {
    return `<div class="swipe swipe-done shell">${EmptyState({ icon: 'compass', title: 'You’ve seen every work for now',
      body: 'New works arrive every week. Until then, explore the whole collection or see the rankings.',
      action: `<a class="btn btn-primary" href="#explore"><span>${t('Explore all works')}</span></a> <a class="btn btn-secondary" href="#charts"><span>${t('Rankings')}</span></a>` })}</div>`;
  }
  const liked = reaction === 'like' || reaction === 'super';
  return `<div class="swipe" data-swipe>
    <h1 class="sr-only">${t('Swipe through art')}</h1>
    <div class="swipe-stage">${under}${top}</div>
    <div class="swipe-controls" role="group" aria-label="${esc(t('Your verdict'))}">
      <button class="swipe-btn is-small" data-act="swipe-undo" aria-label="${esc(t('Undo'))}"${canUndo ? '' : ' disabled'}>${Icon('back', { size: 18 })}</button>
      <button class="swipe-btn is-pass" data-act="swipe" data-v="pass" aria-label="${esc(t('Pass'))}">${Icon('x', { size: 24 })}</button>
      <button class="swipe-btn is-super${reaction === 'super' ? ' is-on' : ''}" data-act="swipe" data-v="super" aria-label="${esc(t('Treasure'))}">${Icon('treasure', { size: 22 })}</button>
      <button class="swipe-btn is-like${liked ? ' is-on' : ''}" data-act="swipe" data-v="like" aria-label="${esc(t('Admire'))}">${Icon('admire', { size: 24 })}</button>
      <span class="swipe-count" aria-live="polite">${count ? esc(t('{n} seen', { n: count })) : ''}</span>
    </div>
    <p class="swipe-hint">${t('Swipe right to admire, left to pass, up to treasure.')}</p>
  </div>`;
}
