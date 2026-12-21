// Member pages (switch member_pages, migration 0046): a public page for every member, like an
// artist page. Cover photo, profile photo, name, role, "member since", a short bio and the
// collections they chose to share. Never shown: email, admirations, treasures, purchases.
// Pure HTML builders; app.js loads the data and wires up the actions.

import { esc, Icon, Avatar, EmptyState } from '../components.js';
import { t, locale } from '../i18n.js';

export const MEMBER_BIO_MAX = 300;
const ROLE_NAME = { fan: 'Fan', artist: 'Artist', critic: 'Critic', collector: 'Collector' };
export const PAGE_KEY_RE = /^[a-z0-9]{8,24}$/;

/** "Member since March 2026" from 'YYYY-MM'. */
export function memberSince(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15));
  return t('Member since {date}', { date: d.toLocaleDateString(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }) });
}

/**
 * The page. p: what member_page() returned. ctx: { image(path) → URL, artwork(id) → HTML thumbnail | '',
 * palette(name) → number, blocked (bool), canBlock (bool) }
 */
export function memberPageHTML(p, ctx) {
  const person = { name: p.name || t('A member'), avatar: p.avatar_path ? ctx.image(p.avatar_path) : '', palette: ctx.palette(p.name || '') };
  const cover = p.cover_path ? ctx.image(p.cover_path) : '';
  const collections = Array.isArray(p.collections) ? p.collections : [];
  return `<div class="artist-page member-page">
    <div class="artist-banner member-banner${cover ? '' : ' is-plain'}">${cover ? `<img class="art-img" src="${esc(cover)}" alt="" decoding="async">` : ''}
      <div class="artist-banner-bar shell"><button class="icon-btn glass" data-act="back" aria-label="${t('Back')}">${Icon('back')}</button>
        <button class="icon-btn glass" data-act="share-member" data-id="${esc(p.key)}" aria-label="${t('Share')}">${Icon('share')}</button></div>
    </div>
    <div class="shell">
      <header class="artist-header">
        <span class="artist-portrait">${Avatar(person, 'xl')}</span>
        <div class="artist-header-actions">
          ${p.mine ? `<button class="btn btn-secondary" data-act="member-page-edit"><span>${t('Edit your page')}</span></button>` : ''}
          ${!p.mine && ctx.canMessage && !ctx.blocked ? `<button class="btn btn-primary" data-act="member-message" data-id="${esc(p.key)}" data-name="${esc(person.name)}">${Icon('mail', { size: 16 })}<span>${t('Message')}</span></button>` : ''}
        </div>
        <h1 class="display-md">${esc(person.name)}</h1>
        <p class="member-meta"><span class="tag">${esc(t(ROLE_NAME[p.role] || 'Member'))}</span>${p.member_since ? ` <span class="muted">${esc(memberSince(p.member_since))}</span>` : ''}</p>
        ${p.mine && p.public === false ? `<p class="muted member-private">${Icon('lock', { size: 14 })} ${t('Your page is private. Only you can see it.')}</p>` : ''}
        ${p.bio ? `<p class="artist-bio member-bio">${esc(p.bio)}</p>` : p.mine ? `<p class="muted">${t('Add a short bio so people know who you are.')}</p>` : ''}
        ${p.artist_id ? `<p><a class="btn btn-primary" href="#artist/${encodeURIComponent(p.artist_id)}">${Icon('arrow', { size: 16 })}<span>${t('See their works')}</span></a></p>` : ''}
      </header>

      <section class="section section-tight">
        <h2 class="sub-head">${t('Shared collections')}</h2>
        ${collections.length ? `<div class="member-collections">${collections.map((c) => `<a class="member-collection panel" href="#collection/${encodeURIComponent(c.id)}">
          <span class="member-collection-thumbs">${(c.artwork_ids || []).map((id) => ctx.artwork(id)).join('')}</span>
          <b>${esc(c.name)}</b><small class="muted">${esc(c.works === 1 ? t('1 work') : t('{n} works', { n: c.works || 0 }))}</small></a>`).join('')}</div>`
          : `<p class="muted">${p.mine ? t('Share a collection and it shows here.') : t('No shared collections yet.')}</p>`}
      </section>

      ${p.blockable && p.uid && ctx.canBlock ? `<p class="report-link"><button class="link-quiet" data-act="${ctx.blocked ? 'unblock-member' : 'block-open'}" data-kind="member" data-id="${esc(p.uid)}" data-name="${esc(person.name)}">${ctx.blocked ? t('Unblock {name}', { name: person.name }) : t('Block {name}', { name: person.name })}</button></p>` : ''}
    </div>
  </div>`;
}

export const memberNotFoundHTML = () => `<div class="shell">${EmptyState({ icon: 'lock', title: 'Page not found', body: 'This page is private or no longer exists.', action: `<a class="btn btn-secondary" href="#community"><span>${t('Community')}</span></a>` })}</div>`;

/** The editor sheet. p: the member's own page. */
export function memberPageForm(p, ctx) {
  const person = { name: p.name || '', avatar: p.avatar_path ? ctx.image(p.avatar_path) : '', palette: ctx.palette(p.name || '') };
  return `<form class="sheet-form" id="member-page-form" onsubmit="return false">
    <h2 class="display-sm">${t('Your page')}</h2>
    <p class="muted">${t('People see this when they tap your name. Your email, admirations and purchases are never shown.')}</p>
    <div class="portrait-pick">
      <span class="portrait-preview" id="member-photo-preview">${Avatar(person, 'xl')}</span>
      <label class="btn btn-secondary file-btn">${Icon('plus', { size: 16 })}<span>${p.avatar_path ? t('Change photo') : t('Add a photo')}</span>
        <input type="file" id="member-photo-file" accept="image/*"></label>
      ${p.avatar_path ? `<label class="check"><input type="checkbox" id="member-photo-remove"> ${t('Remove photo')}</label>` : ''}
    </div>
    <div class="portrait-pick">
      <span class="member-cover-preview" id="member-cover-preview">${p.cover_path ? `<img src="${esc(ctx.image(p.cover_path))}" alt="">` : ''}</span>
      <label class="btn btn-secondary file-btn">${Icon('plus', { size: 16 })}<span>${p.cover_path ? t('Change cover') : t('Add a cover photo')}</span>
        <input type="file" id="member-cover-file" accept="image/*"></label>
      ${p.cover_path ? `<label class="check"><input type="checkbox" id="member-cover-remove"> ${t('Remove cover')}</label>` : ''}
    </div>
    <label class="field"><span>${t('Short bio')}</span><textarea id="member-bio" rows="4" maxlength="${MEMBER_BIO_MAX}" placeholder="${t('Who you are and the art you love.')}">${esc(p.bio || '')}</textarea></label>
    <label class="check"><input type="checkbox" id="member-public"${p.public === false ? '' : ' checked'}> ${t('Show my page publicly')}</label>
    <p class="form-error" id="member-page-error" role="alert" hidden></p>
    <button class="btn btn-primary" data-act="member-page-save"><span>${t('Save')}</span></button>
  </form>`;
}
