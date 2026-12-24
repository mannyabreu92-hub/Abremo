// The Shop's filter panel (switch shop_filters): Sort, Category, Style and Price in a panel that
// slides in, with Clear and "Show N artworks" (the real count). Chosen filters show as chips.
import { esc, Icon, t } from '../components.js';
import { tn } from '../i18n.js';
import { PRICE_BANDS, activeCount } from '../../core/shop-filters.js';

const priceLabel = (id) => ({ u500: t('Under $500'), '500-2k': t('$500 to $2,000'), '2k-5k': t('$2,000 to $5,000'), o5k: t('Over $5,000') }[id] || id);

/** The Filters button above the grid, with how many choices are on. */
export function filterButtonHTML(filters) {
  const n = activeCount(filters);
  return `<button class="btn btn-secondary shop-filter-btn" data-act="shop-filters-open" aria-haspopup="dialog">${Icon('filter', { size: 16 })}<span>${t('Filters')}</span>${n ? `<span class="shop-filter-badge" aria-label="${esc(tn(n, '{n} filter on', '{n} filters on'))}">${n}</span>` : ''}</button>`;
}

/** The chosen filters as chips; each one's × turns it off. */
export function filterChipsHTML(filters, { categoryLabel = (id) => id } = {}) {
  const chips = [
    ...filters.categories.map((v) => ['categories', v, t(categoryLabel(v))]),
    ...filters.styles.map((v) => ['styles', v, t(v)]),
    ...filters.prices.map((v) => ['prices', v, priceLabel(v)]),
  ];
  if (!chips.length) return '';
  return `<div class="chip-row shop-chips">${chips.map(([g, v, label]) =>
    `<button class="chip is-on" data-act="shop-chip-remove" data-g="${g}" data-v="${esc(v)}" aria-label="${esc(t('Remove {filter}', { filter: label }))}">${esc(label)} ${Icon('x', { size: 12 })}</button>`).join('')}
    <button class="link-arrow" data-act="shop-chips-clear">${t('Clear all')}</button></div>`;
}

const option = (group, value, label, on, type = 'checkbox') => `<label class="filter-option">
  <input type="${type}" name="${group}" value="${esc(value)}" ${on ? 'checked' : ''} data-filter-group="${group}">
  <span>${esc(label)}</span></label>`;

/**
 * The panel.
 * @param {{ draft: any, sort: string, sorts: [string, string][], count: number, categories: { id: string, label: string }[], styles: string[] }} o
 */
export function filterSheetHTML({ draft, sort, sorts, count, categories, styles }) {
  return `<form class="shop-filters" id="shop-filters" onsubmit="return false">
    <h2 class="display-sm" id="modal-title">${t('Filters')}</h2>
    <fieldset><legend>${t('Sort')}</legend>${sorts.map(([k, label]) => option('sort', k, t(label), sort === k, 'radio')).join('')}</fieldset>
    <fieldset><legend>${t('Category')}</legend>${categories.map((c) => option('categories', c.id, t(c.label), draft.categories.includes(c.id))).join('')}</fieldset>
    <fieldset><legend>${t('Style')}</legend>${styles.map((s) => option('styles', s, t(s), draft.styles.includes(s))).join('')}</fieldset>
    <fieldset><legend>${t('Price')}</legend>${PRICE_BANDS.map((b) => option('prices', b.id, priceLabel(b.id), draft.prices.includes(b.id))).join('')}</fieldset>
    <div class="shop-filters-foot">
      <button type="button" class="btn btn-ghost" data-act="shop-filters-clear">${t('Clear')}</button>
      <button type="button" class="btn btn-primary" data-act="shop-filters-apply" ${count ? '' : 'disabled'}>${count ? esc(tn(count, 'Show {n} artwork', 'Show {n} artworks')) : t('No artworks match')}</button>
    </div>
  </form>`;
}
