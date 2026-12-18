// Community: posts from members (studio updates, work in progress), comments on posts and works,
// likes on posts and reports. Pure HTML builders; app.js supplies the data and helpers. The rules
// (who can post, limits, moderation) live in supabase/migrations/0022_social.sql. None of this
// touches the rankings.

import { esc, Icon, PremiumButton, EmptyState, t } from '../components.js';
import { tn, locale } from '../i18n.js';

/** "5m", "3h", "2d" ago; older than a week shows the date. */
export function ago(at, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(at)) / 1000);
  if (s < 60) return t('just now');
  if (s < 3600) return t('{n}m ago', { n: Math.floor(s / 60) });
  if (s < 86400) return t('{n}h ago', { n: Math.floor(s / 3600) });
  if (s < 7 * 86400) return t('{n}d ago', { n: Math.floor(s / 86400) });
  return new Date(at).toLocaleDateString(locale(), { month: 'short', day: 'numeric', year: 'numeric' });
}

const ROLE_LABEL = { fan: 'Fan', artist: 'Artist', critic: 'Critic', collector: 'Collector' };

/**
 * Who wrote it: avatar, display name (linked to their artist page if they have one, else their member page), role.
 * ctx.avatar(author) → HTML
 */
function byline(author, at, ctx) {
  const name = esc(author?.name || t('A member'));
  return `<div class="post-by">${ctx.avatar(author)}
    <span class="post-who">${author?.artist_id ? `<a href="#artist/${encodeURIComponent(author.artist_id)}"><b>${name}</b></a>`
      : author?.page_key ? `<a href="#member/${encodeURIComponent(author.page_key)}"><b>${name}</b></a>` : `<b>${name}</b>`}
      <small>${esc(t(ROLE_LABEL[author?.role] || 'Member'))} · <time datetime="${esc(at)}">${esc(ago(at))}</time></small></span></div>`;
}

/**
 * A post. ctx: { avatar(author), image(path) → URL, artwork(id) → { title, thumb } | null, signedIn, canBlock (switch account_safety), full }
 * full: on its own page (no "comments" link).
 */
export function postCard(p, ctx) {
  const w = p.artwork_id ? ctx.artwork(p.artwork_id) : null;
  return `<article class="post${p.hidden ? ' is-hidden' : ''}" data-post="${esc(p.id)}">
    <header class="post-head">${byline(p.author, p.created_at, ctx)}
      <div class="post-tools">${p.mine ? `<button class="link" data-act="post-delete" data-id="${esc(p.id)}">${t('Delete')}</button>`
        : ctx.signedIn ? `<button class="link" data-act="content-report" data-kind="post" data-id="${esc(p.id)}">${t('Report')}</button>
          ${ctx.canBlock ? `<button class="link" data-act="block-open" data-kind="post" data-id="${esc(p.id)}" data-name="${esc(p.author?.name || '')}">${t('Block')}</button>` : ''}` : ''}</div>
    </header>
    ${p.hidden ? `<p class="post-hidden-note">${Icon('info', { size: 14 })} ${t('Hidden while a moderator reviews reports. Only you can see it.')}</p>` : ''}
    ${p.body ? `<p class="post-body">${esc(p.body)}</p>` : ''}
    ${p.image_path ? `<img class="post-image" src="${esc(ctx.image(p.image_path))}" alt="${esc(t('Photo shared by {name}', { name: p.author?.name || '' }))}" loading="lazy" decoding="async">` : ''}
    ${w ? `<button class="post-artwork" data-act="artwork" data-id="${esc(p.artwork_id)}"><span class="post-artwork-thumb">${w.thumb}</span><span><small>${t('Artwork')}</small><b>${esc(w.title)}</b></span>${Icon('arrow', { size: 16 })}</button>` : ''}
    <footer class="post-foot">
      <button class="post-like${p.liked ? ' is-on' : ''}" data-act="post-like" data-id="${esc(p.id)}" aria-pressed="${Boolean(p.liked)}" aria-label="${p.liked ? t('Remove admiration') : t('Admire')}">${Icon('admire', { size: 18 })}<span>${p.likes || 0}</span></button>
      ${ctx.full ? `<span class="post-count">${tn(p.comments || 0, '{n} comment', '{n} comments')}</span>`
        : `<a class="post-count" href="#post/${encodeURIComponent(p.id)}">${Icon('pen', { size: 16 })} ${tn(p.comments || 0, '{n} comment', '{n} comments')}</a>`}
    </footer>
  </article>`;
}

/**
 * Write a post. ctx: { artist (can add a photo and attach a work), works: [{ id, title }] }
 * The form keeps its text when the page redraws.
 */
export function composerHTML({ artist = false, works = [] } = {}) {
  return `<form class="panel composer" id="composer" novalidate>
    <label class="field field-bare"><span class="sr-only">${t('New post')}</span>
      <textarea id="post-body" name="post-body" rows="3" maxlength="2000" placeholder="${esc(artist ? t('Share what you’re working on…') : t('Share a thought with the community…'))}"></textarea></label>
    ${artist ? `<div class="composer-extras">
      <label class="composer-photo">${Icon('plus', { size: 16 })} <span id="post-photo-name">${t('Add a photo')}</span><input type="file" id="post-photo" accept="image/*" hidden></label>
      ${works.length ? `<label class="composer-work"><span class="sr-only">${t('Attach one of your works')}</span><select id="post-artwork" name="post-artwork">
        <option value="">${t('Attach one of your works (optional)')}</option>${works.map((w) => `<option value="${esc(w.id)}">${esc(w.title)}</option>`).join('')}</select></label>` : ''}
    </div>
    <img id="post-photo-preview" class="composer-preview" alt="" hidden>` : ''}
    <p class="form-error" id="post-error" role="alert" hidden></p>
    <div class="composer-foot"><small class="muted">${t('Everyone can see posts. Be kind; reported posts are reviewed.')}</small>${PremiumButton('Post', { act: 'post-submit' })}</div>
  </form>`;
}

/**
 * The Community page. ctx: { scope, list (null while loading), more, signedIn, composer (HTML), card(post) }
 */
export function feedPage({ scope, list, more, signedIn, composer, card, demo, discover = '' }) {
  if (demo) {
    return `<div class="shell community">${EmptyState({ icon: 'user', title: 'Community posts run with accounts', body: 'Studio updates, comments and conversations between artists need the shared database.' })}</div>`;
  }
  return `<div class="shell community${scope === 'discover' ? ' community-wide' : ''}">
    <header class="page-head"><p class="eyebrow">${t('Community')}</p><h1 class="display-lg">${t('From the studios')}</h1>
      <p class="muted">${t('Work in progress, studio days and conversations between artists and the people who love their work.')}</p></header>
    ${scope === 'discover' ? '' : signedIn ? composer : `<p class="board-note">${t('{b}Sign in{/b} to post and comment.').replace('{b}', '<button class="link" data-act="sign-in">').replace('{/b}', '</button>')}</p>`}
    <div class="seg seg-gold" role="tablist">${[['all', 'Everyone'], ['following', 'Following'], ['discover', 'Discover artists']].map(([k, v]) =>
      `<button role="tab" aria-selected="${scope === k}" class="${scope === k ? 'is-on' : ''}" data-act="feed-scope" data-v="${k}">${t(v)}</button>`).join('')}</div>
    ${scope === 'discover' ? discover : list == null ? '<div class="skel skel-line"></div><div class="skel skel-line"></div>'
      : list.length ? `<div class="post-list">${list.map(card).join('')}</div>${more ? `<div class="center">${PremiumButton('Show more', { act: 'feed-more', variant: 'secondary' })}</div>` : ''}`
      : scope === 'following'
        ? EmptyState({ icon: 'user', title: 'Nothing from artists you follow yet', body: 'Follow artists to see their studio updates here.' })
        : EmptyState({ icon: 'user', title: 'No posts yet', body: 'Be the first to share what you’re working on.' })}
  </div>`;
}

/**
 * Comments on a post or a work. key: 'post:<id>' or 'art:<id>'. list null while loading.
 * ctx: { avatar(author), signedIn, canComment }
 */
export function commentsHTML(key, list, { avatar, signedIn, canComment = true, canBlock = false }) {
  const id = key.replace(/[^a-zA-Z0-9_-]/g, '-');
  return `<section class="comments" data-key="${esc(key)}">
    <h3 class="sub-head">${list ? tn(list.filter((c) => !c.hidden).length, '{n} comment', '{n} comments') : t('Comments')}</h3>
    ${list == null ? '<div class="skel skel-line"></div>' : list.length ? `<ol class="comment-list">${list.map((c) => `<li class="comment${c.hidden ? ' is-hidden' : ''}">
        ${byline(c.author, c.created_at, { avatar })}
        <p class="comment-body">${esc(c.body)}</p>
        ${c.hidden ? `<p class="post-hidden-note">${t('Hidden by a moderator. Only you can see it.')}</p>` : ''}
        <div class="comment-tools">${c.can_delete ? `<button class="link" data-act="comment-delete" data-key="${esc(key)}" data-id="${esc(c.id)}">${t('Delete')}</button>` : ''}
          ${signedIn && !c.mine ? `<button class="link" data-act="content-report" data-kind="comment" data-key="${esc(key)}" data-id="${esc(c.id)}">${t('Report')}</button>
          ${canBlock ? `<button class="link" data-act="block-open" data-kind="comment" data-key="${esc(key)}" data-id="${esc(c.id)}" data-name="${esc(c.author?.name || '')}">${t('Block')}</button>` : ''}` : ''}</div>
      </li>`).join('')}</ol>` : `<p class="muted">${t('No comments yet.')}</p>`}
    ${!canComment ? '' : signedIn ? `<form class="comment-form" id="comment-form-${id}" novalidate>
        <label class="field field-bare"><span class="sr-only">${t('Write a comment')}</span><textarea id="comment-body-${id}" rows="2" maxlength="1000" placeholder="${t('Write a comment')}"></textarea></label>
        <p class="form-error" id="comment-error-${id}" role="alert" hidden></p>
        ${PremiumButton('Comment', { act: 'comment-submit', variant: 'secondary', attrs: `data-key="${esc(key)}"` })}
      </form>` : `<p class="board-note">${t('{b}Sign in{/b} to comment.').replace('{b}', '<button class="link" data-act="sign-in">').replace('{/b}', '</button>')}</p>`}
  </section>`;
}

/**
 * Discover artists: suggestions for you, then the newest work from artists you don't follow.
 * ctx: { filters (HTML), suggestions: [HTML], fresh: [HTML], more (fresh has more), signedIn }
 */
export function discoverHTML({ filters, suggestions, fresh, more }) {
  return `<div class="discover-artists">
    ${filters}
    <section class="section section-tight">
      <h2 class="sub-head">${t('Suggested for you')}</h2>
      <p class="muted discover-note">${t('Chosen by the mediums and styles you make and admire, and by your country. Never by popularity or paid plans.')}</p>
      ${suggestions.length ? `<div class="artist-grid">${suggestions.join('')}</div>`
        : EmptyState({ icon: 'user', title: 'No suggestions right now', body: 'You may already follow everyone who fits. Try another medium or country.' })}
    </section>
    <section class="section section-tight">
      <h2 class="sub-head">${t('New work from artists you don’t follow yet')}</h2>
      ${fresh.length ? `<div class="art-grid">${fresh.join('')}</div>${more ? `<div class="center">${PremiumButton('Show more', { act: 'find-more', variant: 'secondary' })}</div>` : ''}`
        : `<p class="muted">${t('Nothing new here yet.')}</p>`}
    </section>
  </div>`;
}

/** Report a post or comment. */
export function reportSheet() {
  return `<form class="auth" id="report-form" novalidate>
    <p class="eyebrow">${t('Report')}</p><h2 class="display-sm" id="modal-title">${t('What’s wrong with it?')}</h2>
    <label class="field"><span>${t('Reason')}</span><textarea id="report-reason" rows="3" maxlength="500" placeholder="${t('Spam, harassment, someone else’s art…')}"></textarea></label>
    <p class="form-error" id="report-error" role="alert" hidden></p>
    <div class="detail-actions">${PremiumButton('Send report', { act: 'report-send' })}</div>
    <p class="fine">${t('A moderator reviews every report. After three reports from different members it is hidden until they decide.')}</p>
  </form>`;
}

/** Moderators: reported posts and comments. ctx: { image(path) } */
export function contentReportsHTML(list, { image = (p) => p } = {}) {
  if (!list?.length) return '<p class="muted">No reported posts or comments.</p>';
  return `<ol class="admin-list">${list.map((r) => `<li class="panel">
    <p class="eyebrow">${r.kind === 'post' ? 'Post' : 'Comment'} · ${r.reports} report${r.reports === 1 ? '' : 's'}${r.content?.hidden ? ' · hidden now' : ''}</p>
    <p><b>${esc(r.content?.author?.name || 'Deleted')}</b>${r.content?.author?.artist_id ? ` · <a href="#artist/${encodeURIComponent(r.content.author.artist_id)}">artist page</a>` : ''}</p>
    ${r.content?.body ? `<blockquote class="quote">${esc(r.content.body)}</blockquote>` : ''}
    ${r.content?.image_path ? `<img class="post-image" src="${esc(image(r.content.image_path))}" alt="" loading="lazy">` : ''}
    <ul class="muted">${(r.reasons || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="detail-actions">
      ${PremiumButton('Keep hidden', { act: 'content-resolve', attrs: `data-kind="${esc(r.kind)}" data-id="${esc(r.target_id)}" data-v="hide"` })}
      ${PremiumButton('Show it (dismiss reports)', { act: 'content-resolve', variant: 'secondary', attrs: `data-kind="${esc(r.kind)}" data-id="${esc(r.target_id)}" data-v="show"` })}
    </div></li>`).join('')}</ol>`;
}
