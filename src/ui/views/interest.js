// Purchase interest (feature switch purchase_interest; migration 0033). A member taps "Tell the artist
// you're interested" on a work that isn't for sale; the artist sees who in Studio and can write first.
// Nothing here takes payment. Members' emails are never shown: only display names and roles.
import { esc, PremiumButton, t } from '../components.js';
import { tn } from '../i18n.js';

const ROLE = { fan: () => t('Fan'), artist: () => t('Artist'), critic: () => t('Verified critic'), collector: () => t('Verified collector') };

/** The line under the button on an artwork, so the choice is informed. */
export function interestNoteHTML() {
  return `<p class="fine interest-note">${t('Telling the artist shares your display name with them, and they may write to you. Your email isn’t shared. You’ll also be told if the work becomes available.')}</p>`;
}

/** Studio: who is interested in which work. list: [{ artwork, title, waitlist, interested: [{ user_id, name, role, contacted }] }] */
export function interestStudioHTML(list, { thumb = (_id) => '' } = {}) {
  const rows = (list || []).filter((x) => x.interested?.length || x.waitlist);
  return `<section class="section interest-studio" aria-labelledby="interest-head">
    <h2 class="display-sm" id="interest-head">${t('Interest in your works')}</h2>
    <p class="muted">${t('Members who told you they’d like a work that isn’t for sale. Only you see this. To sell a work, mark it Available: everyone waiting is told.')}</p>
    ${list == null ? '<div class="skel skel-line"></div>' : rows.length ? `<ul class="interest-list">${rows.map((x) => `<li class="interest-work">
      <div class="interest-work-head">${thumb(x.artwork)}<span><b>${esc(x.title)}</b>
        <small>${tn(x.waitlist, '{n} person on the waitlist', '{n} people on the waitlist')}</small></span></div>
      ${x.interested.length ? `<ul class="interest-people">${x.interested.map((m) => `<li>
        <span><b>${esc(m.name)}</b> <small>${esc(ROLE[m.role]?.() || '')}</small></span>
        ${m.contacted ? `<small class="tag">${t('Written to')}</small>` : PremiumButton('Write to them', { act: 'interest-write-open', variant: 'secondary', attrs: `data-id="${esc(x.artwork)}" data-user="${esc(m.user_id)}" data-name="${esc(m.name)}"` })}
      </li>`).join('')}</ul>` : `<p class="fine">${t('Nobody has shared their name for this work yet.')}</p>`}
    </li>`).join('')}</ul>` : `<p class="fine">${t('No interest yet. When members tell you they’d like one of your works, they appear here.')}</p>`}
  </section>`;
}

/** The artist's first message to an interested member. */
export function writeInterestedSheet({ title, name }) {
  return `<form class="auth inquiry-form" id="interest-write-form" novalidate>
    <p class="eyebrow">${t('Write to an interested member')}</p>
    <h2 class="display-sm" id="modal-title">${esc(name)}</h2>
    <p class="muted">${t('About “{title}”', { title: esc(title) })}</p>
    <label class="field"><span>${t('Message')}</span><textarea id="interest-write-message" rows="5" maxlength="2000" placeholder="${t('Thank them, and say what you can offer: size, framing, shipping, price.')}"></textarea></label>
    <p class="form-error" id="interest-write-error" role="alert" hidden></p>
    <div class="detail-actions">${PremiumButton('Send', { act: 'interest-write-send' })}</div>
    <p class="fine">${t('It opens a private conversation in both your inboxes. They can reply, block or report, as in any conversation.')}</p>
  </form>`;
}

/** "What happens next" at the top of a purchase conversation. side: 'artist' | 'sender' */
export function nextStepHTML(side) {
  const steps = side === 'artist'
    ? [t('Reply here. The collector is told when you do.'), t('Share what they need: size, framing, shipping and your price.'),
      t('If you decide to sell, mark the work Available with a price. Everyone on its waitlist is told.')]
    : [t('The artist replies here, and you’re told when they do.'), t('Ask what you need to know: size, framing, shipping, price.'),
      t('Abremi doesn’t take payment in conversations. Never pay anyone outside a trusted, verified checkout, and report anyone who asks you to.')];
  return `<aside class="next-step" aria-label="${t('What happens next')}"><p class="eyebrow">${t('What happens next')}</p>
    <ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol></aside>`;
}
