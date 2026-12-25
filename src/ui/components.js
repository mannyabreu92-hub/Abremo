// Reusable view components. Each returns an HTML string; behaviour is wired through the
// delegated `data-act` actions in app.js, so components stay pure and composable.

import { artSVG } from './art.js';
import { categoryById, countryByCode, PALETTES } from '../core/seed.js';
import { t, locale, regionName } from './i18n.js';
import { flagOf } from '../core/countries.js';
import { markSVG } from './brand-mark.js';

export { t };
/** A medium's or movement's name in the current language. */
export const catLabel = (id) => t(categoryById[id]?.label || '');

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(Math.round(n)));
export const money = (n) => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(n));
export const flag = (code) => countryByCode[code]?.flag || flagOf(code);
export const countryName = (code) => regionName(code, countryByCode[code]?.name || '');
export const initials = (name) => String(name || '?').split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();

// ——— Icons (1.5px stroke, 24 grid) ———
const P = {
  brush: '<path fill="currentColor" stroke="none" d="M3.6 17.6c5.2-1.4 10.1-5.3 16.2-10.9.5-.4 1.1.2.7.7-5 6.4-10.5 10.6-16.4 11.4-.8.1-1.1-1-.5-1.2z"/><path d="M6.8 20.2c2.6-.7 5.2-2 7.7-3.9" stroke-width="1.1" opacity=".55"/>',
  treasure: '<rect x="3.5" y="7.5" width="13" height="13" rx="1"/><rect x="6.5" y="10.5" width="7" height="7" rx=".5"/><path fill="currentColor" stroke="none" d="M19.2 1.6l.95 2.25 2.25.95-2.25.95-.95 2.25-.95-2.25-2.25-.95 2.25-.95z"/>',
  admire: '<path d="M12 19.2c-4.1-2.6-7.6-5.6-7.6-9.1 0-2.3 1.8-4 3.9-4 1.6 0 3 .9 3.7 2.3.7-1.4 2.1-2.3 3.7-2.3 2.1 0 3.9 1.7 3.9 4 0 3.5-3.5 6.5-7.6 9.1"/><path d="M12 19.2c.7 1 1.8 1.6 3.1 1.5"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-9.2-9.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.2 4.5C19.5 15.9 12 20.5 12 20.5z"/>',
  bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  trophy: '<path d="M8 20.5h8M12 16.5v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5a3 3 0 0 0 3 3M17 6h3v1.5a3 3 0 0 1-3 3"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="12" r="3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  chart: '<path d="M6 20V11M12 20V5M18 20v-6M3.5 20.5h17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  star: '<path d="M12 3.8l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.4l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  collection: '<rect x="3.5" y="7" width="13" height="13" rx="2"/><path d="M7 4h11.5A2 2 0 0 1 20.5 6v11.5"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  share: '<path d="M12 3.5v11M8 7.5l4-4 4 4M7 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-1"/>',
  plusSquare: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  bars: '<path d="M6 20V11M12 20V5M18 20v-6M3.5 20.5h17"/>',
  crown: '<path d="M4 8l4 4 4-7 4 7 4-4-1.5 10h-13zM5.5 20.5h13"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 3.6 5.6 3.6 8.5s-1 5.9-3.6 8.5c-2.6-2.6-3.6-5.6-3.6-8.5S9.4 6.1 12 3.5z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  more: '<circle cx="12" cy="5.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="18.5" r="1.2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 4.5 10 6a17 17 0 0 1-3.2 3.7M6.6 7.6A16.6 16.6 0 0 0 2 12c1 1.5 5 6 10 6a9.6 9.6 0 0 0 4.4-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  folderPlus: '<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2.5h8A1.5 1.5 0 0 1 20.5 10v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M12 11v6M9 14h6"/>',
};

/** The Abremi mark: an A in two brushstrokes with lamplight in the seam (see src/ui/brand-mark.js). */
export function AbremiSymbol(size = 28, label = '') {
  return markSVG({ size, label, seam: size <= 18 ? 1.6 : 1 });
}

export function AbremiLogo({ size = 30 } = {}) {
  return `<span class="abremi-logo">${AbremiSymbol(size)}<span class="brand-word">Abremi</span></span>`;
}

/**
 * @param {string} name
 * @param {{ size?: number, label?: string }} [opts]
 */
export function Icon(name, { size = 20, label } = {}) {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" ${a11y}>${P[name] || ''}</svg>`;
}

// ——— Images ———
const uriCache = new Map();
/** Artwork as an <img>: lazy, async-decoded, never distorted. Uploaded photos are letterboxed, not cropped. */
/**
 * Artwork as an <img>: lazy, async-decoded, never distorted. Uploaded photos are letterboxed, not cropped.
 * Grids get the small thumbnail; large views (eager or full) get the full image.
 */
/** veil(art): '' or a short label ("Contains nudity") when the work is blurred for this viewer (set by the app). */
/** @type {(art: any) => string} */
let veil = () => '';
/** @param {(art: any) => string} fn */
export function setArtVeil(fn) { veil = fn; }
export function ArtImage(art, { eager = false, full = false, className = '' } = {}) {
  const label = veil(art);
  if (label) return `<span class="art-veil">${artImg(art, { eager, full, className })}<span class="art-veil-label">${Icon('eye-off', { size: 16 })}<span>${esc(label)}</span></span></span>`;
  return artImg(art, { eager, full, className });
}
function artImg(art, { eager, full, className }) {
  let src = (eager || full ? art.image : art.thumb || art.image) || '';
  if (!src) {
    const key = art.original ? `o:${art.id}` : art.id;
    if (!uriCache.has(key)) uriCache.set(key, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(artSVG(art))}`);
    src = uriCache.get(key);
  }
  const remote = /^https?:/.test(src);
  const size = art.width && art.height ? ` width="${art.width}" height="${art.height}"` : '';
  const cls = `art-img${art.image ? ' is-photo' : ''}${className ? ` ${className}` : ''}`;
  return `<img class="${cls}" src="${esc(src)}" alt="${esc(art.title)}"${size}${remote ? ' crossorigin="anonymous"' : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false">`;
}

export function Avatar(artist, size = 'md') {
  if (!artist) return '';
  const p = PALETTES[(artist.palette || 0) % PALETTES.length];
  if (artist.avatar) return `<span class="avatar avatar-${size} has-photo" aria-hidden="true"><img src="${esc(artist.avatar)}" alt="" loading="lazy" decoding="async"></span>`;
  return `<span class="avatar avatar-${size}" style="--a1:${p[1]};--a2:${p[3]}" aria-hidden="true">${esc(initials(artist.name))}</span>`;
}

// ——— Buttons ———
/**
 * @param {string} label
 * @param {{ act?: string, variant?: string, icon?: string, attrs?: string, size?: string }} [opts]
 */
export function PremiumButton(label, { act, variant = 'primary', icon, attrs = '', size = '' } = {}) {
  return `<button class="btn btn-${variant}${size ? ` btn-${size}` : ''}" ${act ? `data-act="${act}"` : ''} ${attrs}>${icon ? Icon(icon, { size: 18 }) : ''}<span>${t(label)}</span></button>`;
}

/**
 * @param {string} icon
 * @param {string} label
 * @param {{ act?: string, attrs?: string, className?: string }} [opts]
 */
export function IconButton(icon, label, { act, attrs = '', className = '' } = {}) {
  return `<button class="icon-btn ${className}" ${act ? `data-act="${act}"` : ''} aria-label="${esc(t(label))}" title="${esc(t(label))}" ${attrs}>${Icon(icon)}</button>`;
}

// ——— Artwork ———
/** A rank set like an auction lot number: 1 → "001". */
export const lotNumber = (n) => String(n).padStart(3, '0');

/**
 * ctx: { artist, reaction: 'like'|'super'|'pass'|undefined, rank, score, meta }
 */
export function ArtworkCard(art, ctx = {}) {
  const { artist, reaction, rank, score, eager, details } = ctx;
  const price = ctx.price !== undefined ? ctx.price : (details && art.price && !art.sample ? art.price : null);
  const cat = categoryById[art.category];
  const liked = reaction === 'like' || reaction === 'super';
  const saved = reaction === 'super';
  return `<article class="art-card" data-category="${esc(art.category || '')}">
    <button class="art-frame" data-act="artwork" data-id="${art.id}" aria-label="${esc(t('View {title}', { title: art.title }))}">
      ${ArtImage(art, { eager })}
      ${rank ? `<span class="rank-tag">${t('No. {n}', { n: lotNumber(rank) })}</span>` : ''}
    </button>
    <div class="art-quick">
      <button class="quick-btn${liked ? ' is-on' : ''}" data-act="react" data-v="like" data-id="${art.id}" aria-pressed="${liked}" aria-label="${esc(t('Admire {title}', { title: art.title }))}">${Icon('admire', { size: 18 })}</button>
      <button class="quick-btn${saved ? ' is-on' : ''}" data-act="react" data-v="super" data-id="${art.id}" aria-pressed="${saved}" aria-label="${saved ? t('Remove from collection') : t('Treasure')}">${Icon('bookmark', { size: 18 })}</button>
    </div>
    <div class="art-caption">
      <div class="art-caption-main wall-label">
        <h3 class="art-title"><button data-act="artwork" data-id="${art.id}">${esc(art.title)}</button></h3>
        ${artist ? `<button class="art-artist" data-act="artist" data-id="${artist.id}">${esc(artist.name)}</button>` : ''}
        <p class="art-meta">${esc(art.medium || t(cat?.label || ''))}${art.year ? `, ${art.year}` : ''}</p>
        ${price != null && !art.sample ? `<p class="art-price">${money(price)}</p>` : ''}
      </div>
      ${score != null ? `<span class="art-score">${score}</span>` : ''}
    </div>
  </article>`;
}

export function ArtworkGrid(items, { className = '' } = {}) {
  return `<div class="art-grid ${className}">${items.join('')}</div>`;
}

export function FeaturedArtwork(art, { artist, label, reaction, influence, actionsHTML = '' }) {
  const cat = categoryById[art.category];
  return `<section class="featured">
    <button class="featured-frame" data-act="artwork" data-id="${art.id}" aria-label="${esc(t('View {title}', { title: art.title }))}">${ArtImage(art, { eager: true })}</button>
    <div class="featured-body">
      ${label ? `<p class="eyebrow">${label}</p>` : ''}
      <h2 class="display-md">${esc(art.title)}</h2>
      <button class="artist-line" data-act="artist" data-id="${artist.id}">${Avatar(artist, 'sm')}<span><b>${esc(artist.name)}</b><small>${esc(countryName(artist.country))}</small></span></button>
      <dl class="spec">
        <div><dt>${t('Medium')}</dt><dd>${esc(art.medium)}</dd></div>
        <div><dt>${t('Year')}</dt><dd>${art.year}</dd></div>
        <div><dt>${t('Movement')}</dt><dd>${esc(t(art.style))}</dd></div>
        <div><dt>${t('Category')}</dt><dd>${esc(t(cat?.label || ''))}</dd></div>
        ${influence != null ? `<div><dt>${t('Influence')}</dt><dd>${fmt(influence)}</dd></div>` : ''}
        ${art.price > 0 && !art.sample && (!art.availability || art.availability === 'available') ? `<div><dt>${t('Price')}</dt><dd>${money(art.price)}</dd></div>` : ''}
      </dl>
      <div class="featured-actions">
        <button class="btn btn-icon${reaction === 'like' || reaction === 'super' ? ' is-on' : ''}" data-act="react" data-v="like" data-id="${art.id}" aria-label="${t('Admire')}">${Icon('admire', { size: 18 })}</button>
        <button class="btn btn-icon${reaction === 'super' ? ' is-on' : ''}" data-act="react" data-v="super" data-id="${art.id}" aria-label="${t('Treasure')}">${Icon('bookmark', { size: 18 })}</button>
        ${PremiumButton(t('View work'), { act: 'artwork', variant: 'secondary', attrs: `data-id="${art.id}"` })}
        ${PremiumButton(t('Inquire'), { act: 'buy', variant: 'primary', attrs: `data-id="${art.id}"` })}
        ${actionsHTML}
      </div>
    </div>
  </section>`;
}

// ——— Artists ———
/**
 * @param {any} artist
 * @param {{ cover?: any, following?: boolean, score?: number, rank?: number, signals?: string }} ctx
 */
export function ArtistCard(artist, { cover, following, score, rank, signals = '' }) {
  return `<article class="artist-card">
    <button class="artist-cover" data-act="artist" data-id="${artist.id}" aria-label="${esc(t('Open {name}', { name: artist.name }))}">${cover ? ArtImage(cover) : ''}</button>
    <div class="artist-card-body">
      ${Avatar(artist, 'md')}
      <div class="artist-card-text">
        <button class="artist-card-name" data-act="artist" data-id="${artist.id}">${esc(artist.name)}</button>
        <p>${esc(countryName(artist.country))}${rank ? ` · ${t('No. {n}', { n: rank })}` : ''}</p>
      </div>
      ${artist.isMe ? `<span class="tag">${t('You')}</span>` : `<button class="follow-btn${following ? ' is-on' : ''}" data-act="follow" data-id="${artist.id}" aria-pressed="${!!following}">${following ? t('Following') : t('Follow')}</button>`}
    </div>
    ${signals ? `<div class="signal-row artist-card-signals">${signals}</div>` : ''}
    ${score != null ? `<p class="artist-card-score"><span>${t('Artist score')}</span><b>${fmt(score)}</b></p>` : ''}
  </article>`;
}

// ——— Filters, search ———
export function CategoryFilter(categories, active, { act = 'filter-cat', allLabel = t('All'), pills = false, noAll = false } = {}) {
  return `<div class="chip-row${pills ? ' pill-row' : ''}" role="tablist" aria-label="${t('Filter by category')}">
    ${noAll ? '' : `<button class="chip${!active ? ' is-on' : ''}" role="tab" aria-selected="${!active}" data-act="${act}" data-v="">${allLabel}</button>`}
    ${categories.map((c) => `<button class="chip${active === c.id ? ' is-on' : ''}" role="tab" aria-selected="${active === c.id}" data-act="${act}" data-v="${c.id}">${esc(t(c.label))}</button>`).join('')}
  </div>`;
}

export function Select(id, options, value, label) {
  return `<label class="select"><span class="sr-only">${esc(label)}</span><select id="${id}">${options.map((o) => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>${Icon('chevron', { size: 16 })}</label>`;
}

export function SearchBar({ value = '', placeholder = t('Search artworks, artists, movements') } = {}) {
  return `<label class="search-bar">${Icon('search', { size: 18 })}<span class="sr-only">${t('Search')}</span>
    <input id="search-input" type="search" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" spellcheck="false">
    <kbd>Esc</kbd></label>`;
}

// ——— Battles ———
export function ArtBattleCard(art, { artist, index, elo, result, blind = false }) {
  // Blind: no title, name or rating until the pick is made.
  const hide = blind && !result;
  const letter = index === 0 ? 'A' : 'B';
  return `<article class="battle-card${result ? ` is-${result.state}` : ''}${hide ? ' is-blind' : ''}">
    <button class="battle-frame" data-act="vote" data-i="${index}" aria-label="${esc(hide ? t('Vote for work {letter}', { letter }) : t('Vote for {title}', { title: art.title }))}" ${result ? 'disabled' : ''}>
      ${ArtImage(art, { full: true })}
      ${result ? `<span class="battle-outcome"><b>${result.delta}</b><small>${esc(result.note)}</small></span>` : ''}
    </button>
    <div class="battle-caption">
      ${hide ? `<div><h3 class="art-title">${esc(t('Work {letter}', { letter }))}</h3><span class="art-artist muted">${t('Artist shown after you pick')}</span></div>`
    : `<div><h3 class="art-title">${esc(art.title)}</h3><button class="art-artist" data-act="artist" data-id="${artist.id}">${esc(artist.name)}</button></div>
      <span class="elo">${Math.round(elo)}</span>`}
    </div>
    <button class="btn btn-secondary btn-block vote-btn" data-act="vote" data-i="${index}" ${result ? 'disabled' : ''}>${index === 0 ? `${Icon('back', { size: 16 })}<span>${t('Vote Left')}</span>` : `<span>${t('Vote Right')}</span>${Icon('arrow', { size: 16 })}`}</button>
  </article>`;
}

export function BattleArena(cards, { compact = false } = {}) {
  return `<div class="arena${compact ? ' arena-compact' : ''}">${cards[0]}<div class="vs" aria-hidden="true"><span>vs</span></div>${cards[1]}</div>`;
}

// ——— Collections ———
export function CollectionCard({ title, subtitle, works, act, attrs = '' }) {
  const tiles = works.slice(0, 4);
  return `<button class="collection-card" data-act="${act}" ${attrs}>
    <div class="mosaic mosaic-${Math.max(1, tiles.length)}">${tiles.map((w) => `<span>${ArtImage(w)}</span>`).join('')}</div>
    <span class="collection-text"><b>${esc(title)}</b><small>${esc(subtitle)}</small></span>
  </button>`;
}

// ——— States ———
export function EmptyState({ icon = 'spark', title, body = '', action = '' }) {
  return `<div class="empty-state">${Icon(icon, { size: 28 })}<h3>${esc(t(title))}</h3>${body ? `<p>${esc(t(body))}</p>` : ''}${action}</div>`;
}

export function LoadingSkeleton({ cards = 4, variant = 'grid' } = {}) {
  if (variant === 'list') return `<div class="skeleton-list" aria-hidden="true">${'<div class="skel skel-row"></div>'.repeat(cards)}</div>`;
  return `<div class="art-grid" aria-busy="true" aria-label="${t('Loading')}">${Array.from({ length: cards }, () => '<div class="skel-card"><div class="skel skel-img"></div><div class="skel skel-line"></div><div class="skel skel-line short"></div></div>').join('')}</div>`;
}

export function SectionHeader({ eyebrow, title, action = '' }) {
  return `<header class="section-head"><div>${eyebrow ? `<p class="eyebrow">${t(eyebrow)}</p>` : ''}<h2 class="display-sm">${t(title)}</h2></div>${action}</header>`;
}

export function Movement(delta) {
  if (delta === null || delta === undefined) return `<span class="move move-new">${t('New')}</span>`;
  if (delta > 0) return `<span class="move move-up" aria-label="${t('Up {n}', { n: delta })}">↑ ${delta}</span>`;
  if (delta < 0) return `<span class="move move-down" aria-label="${t('Down {n}', { n: -delta })}">↓ ${-delta}</span>`;
  return `<span class="move move-same" aria-label="${t('No change')}">—</span>`;
}
