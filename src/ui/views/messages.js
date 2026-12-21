// Find members and message them (switch member_messages, migration 0048; needs member_pages).
// Search shows members by name (public pages only); a member's page has a Message button; the
// inbox (#messages) lists conversations; #chat/<id> is one conversation. Only the two people in a
// conversation can read it. Pure HTML builders; app.js loads the data and wires up the actions.

import { esc, Icon, Avatar, EmptyState, PremiumButton } from '../components.js';
import { t, locale } from '../i18n.js';

const ROLE_NAME = { fan: 'Fan', artist: 'Artist', critic: 'Critic', collector: 'Collector' };
export const MESSAGE_MAX = 2000;

function when(at) {
  const d = new Date(at);
  if (Number.isNaN(+d)) return '';
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(locale(), { month: 'short', day: 'numeric' });
}

const person = (m, ctx) => ({ name: m.name || t('A member'), avatar: m.avatar_path ? ctx.image(m.avatar_path) : '', palette: ctx.palette(m.name || '') });

/** The "Members" part of Search. list: null while loading. */
export function memberResultsHTML(list, ctx) {
  if (list === null) return `<p class="eyebrow">${t('Members')}</p><p class="muted">${t('Searching…')}</p>`;
  if (!list.length) return '';
  return `<p class="eyebrow">${t('Members')}</p><ol class="rank-list">${list.map((m) => `<li><a class="rank-row member-result" href="#member/${encodeURIComponent(m.key)}" data-act="close-search">
    <span class="member-result-avatar">${Avatar(person(m, ctx), 'sm')}</span>
    <span class="rank-name"><b>${esc(m.name)}</b><small>${esc(t(ROLE_NAME[m.role] || 'Member'))}</small></span></a></li>`).join('')}</ol>`;
}

/** The "Message" sheet on a member's page. */
export function messageSheetHTML({ name, busy = false, error = '' }) {
  return `<form class="sheet-form" id="member-message-form" novalidate>
    <p class="eyebrow">${t('Message')}</p>
    <h2 class="display-sm">${esc(t('Write to {name}', { name }))}</h2>
    <p class="muted">${t('Only the two of you can read this conversation.')}</p>
    <label class="field"><span class="sr-only">${t('Message')}</span>
      <textarea id="member-message-body" rows="4" maxlength="${MESSAGE_MAX}" placeholder="${esc(t('Say hello…'))}"></textarea></label>
    ${error ? `<p class="form-error" role="alert">${esc(error)}</p>` : ''}
    <div class="detail-actions">${PremiumButton(t('Send'), { act: 'member-message-send', attrs: busy ? 'disabled' : '' })}</div>
    <p class="fine">${t('Be kind. You can block or report anyone. Never send money or passwords.')}</p>
  </form>`;
}

/** The inbox. list: null while loading. */
export function messagesPage(list, ctx) {
  return `<div class="shell inbox member-inbox">
    <header class="page-head"><p class="eyebrow">${t('Community')}</p><h1 class="display-lg">${t('Messages')}</h1>
      <p class="muted">${t('Private conversations with other members. Only the two people in a conversation can read it.')}</p></header>
    ${list == null ? '<div class="skel skel-line"></div>' : list.length ? `<ol class="inquiry-list">${list.map((c) => `<li><a class="inquiry-row${c.unread ? ' is-unread' : ''}" href="#chat/${encodeURIComponent(c.id)}">
        <span class="inquiry-thumb">${Avatar(person(c, ctx), 'sm')}</span>
        <span class="inquiry-text"><b>${esc(c.name)}</b> <small>${esc(t(ROLE_NAME[c.role] || 'Member'))}</small>${c.unread ? ` <span class="tag tag-gold">${t('New')}</span>` : ''}
          <span class="inquiry-last">${esc(c.last_message || '')}</span></span>
        <small class="inquiry-when">${esc(when(c.last_message_at))}</small></a></li>`).join('')}</ol>`
      : EmptyState({ icon: 'mail', title: t('No messages yet'), body: t('Find someone with Search, open their page and tap Message.'),
          action: `<button class="btn btn-secondary" data-act="open-search"><span>${t('Find members')}</span></button>` })}
  </div>`;
}

/** One conversation. */
export function chatPage(d, ctx) {
  return `<div class="shell thread member-chat">
    <a class="link-arrow back-link" href="#messages">${Icon('back', { size: 14 })} ${t('Messages')}</a>
    <header class="thread-head">
      <span class="inquiry-thumb">${Avatar(person(d, ctx), 'md')}</span>
      <div><p class="eyebrow">${esc(t(ROLE_NAME[d.role] || 'Member'))}</p>
        <h1 class="display-sm">${d.key ? `<a href="#member/${encodeURIComponent(d.key)}">${esc(d.name)}</a>` : esc(d.name)}</h1>
        ${d.blocked ? `<p class="tag">${t('Blocked. Neither of you can send messages.')}</p>` : ''}</div>
    </header>
    <ol class="messages">${(d.messages || []).map((m) => `<li class="message${m.mine ? ' is-mine' : ''}"><p>${esc(m.body)}</p><small>${esc(when(m.at))}</small></li>`).join('')}</ol>
    ${d.blocked ? '' : `<form class="reply" id="chat-form" novalidate data-id="${esc(d.id)}">
      <label class="field"><span class="sr-only">${t('Message')}</span><textarea id="chat-body" rows="3" maxlength="${MESSAGE_MAX}" placeholder="${esc(t('Write a message'))}"></textarea></label>
      <div class="detail-actions">${PremiumButton(t('Send'), { act: 'chat-send', attrs: `data-id="${esc(d.id)}"` })}</div></form>`}
    <div class="thread-actions">
      ${PremiumButton(d.blocked ? t('Unblock') : t('Block'), { act: 'chat-block', variant: 'ghost', attrs: `data-id="${esc(d.id)}" data-v="${d.blocked ? 'off' : 'on'}"` })}
      ${d.reported ? `<span class="muted">${t('Reported. A moderator will review it.')}</span>` : PremiumButton(t('Report'), { act: 'chat-report', variant: 'ghost', attrs: `data-id="${esc(d.id)}"` })}
    </div>
    <p class="fine">${t('Never send money, passwords or payment details in messages.')}</p>
  </div>`;
}

export const chatNotFoundHTML = () => `<div class="shell">${EmptyState({ icon: 'mail', title: t('Conversation not found'), action: `<a class="btn btn-secondary" href="#messages"><span>${t('Messages')}</span></a>` })}</div>`;
