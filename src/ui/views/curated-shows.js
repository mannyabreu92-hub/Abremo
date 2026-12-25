// Exhibitions (switch curated_shows, migration 0056): moderator-made shows that members walk
// through one work at a time, and the moderators' form for making them.
import { ArtImage, esc, Icon, t } from '../components.js';
import { tn } from '../i18n.js';

/** One show as a card: its first work as the cover, the title, and how many works. */
function showCardHTML(show, works) {
  const cover = works[0];
  return `<a class="show-card" href="#show/${encodeURIComponent(show.id)}">
    <span class="show-card-cover">${cover ? ArtImage(cover) : ''}</span>
    <span class="show-card-body"><span class="eyebrow">${t('Exhibition')}</span>
      <span class="show-card-title">${esc(show.title)}</span>
      <span class="muted">${tn(works.length, '{n} work', '{n} works')}</span></span>
  </a>`;
}

/** The Exhibitions row on Discover. items: [{ show, works }] */
export function showsRowHTML(items) {
  if (!items.length) return '';
  return `<section class="discover-row discover-shows" data-row="shows">
    <header class="discover-row-head"><p class="eyebrow">${t('Chosen by Abremi')}</p><h2 class="display-sm">${t('Exhibitions')}</h2>
      <a class="link-arrow" href="#shows">${t('All exhibitions')} ${Icon('arrow', { size: 14 })}</a></header>
    <div class="show-rail">${items.map(({ show, works }) => showCardHTML(show, works)).join('')}</div>
  </section>`;
}

/** The page listing every show. */
export function showsPageHTML(items) {
  return `<div class="shell shows-page">
    <header class="page-head"><p class="eyebrow">${t('Discover')}</p><h1 class="display-md">${t('Exhibitions')}</h1>
      <p class="muted">${t('Shows put together by the Abremi team. Walk through each one, a work at a time.')}</p></header>
    ${items.length ? `<div class="show-grid">${items.map(({ show, works }) => showCardHTML(show, works)).join('')}</div>`
      : `<p class="muted">${t('No exhibitions yet. Check back soon.')}</p>`}
  </div>`;
}

/**
 * One step of a walk through a show: the opening wall (0), a work (1…n) or the closing wall (n + 1).
 * @param {{ show: any, works: any[], step: number, artistOf: (w: any) => any, label: (w: any) => string }} o
 */
export function showRoomHTML({ show, works, step, artistOf, label }) {
  const n = works.length;
  const leave = `<a class="link-quiet show-leave" href="#shows">${Icon('x', { size: 16 })} ${t('Leave the exhibition')}</a>`;
  let wall;
  if (step <= 0) {
    wall = `<div class="show-wall show-title-wall">
      <p class="eyebrow">${t('Exhibition')}</p>
      <h1 class="display-lg">${esc(show.title)}</h1>
      ${show.intro ? show.intro.split(/\n{2,}/).map((p) => `<p class="show-intro">${esc(p)}</p>`).join('') : ''}
      <p class="muted">${tn(n, '{n} work', '{n} works')}</p>
      <button class="btn btn-primary" data-act="show-step" data-dir="1">${t('Begin')} ${Icon('arrow', { size: 16 })}</button>
    </div>`;
  } else if (step > n) {
    wall = `<div class="show-wall show-title-wall">
      <p class="eyebrow">${esc(show.title)}</p>
      <h2 class="display-md">${t('End of the exhibition')}</h2>
      <p class="muted">${t('Thank you for visiting.')}</p>
      <div class="show-end-actions">
        <button class="btn btn-secondary" data-act="show-restart">${t('Start again')}</button>
        <a class="btn btn-primary" href="#shows">${t('All exhibitions')}</a>
      </div>
    </div>`;
  } else {
    const w = works[step - 1];
    const a = artistOf(w);
    wall = `<figure class="show-wall show-work">
      <button class="show-frame" data-act="artwork" data-id="${esc(w.id)}" aria-label="${esc(t('View {title}', { title: w.title }))}">${ArtImage(w, { eager: true, full: true })}</button>
      <figcaption class="wall-label">
        <h2 class="art-title">${esc(w.title)}</h2>
        ${a ? `<button class="art-artist" data-act="artist" data-id="${esc(a.id)}">${esc(a.name)}</button>` : ''}
        <p class="art-meta">${esc(label(w))}</p>
      </figcaption>
    </figure>`;
  }
  const nav = step > 0 && step <= n ? `<div class="show-nav">
      <button class="btn btn-icon" data-act="show-step" data-dir="-1" aria-label="${t('Previous')}">${Icon('back', { size: 18 })}</button>
      <span class="show-count">${t('{n} of {total}', { n: step, total: n })}</span>
      <button class="btn btn-icon" data-act="show-step" data-dir="1" aria-label="${t('Next')}">${Icon('arrow', { size: 18 })}</button>
    </div>` : '';
  return `<div class="shell show-room" data-step="${step}">
    <div class="show-top"><span class="eyebrow show-top-title">${esc(show.title)}</span>${leave}</div>
    ${wall}
    ${nav}
  </div>`;
}

/**
 * The moderators' part of the Admin page: the list of shows and the form.
 * @param {{ list: any[], edit: any, ids: string[], byId: Record<string, any>, artistOf: (w: any) => any, error: string }} o
 */
export function showsAdminHTML({ list, edit, ids, byId, artistOf, error }) {
  const rows = (list || []).map((s) => `<li class="show-admin-row">
      <span><strong>${esc(s.title)}</strong> <span class="tag">${s.published ? t('Published') : t('Draft')}</span>
        <span class="muted">${tn(s.artwork_ids.length, '{n} work', '{n} works')}</span></span>
      <span class="show-admin-actions">
        ${s.published ? `<a class="link-arrow" href="#show/${encodeURIComponent(s.id)}">${t('Open')}</a>` : ''}
        <button class="link-arrow" data-act="show-edit" data-id="${esc(s.id)}">${t('Edit')}</button>
        <button class="link-arrow" data-act="show-delete" data-id="${esc(s.id)}">${t('Delete')}</button>
      </span></li>`).join('');
  const picked = ids.map((id, i) => {
    const w = byId[id];
    const a = w && artistOf(w);
    return `<li class="show-pick-row"><span>${i + 1}. ${w ? `${esc(w.title)}${a ? ` <span class="muted">· ${esc(a.name)}</span>` : ''}` : `<span class="muted">${t('No longer on Abremi')}</span>`}</span>
      <span class="show-admin-actions">
        <button class="btn btn-icon" data-act="show-move" data-id="${esc(id)}" data-dir="-1" ${i ? '' : 'disabled'} aria-label="${t('Move up')}">↑</button>
        <button class="btn btn-icon" data-act="show-move" data-id="${esc(id)}" data-dir="1" ${i < ids.length - 1 ? '' : 'disabled'} aria-label="${t('Move down')}">↓</button>
        <button class="btn btn-icon" data-act="show-pick" data-id="${esc(id)}" aria-label="${t('Remove')}">${Icon('x', { size: 14 })}</button>
      </span></li>`;
  }).join('');
  return `${rows ? `<ul class="show-admin-list">${rows}</ul>` : `<p class="muted">${t('No exhibitions yet.')}</p>`}
    <form id="show-form" class="show-form" onsubmit="return false">
      <h3 class="sub-head">${edit ? t('Edit exhibition') : t('New exhibition')}</h3>
      <label class="field"><span>${t('Title')}</span><input id="show-title" name="title" maxlength="80" value="${esc(edit?.title || '')}" required></label>
      <label class="field"><span>${t('Introduction')}</span><textarea id="show-intro" name="intro" maxlength="800" rows="4">${esc(edit?.intro || '')}</textarea></label>
      <p class="sub-head">${t('Works, in order')} <span class="muted">(${ids.length}/60)</span></p>
      ${picked ? `<ol class="show-pick-list">${picked}</ol>` : `<p class="muted">${t('Search below and add works.')}</p>`}
      <label class="field"><span>${t('Find works by title or artist')}</span><input id="show-search" type="search" autocomplete="off"></label>
      <div id="show-results" class="show-results"></div>
      <label class="check"><input type="checkbox" name="published" ${edit?.published ? 'checked' : ''}> <span>${t('Published (members can see it while Exhibitions is on)')}</span></label>
      ${error ? `<p class="form-error" role="alert">${esc(t(error))}</p>` : ''}
      <div class="show-form-actions">
        <button class="btn btn-primary" data-act="show-save">${t('Save exhibition')}</button>
        ${edit ? `<button class="btn btn-ghost" data-act="show-new">${t('Cancel')}</button>` : ''}
      </div>
    </form>`;
}

/** Search results under the form: works to add (already chosen ones are marked). */
export function showResultsHTML(works, ids, artistOf) {
  if (!works.length) return `<p class="muted">${t('No works match.')}</p>`;
  return `<ul class="show-result-list">${works.map((w) => {
    const on = ids.includes(w.id);
    const a = artistOf(w);
    return `<li><button class="show-result${on ? ' is-on' : ''}" data-act="show-pick" data-id="${esc(w.id)}" aria-pressed="${on}">
      <span>${esc(w.title)}${a ? ` <span class="muted">· ${esc(a.name)}</span>` : ''}</span><span>${on ? t('Added') : t('Add')}</span></button></li>`;
  }).join('')}</ul>`;
}
