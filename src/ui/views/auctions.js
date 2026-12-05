// Auctions, in TEST MODE ONLY: nobody is charged and a win does not create a sale. The rules
// (who can bid, raises, the 5-minute extension, 48 hours to confirm) live in
// supabase/migrations/0023_auctions.sql. Pure HTML builders; app.js supplies data and helpers.

import { esc, Icon, PremiumButton, EmptyState, t } from '../components.js';
import { tn, locale } from '../i18n.js';

/** 12345 cents → "$123.45" in the auction's currency. */
export function cents(c, currency = 'USD') {
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency, maximumFractionDigits: c % 100 ? 2 : 0, minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
  } catch {
    return `${(c / 100).toFixed(2)} ${currency}`;
  }
}

/** "2d 4h left", "3h 12m left", "4m 09s left", "Ended". */
export function timeLeft(endsAt, now = Date.now()) {
  const s = Math.floor((Date.parse(endsAt) - now) / 1000);
  if (s <= 0) return t('Ended');
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d > 0) return t('{d}d {h}h left', { d, h });
  if (h > 0) return t('{h}h {m}m left', { h, m });
  return t('{m}m {s}s left', { m, s: String(sec).padStart(2, '0') });
}

export const testNote = () => `<p class="test-banner" role="note">${Icon('info', { size: 16 })} <span>${t('Test mode: bids are practice only. Nobody is charged, and winning doesn’t create a sale.')}</span></p>`;

const priceLine = (a) => (a.high_cents != null
  ? `<small>${t('Current bid')}</small><b>${esc(cents(a.high_cents, a.currency))}</b>`
  : `<small>${t('Starting price')}</small><b>${esc(cents(a.start_cents, a.currency))}</b>`);

/** A card in the list. ctx: { image(path) → URL } */
export function auctionCard(a, { image }) {
  return `<a class="auction-card" href="#auction/${encodeURIComponent(a.id)}">
    <span class="auction-thumb">${a.thumb_path ? `<img src="${esc(image(a.thumb_path))}" alt="" loading="lazy" decoding="async">` : ''}</span>
    <span class="auction-card-body">
      <b class="auction-title">${esc(a.title)}</b>
      <span class="auction-price">${priceLine(a)}</span>
      <small class="muted">${tn(a.bids, '{n} bid', '{n} bids')} · ${a.status === 'live' ? `<span data-ends="${esc(a.ends_at)}">${esc(timeLeft(a.ends_at))}</span>` : t('Ended')}</small>
    </span>
  </a>`;
}

/** The Auctions page. ctx: { tab: 'live'|'ended', list (null while loading), artist (can start one), image, switchHTML (Buy now | Auctions) } */
export function auctionsPage({ tab, list, artist, image, demo, switchHTML = '' }) {
  if (demo) {
    return `<div class="shell auctions">${EmptyState({ icon: 'clock', title: 'Auctions run with accounts', body: 'Bidding needs the shared database.' })}</div>`;
  }
  return `<div class="shell auctions">
    <header class="page-head page-head-row"><div><p class="eyebrow">${t('Auctions')}</p><h1 class="display-lg">${t('Bid on original work')}</h1>
      <p class="muted">${t('Artists set a starting price and an end time. A bid in the last 5 minutes adds 5 minutes, so nobody wins by bidding at the last second.')}</p></div>
      ${artist ? PremiumButton('Start a test auction', { act: 'auction-new' }) : ''}</header>
    ${switchHTML}
    ${testNote()}
    <div class="seg seg-gold" role="tablist">${[['live', 'Live'], ['ended', 'Ended']].map(([k, v]) =>
      `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'is-on' : ''}" data-act="auction-tab" data-v="${k}">${t(v)}</button>`).join('')}</div>
    ${list == null ? '<div class="skel skel-line"></div><div class="skel skel-line"></div>'
      : list.length ? `<div class="auction-grid">${list.map((a) => auctionCard(a, { image })).join('')}</div>`
      : tab === 'live' ? EmptyState({ icon: 'clock', title: 'No live auctions', body: 'When artists start one, it appears here.' })
      : EmptyState({ icon: 'clock', title: 'No ended auctions yet', body: 'Finished auctions appear here.' })}
  </div>`;
}

/**
 * One auction. ctx: { image(path), artistName, signedIn, bidError (last refusal, kept across redraws) }
 * The reserve amount is only ever sent to the artist; bidders are numbered, never named.
 */
export function auctionPage(a, { image, artistName, signedIn, bidError = '' }) {
  const live = a.status === 'live';
  const reserveText = !a.reserve ? t('No reserve') : a.reserve_met ? t('Reserve met') : t('Reserve not met yet');
  const respondBy = a.respond_by ? new Date(a.respond_by).toLocaleString(locale(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  const lapsed = a.respond_by && Date.parse(a.respond_by) <= Date.now();
  let action = '';
  if (live && a.mine) {
    action = `<p class="muted">${a.reserve_cents != null ? t('Your reserve: {amount} (only you can see it).', { amount: cents(a.reserve_cents, a.currency) }) : t('No reserve: the highest bid wins.')}</p>
      ${a.bids === 0 ? PremiumButton('Cancel auction', { act: 'auction-cancel', variant: 'secondary', attrs: `data-id="${esc(a.id)}" data-danger` }) : `<p class="fine">${t('Once someone has bid, the auction runs to its end.')}</p>`}`;
  } else if (live && !signedIn) {
    action = `<p class="board-note">${t('{b}Sign in{/b} to bid.').replace('{b}', '<button class="link" data-act="sign-in">').replace('{/b}', '</button>')}</p>`;
  } else if (live) {
    action = `<form class="bid-form" id="bid-form" novalidate>
      ${a.leading ? `<p class="tag tag-gold">${t('You’re the highest bidder')}</p>` : a.my_bid ? `<p class="tag">${t('You’ve been outbid')}</p>` : ''}
      <label class="field"><span>${t('Your bid ({currency})', { currency: a.currency })}</span>
        <input id="bid-amount" type="number" inputmode="decimal" min="${a.next_cents / 100}" step="any" placeholder="${a.next_cents / 100}"></label>
      <p class="fine">${t('Minimum bid: {amount}', { amount: cents(a.next_cents, a.currency) })}</p>
      <p class="form-error" id="bid-error" role="alert"${bidError ? '' : ' hidden'}>${esc(bidError)}</p>
      ${PremiumButton('Place test bid', { act: 'bid-place', attrs: `data-id="${esc(a.id)}"` })}
    </form>`;
  } else if (a.won && a.confirmed) {
    action = `<p class="tag tag-gold">${t('You confirmed. No payment was taken: this was a test auction.')}</p>`;
  } else if (a.won) {
    action = lapsed ? `<p class="muted">${t('Your 48 hours to confirm have passed.')}</p>`
      : `<p>${t('You won at {amount}. Confirm by {when} that you still want it.', { amount: cents(a.winning_cents, a.currency), when: respondBy })}</p>
        ${PremiumButton('Confirm (test, nothing is charged)', { act: 'auction-confirm', attrs: `data-id="${esc(a.id)}"` })}`;
  } else if (a.mine) {
    action = !a.has_winner ? `<p class="muted">${t('Ended without a winning bid.')}</p>`
      : a.confirmed ? `<p class="tag tag-gold">${t('The winner confirmed at {amount}. No payment was taken: this was a test auction.', { amount: cents(a.winning_cents, a.currency) })}</p>`
      : lapsed ? `<p>${t('The winner didn’t confirm in 48 hours.')}</p>${PremiumButton('Offer to the next bidder', { act: 'auction-next', attrs: `data-id="${esc(a.id)}"` })}`
      : `<p>${t('Won at {amount}. The winner has until {when} to confirm.', { amount: cents(a.winning_cents, a.currency), when: respondBy })}</p>`;
  } else if (a.status === 'ended') {
    action = `<p class="muted">${a.has_winner ? t('This auction has ended.') : t('Ended without a winning bid.')}</p>`;
  }
  return `<div class="shell auction-page">
    <a class="link-arrow back-link" href="#auctions">${Icon('back', { size: 14 })} ${t('Auctions')}</a>
    ${testNote()}
    <div class="auction-layout">
      <button class="auction-image" data-act="artwork" data-id="${esc(a.artwork_id)}" aria-label="${esc(t('Open {title}', { title: a.title }))}">
        ${a.thumb_path ? `<img src="${esc(image(a.thumb_path))}" alt="${esc(a.title)}">` : ''}</button>
      <div class="auction-side">
        <p class="eyebrow">${live ? t('Live auction') : a.status === 'cancelled' ? t('Cancelled') : t('Ended')}</p>
        <h1 class="display-sm">${esc(a.title)}</h1>
        ${artistName ? `<p><a href="#artist/${encodeURIComponent(a.artist_id)}">${esc(artistName)}</a></p>` : ''}
        <dl class="auction-stats">
          <div>${a.high_cents != null ? `<dt>${t('Current bid')}</dt><dd>${esc(cents(a.high_cents, a.currency))}</dd>` : `<dt>${t('Starting price')}</dt><dd>${esc(cents(a.start_cents, a.currency))}</dd>`}</div>
          <div><dt>${t('Bids')}</dt><dd>${a.bids}</dd></div>
          <div><dt>${live ? t('Time left') : t('Ended')}</dt><dd>${live ? `<span data-ends="${esc(a.ends_at)}">${esc(timeLeft(a.ends_at))}</span>` : esc(new Date(a.ends_at).toLocaleDateString(locale(), { month: 'short', day: 'numeric' }))}</dd></div>
        </dl>
        <p class="muted">${esc(reserveText)}</p>
        ${action}
        <h2 class="sub-head">${t('Bid history')}</h2>
        ${a.history?.length ? `<ol class="bid-list">${a.history.map((h) => `<li${h.who === 'you' ? ' class="is-mine"' : ''}><b>${esc(cents(h.amount_cents, a.currency))}</b>
          <span>${h.who === 'you' ? t('You') : esc(t('Bidder {n}', { n: h.who.replace('Bidder ', '') }))}</span>
          <small class="muted">${esc(new Date(h.at).toLocaleString(locale(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</small></li>`).join('')}</ol>`
          : `<p class="muted">${t('No bids yet.')}</p>`}
      </div>
    </div>
  </div>`;
}

/** Start an auction. ctx: { works: [{ id, title }], workId (preselected) } */
export function createAuctionSheet({ works, workId = '' }) {
  return `<form class="auth" id="auction-form" novalidate>
    <p class="eyebrow">${t('Test auction')}</p><h2 class="display-sm" id="modal-title">${t('Start an auction')}</h2>
    ${testNote()}
    ${works.length ? `<label class="field"><span>${t('Work')}</span><select id="auction-work">${works.map((w) => `<option value="${esc(w.id)}"${w.id === workId ? ' selected' : ''}>${esc(w.title)}</option>`).join('')}</select></label>
    <div class="field-row">
      <label class="field"><span>${t('Starting price')}</span><input id="auction-start" type="number" inputmode="decimal" min="1" step="any" placeholder="100"></label>
      <label class="field"><span>${t('Currency')}</span><input id="auction-currency" maxlength="3" value="USD" autocapitalize="characters"></label>
    </div>
    <label class="field"><span>${t('Reserve (optional, hidden from bidders)')}</span><input id="auction-reserve" type="number" inputmode="decimal" min="1" step="any"></label>
    <label class="field"><span>${t('Runs for')}</span><select id="auction-days">${[1, 3, 5, 7, 10, 14].map((d) => `<option value="${d}"${d === 7 ? ' selected' : ''}>${tn(d, '{n} day', '{n} days')}</option>`).join('')}</select></label>
    <p class="form-error" id="auction-error" role="alert" hidden></p>
    <div class="detail-actions">${PremiumButton('Start test auction', { act: 'auction-create' })}</div>
    <p class="fine">${t('Bidders see whether the reserve is met, never its amount. You can cancel only before the first bid. The winner has 48 hours to confirm; if they don’t, you can offer the work to the next bidder.')}</p>`
      : `<p class="muted">${t('Publish a work first: you can auction your own published works.')}</p>`}
  </form>`;
}
