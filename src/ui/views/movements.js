// Movement pages. Founded movements (for example one started by a member artist) come from the
// server (supabase/migrations/0026_movements.sql): their description is written by the Abremi team
// in Admin, and artists tag their own works. The ten classic styles have pages built from the
// catalogue's style field. Movements never affect rankings. Pure HTML builders; app.js supplies data.

import { esc, Icon, PremiumButton, EmptyState, t } from '../components.js';
import { tn } from '../i18n.js';
import { styleSlug, CLASSIC_BLURBS } from '../../core/movements.js';

export { styleSlug, CLASSIC_BLURBS };

const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

const countLine = (works, artists) => [works != null ? tn(works, '{n} work', '{n} works') : '', artists != null ? tn(artists, '{n} artist', '{n} artists') : '']
  .filter(Boolean).join(' · ');

/**
 * The index: founded movements first, then the classic styles.
 * @param {{ founded: any[]|null, classic: { slug: string, name: string, works: number }[] }} data
 */
export function movementsIndexPage({ founded, classic }) {
  const foundedHTML = founded == null
    ? '<div class="skeleton-list" aria-hidden="true"><div class="skel skel-row"></div></div>'
    : founded.length ? `<div class="movement-list">${founded.map((m) => `<a class="movement-card movement-card-founded" href="#movement/${encodeURIComponent(m.slug)}">
        <span class="eyebrow">${m.founder_name ? esc(t('Founded by {name}', { name: m.founder_name })) : esc(t('Founded movement'))}${m.founded_year ? ` · ${m.founded_year}` : ''}</span>
        <b>${esc(m.name)}</b>
        ${m.summary ? `<small>${esc(m.summary.length >= 280 ? `${m.summary.slice(0, 200).trimEnd()}…` : m.summary)}</small>` : ''}
        <small class="muted">${esc(countLine(m.works, m.artists))}</small></a>`).join('')}</div>`
      : `<p class="muted">${t('No founded movements yet.')}</p>`;
  return `<div class="shell movements-page">
    <header class="page-head"><p class="eyebrow">${t('Movements')}</p><h1 class="display-md">${t('Art movements')}</h1>
      <p class="muted">${t('New movements founded by artists on Abremi, and the classic styles they grow from.')}</p></header>
    <section class="movements-section" id="movements-founded"><h2 class="display-sm">${t('Founded on Abremi')}</h2>${foundedHTML}</section>
    <section class="movements-section" id="movements-classic"><h2 class="display-sm">${t('Classic movements')}</h2>
      <div class="movement-list">${classic.map((c) => `<a class="movement-card" href="#movement/${c.slug}">
        <b>${esc(t(c.name))}</b><small>${esc(t(CLASSIC_BLURBS[c.name] || ''))}</small>
        <small class="muted">${esc(countLine(c.works))}</small></a>`).join('')}</div></section>
  </div>`;
}

/**
 * One movement.
 * @param {{ m: any|null|undefined, classic?: string, worksHTML: string[], artistsHTML: string[], founderHTML?: string, more?: boolean }} data
 *  m undefined = loading, null = not found. For a classic style, pass classic (its name) and m = {}.
 */
export function movementPage({ m, classic, worksHTML = [], artistsHTML = [], founderHTML = '', more = false }) {
  const back = `<a class="link-arrow back-link" href="#movements">${Icon('back', { size: 14 })} ${t('All movements')}</a>`;
  if (m === undefined) return `<div class="shell">${back}<div class="skeleton-list" aria-hidden="true"><div class="skel skel-row"></div><div class="skel skel-row"></div></div></div>`;
  if (m === null) return `<div class="shell">${back}${EmptyState({ icon: 'compass', title: 'Movement not found', body: 'It may not be published yet.' })}</div>`;
  const name = classic ? t(classic) : m.name;
  const slug = classic ? styleSlug(classic) : m.slug;
  const meta = classic ? t('Classic movement')
    : [m.founded_year ? t('Founded {year}', { year: m.founded_year }) : t('Founded movement'), m.published === false ? t('Not published') : ''].filter(Boolean).join(' · ');
  const summary = classic ? `<p>${esc(t(CLASSIC_BLURBS[classic] || ''))}</p>` : paragraphs(m.summary);
  return `<div class="shell movement-page" data-movement="${esc(slug)}">${back}
    <header class="page-head movement-head">
      <p class="eyebrow">${esc(meta)}</p>
      <h1 class="display-md">${esc(name)}</h1>
      ${founderHTML ? `<p class="movement-founder">${founderHTML}</p>` : ''}
      ${summary ? `<div class="movement-summary">${summary}</div>` : ''}
      <div class="detail-actions">${PremiumButton('Share this movement', { act: 'share-movement', variant: 'secondary', icon: 'share', attrs: `data-id="${esc(slug)}"` })}</div>
    </header>
    <section class="movements-section"><h2 class="display-sm">${t('Works')}</h2>
      ${worksHTML.length ? `<div class="art-grid art-grid-tight">${worksHTML.join('')}</div>` : `<p class="muted">${classic ? t('No works in this style yet.') : t('No works tagged yet. Artists can tag their own works from the artwork page.')}</p>`}
      ${more ? `<div class="load-more">${PremiumButton('Show more', { act: 'movement-more', variant: 'secondary' })}</div>` : ''}</section>
    ${artistsHTML.length ? `<section class="movements-section"><h2 class="display-sm">${t('Artists')}</h2><div class="artist-grid">${artistsHTML.join('')}</div></section>` : ''}
  </div>`;
}

/** Admin: create, edit and publish founded movements. The description is the team's own writing. */
export function adminMovementsHTML(list, { edit = null, error = '' } = {}) {
  const e = edit || {};
  const rows = (list || []).map((m) => `<li class="admin-row"><div><b>${esc(m.name)}</b> <small class="muted">/${esc(m.slug)} · ${m.published ? 'Published' : 'Draft'} · ${m.works} tagged</small></div>
    <div class="row-actions"><a class="btn btn-ghost btn-sm" href="#movement/${encodeURIComponent(m.slug)}"><span>View</span></a>
    <button class="btn btn-secondary btn-sm" data-act="movement-edit" data-id="${esc(m.slug)}"><span>Edit</span></button></div></li>`).join('');
  return `<div class="movements-admin">
    ${list == null ? '<p class="muted">Loading…</p>' : rows ? `<ul class="admin-list">${rows}</ul>` : '<p class="muted">No movements yet.</p>'}
    <form id="movement-form" class="stack" autocomplete="off">
      <h4>${e.slug ? 'Edit movement' : 'New movement'}</h4>
      <label class="field"><span>Name</span><input id="mv-name" name="name" maxlength="60" required value="${esc(e.name || '')}"></label>
      <label class="field"><span>Address (abremi.app/movement/…)</span><input id="mv-slug" name="slug" maxlength="40" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value="${esc(e.slug || '')}" ${e.slug ? 'readonly' : ''} placeholder="psycho-expressionism"></label>
      <label class="field"><span>Description (written by the team; blank line = new paragraph)</span><textarea id="mv-summary" name="summary" rows="8" maxlength="2000">${esc(e.summary || '')}</textarea></label>
      <label class="field"><span>Founder (artist id, optional)</span><input id="mv-founder" name="founder" value="${esc(e.founder_artist_id || '')}" placeholder="m_…"></label>
      <label class="field"><span>Year founded (optional)</span><input id="mv-year" name="year" type="number" min="1800" max="2100" value="${esc(e.founded_year ?? '')}"></label>
      <label class="check"><input type="checkbox" name="published" ${e.published ? 'checked' : ''}> <span>Published (anyone can see it; artists can tag works)</span></label>
      ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
      <div class="detail-actions"><button class="btn btn-primary" type="submit" id="movement-save" data-act="movement-save"><span>Save movement</span></button>
      ${e.slug ? '<button class="btn btn-ghost" type="button" data-act="movement-new"><span>New instead</span></button>' : ''}</div>
    </form></div>`;
}
