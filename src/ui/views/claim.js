// Claim your page (switch featured_claim) and the reputation card (switch artist_reputation), migration 0060.
//  - An artist from the book can claim their Featured page. A moderator approves every claim by hand.
//    Approval links the book page to the member's Abremi artist page; it changes no role and lists nothing
//    for sale. The book's critique stays on the book page.
//  - The reputation card on member artist pages shows real counts only. Small numbers are hidden by the
//    server (under 10 admirations or treasures, under 25 followers), never padded. No score, no ranking.
// Pure HTML builders; app.js loads the data and wires the actions. Admin text is English, like the rest of #admin.

import { esc, Icon, PremiumButton } from '../components.js';
import { t } from '../i18n.js';
import { memberSince } from './member.js';

export const CLAIM_MIN = 20;
export const CLAIM_MAX = 1000;

/**
 * The claim box on a book artist's page. Empty when the switch is off.
 * @param {{ on: boolean, slug: string, name: string, claimed?: { slug: string, artist_id: string | null },
 *   mine?: { status: string, decision_note?: string | null, id: string }, myPage?: string | null }} s
 *   claimed: this page's public claim; mine: the viewer's latest claim for this page; myPage: the page the viewer already owns.
 */
export function claimBoxHTML({ on, slug, name, claimed, mine, myPage = null }) {
  if (!on) return '';
  const box = (body) => `<aside class="claim-box panel" data-claim="${esc(slug)}">${body}</aside>`;
  if (claimed) {
    if (myPage === slug) {
      return box(`<p class="eyebrow">${t('Your page')}</p><h2 class="sub-head">${t('This page is yours')}</h2>
        ${claimed.artist_id ? `<p><a class="btn btn-primary" href="#artist/${encodeURIComponent(claimed.artist_id)}">${Icon('arrow', { size: 16 })}<span>${t('Your artist page')}</span></a></p>`
          : `<p class="muted">${t('Post your first work and your artist page will appear here.')}</p>${PremiumButton('Post your art', { act: 'post-art', icon: 'plus' })}`}`);
    }
    return box(claimed.artist_id
      ? `<p class="claim-joined">${Icon('check', { size: 16 })} ${esc(t('{name} is on Abremi.', { name }))}</p>
        <p><a class="link-arrow" href="#artist/${encodeURIComponent(claimed.artist_id)}">${t('See their works')} ${Icon('arrow', { size: 14 })}</a></p>`
      : `<p class="claim-joined">${Icon('check', { size: 16 })} ${esc(t('{name} has joined Abremi.', { name }))}</p>`);
  }
  if (myPage) return ''; // they already own another page
  if (mine?.status === 'pending') {
    return box(`<p class="eyebrow">${t('Claim your page')}</p><h2 class="sub-head">${t('Your claim is being reviewed')}</h2>
      <p class="muted">${t('A moderator checks every claim by hand. The answer will show here.')}</p>
      <button class="link-quiet" data-act="claim-withdraw" data-id="${esc(mine.id)}">${t('Withdraw my claim')}</button>`);
  }
  const again = mine?.status === 'rejected';
  return box(`<p class="eyebrow">${t('Are you {name}?', { name: esc(name) })}</p>
    ${again ? `<p class="muted claim-rejected">${t('Your last claim wasn’t approved.')}${mine.decision_note ? ` <q>${esc(mine.decision_note)}</q>` : ''}</p>` : ''}
    <p class="muted">${t('Claim this page to join Abremi as an artist: post your works, and your artist page links back here.')}</p>
    ${PremiumButton(again ? 'Claim again' : 'Claim your page', { act: 'claim-open', variant: again ? 'secondary' : 'primary', attrs: `data-id="${esc(slug)}"` })}`);
}

/** The claim form (a sheet). */
export function claimFormHTML({ slug, name, busy = false }) {
  return `<form class="sheet-form claim-form" id="claim-form" onsubmit="return false">
    <p class="eyebrow">${t('Claim your page')}</p>
    <h2 class="display-sm">${esc(name)}</h2>
    <p class="muted">${t('Tell us how we can check it’s really you: your Instagram or website, where you exhibit, or anything that shows these are your works. A moderator reads every claim.')}</p>
    <label class="field"><span>${t('How we can check it’s you')}</span>
      <textarea id="claim-statement" rows="5" minlength="${CLAIM_MIN}" maxlength="${CLAIM_MAX}"></textarea></label>
    <fieldset class="field claim-links"><legend>${t('Links (optional, up to 3)')}</legend>
      ${[1, 2, 3].map((i) => `<input id="claim-link-${i}" type="url" inputmode="url" placeholder="https://" maxlength="300" autocomplete="url">`).join('')}</fieldset>
    <label class="check"><input type="checkbox" id="claim-honest"> ${esc(t('I am {name}, and everything here is true.', { name }))}</label>
    <p class="fine">${t('Once approved, this page links to your Abremi artist page and the book’s critique stays here. Nothing is put up for sale: you choose what to post and whether to price it.')}</p>
    <p class="form-error" id="claim-error" role="alert" hidden></p>
    ${PremiumButton('Send my claim', { act: 'claim-submit', attrs: `data-id="${esc(slug)}"${busy ? ' disabled' : ''}` })}
  </form>`;
}

/** Checks the form before sending. Returns the (translated) problem, or ''. */
export function claimProblem({ statement, links, honest }) {
  const s = String(statement || '').trim();
  if (s.length < CLAIM_MIN) return t('Tell us a little more so we can check it’s you');
  if (s.length > CLAIM_MAX) return t('Keep it under 1,000 characters');
  if (links.some((l) => !/^https:\/\/[^\s<>"]+$/.test(l) || l.length < 12 || l.length > 300)) return t('Links must start with https://');
  if (!honest) return t('Please confirm that everything is true.');
  return '';
}

/**
 * The reputation card. rep: what artist_reputation() returned (null = switch off or not a member artist).
 * @param {{ member_since?: string, works: number, admirations: number | null, treasures: number | null, followers: number | null, featured_slug?: string | null } | null} rep
 * @param {{ id: string, bookTitle: string, fmt: (n: number) => string }} ctx
 */
export function reputationCardHTML(rep, { id, bookTitle, fmt }) {
  if (!rep) return '';
  const items = [
    [rep.works === 1 ? t('Work published') : t('Works published'), rep.works],
    [t('Admirations received'), rep.admirations],
    [t('Treasures received'), rep.treasures],
    [t('Followers'), rep.followers],
  ].filter(([, n]) => n != null);
  const thin = rep.admirations == null && rep.treasures == null && rep.followers == null;
  return `<section class="reputation-card panel" aria-labelledby="rep-head-${esc(id)}">
    <header class="reputation-head"><h2 class="eyebrow" id="rep-head-${esc(id)}">${t('Reputation')}</h2>
      ${rep.member_since ? `<span class="muted">${esc(memberSince(rep.member_since))}</span>` : ''}</header>
    <dl class="stat-row reputation-stats">${items.map(([label, n]) => `<div><dt>${label}</dt><dd>${fmt(Number(n))}</dd></div>`).join('')}</dl>
    ${thin ? `<p class="reputation-new"><span class="tag">${t('New to Abremi')}</span> <span class="muted">${t('Admirations, treasures and followers show here once there are enough to count.')}</span></p>` : ''}
    ${rep.featured_slug ? `<p><a class="link-arrow" href="#featured/${encodeURIComponent(rep.featured_slug)}">${esc(t('Featured in {book}: read the critique', { book: bookTitle }))} ${Icon('arrow', { size: 14 })}</a></p>` : ''}
    <p class="reputation-foot"><button class="link-arrow" data-act="artist-qr" data-id="${esc(id)}">${Icon('scan', { size: 14 })} ${t('QR code for this page')}</button>
      <small class="fine">${t('Real activity only. It doesn’t affect rankings.')}</small></p>
  </section>`;
}

/** The QR sheet. svg: the QR code as SVG markup (built from a fixed abremi.app link, never user text). */
export function qrSheetHTML({ name, url, svg, file }) {
  return `<div class="sheet-form qr-sheet">
    <p class="eyebrow">${t('QR code')}</p>
    <h2 class="display-sm">${esc(name)}</h2>
    <div class="qr-code" role="img" aria-label="${esc(t('QR code for {url}', { url }))}">${svg}</div>
    <p class="muted qr-url">${esc(url)}</p>
    <p class="muted">${t('Print it for your studio wall or a show. It opens this page on Abremi.')}</p>
    <div class="detail-actions">
      <a class="btn btn-primary" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" download="${esc(file)}">${Icon('download', { size: 18 })}<span>${t('Download')}</span></a>
      ${PremiumButton('Copy link', { act: 'qr-copy', variant: 'secondary', attrs: `data-v="${esc(url)}"` })}
    </div>
  </div>`;
}

/**
 * Moderators: the claim queue (English, like the rest of #admin).
 * @param {any[]} list rows from admin_featured_claims()
 * @param {(slug: string) => string} nameOf the book artist's name for a slug
 */
export function adminClaimsHTML(list, nameOf) {
  const rows = list || [];
  const date = (s) => new Date(s).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return `<p class="muted">Artists from the book claiming their Featured page. Check it’s really them (their links, Instagram, the book) before approving. Approving links the book page to their Abremi artist page and closes other claims for the same page. It changes no role and lists nothing for sale. A reason is required to reject; the claimant sees it.</p>
    ${rows.length ? rows.map((c) => `<article class="app-card claim-card">
      <header><div><p class="eyebrow">Claims: <a href="#featured/${esc(c.featured_slug)}">${esc(nameOf(c.featured_slug))}</a> · ${esc(date(c.created_at))}</p>
        <h2 class="display-sm">${esc(c.claimant_name || 'A member')}</h2>
        <p class="muted">${esc(c.email || '')} · currently ${esc(c.claimant_role || 'fan')} · member since ${esc(new Date(c.member_since).toLocaleDateString([], { month: 'short', year: 'numeric' }))}${c.competing ? ` · <b>${c.competing} other claim${c.competing === 1 ? '' : 's'} for this page</b>` : ''}</p></div></header>
      <blockquote class="quote app-statement">${esc(c.statement)}</blockquote>
      ${c.links?.length ? `<ul class="app-links">${c.links.map((l) => /^https:\/\//.test(l) ? `<li><a href="${esc(l)}" target="_blank" rel="noopener noreferrer nofollow">${esc(l)}</a></li>` : '').join('')}</ul>` : '<p class="muted">No links provided.</p>'}
      <label class="field"><span>Note to the claimant (required to reject)</span><textarea id="claim-note-${esc(c.id)}" rows="2" maxlength="500"></textarea></label>
      <div class="detail-actions">
        <button class="btn btn-primary" data-act="admin-claim-decide" data-id="${esc(c.id)}" data-v="approve"><span>Approve claim</span></button>
        <button class="btn btn-secondary" data-act="admin-claim-decide" data-id="${esc(c.id)}" data-v="reject"><span>Reject</span></button>
      </div></article>`).join('') : '<p class="muted">No claims are waiting.</p>'}`;
}
