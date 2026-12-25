// Discovery loop and Taste Map (feature switches discovery_loop and taste_map; migration 0030).
// The artwork is the protagonist: two works, side by side, and a quiet record of what you chose.
import { esc, Icon, PremiumButton, ArtImage, EmptyState, t } from '../components.js';
import { tn } from '../i18n.js';
import { MIN_CHOICES } from '../../core/taste-map.js';

const LABELS = { Medium: () => t('Medium'), Movement: () => t('Movement') };

export function pickCardHTML(w, { artist, reaction, following }) {
  return `<figure class="taste-card">
    <button class="taste-pick" data-act="taste-pick" data-v="${esc(w.id)}" aria-label="${esc(t('Choose {title}', { title: w.title }))}">
      <span class="taste-frame">${ArtImage(w, { eager: true })}</span>
    </button>
    <figcaption class="wall-label">
      <b>${esc(w.title)}</b>
      <span>${esc(artist?.name || '')}${w.year ? `, ${esc(w.year)}` : ''}</span>
      <small>${esc(t(w.style))} · ${esc(w.original ? t(w.medium) : w.medium || '')}${w.original ? ` · <i class="taste-sample">${t('Abremi Original')}</i>` : w.sample ? ` · <i class="taste-sample">${t('Sample work')}</i>` : ''}</small>
      <span class="taste-card-actions">
        <button class="btn btn-icon${reaction === 'super' ? ' is-on' : ''}" data-act="react" data-v="super" data-id="${esc(w.id)}" aria-label="${esc(t('Treasure'))}">${Icon('bookmark', { size: 16 })}</button>
        ${artist && !artist.sample ? `<button class="link-arrow" data-act="follow" data-id="${esc(artist.id)}">${following ? t('Following') : t('Follow artist')}</button>` : ''}
        <button class="link-arrow" data-act="artwork" data-id="${esc(w.id)}">${t('View work')} ${Icon('arrow', { size: 14 })}</button>
      </span>
    </figcaption>
  </figure>`;
}

/** The Taste Map, or the honest "still learning" state before there's enough to say anything. */
export function tasteMapHTML(map, { shared = false } = {}) {
  if (!map.ready) {
    return `<div class="taste-learning">
      <p class="eyebrow">${t('Taste Map')}</p>
      <h2 class="display-sm">${t('Still learning')}</h2>
      <p class="muted">${t('{n} of {min} picks so far. Your Taste Map appears after {min} picks, and only says what your picks show.', { n: map.total, min: MIN_CHOICES })}</p>
      <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${MIN_CHOICES}" aria-valuenow="${Math.min(map.total, MIN_CHOICES)}"><i style="width:${Math.min(100, (map.total / MIN_CHOICES) * 100)}%"></i></div>
    </div>`;
  }
  return `<div class="taste-map">
    <p class="eyebrow">${t('Taste Map')} · ${tn(map.total, '{n} pick', '{n} picks')}</p>
    <h2 class="display-sm">${shared ? t('What they lean toward, so far') : t('What you lean toward, so far')}</h2>
    <p class="muted">${t('An early read of your picks, not a verdict. It changes as you keep choosing.')}</p>
    ${map.dims.length ? map.dims.map((d) => `<section class="taste-dim">
      <h3 class="sub-head">${(LABELS[d.label] || (() => esc(d.label)))()}</h3>
      <ol class="taste-rows">${d.rows.map((r) => `<li><b>${esc(t(r.value))}</b>
        <span class="meter"><i style="width:${Math.round((r.chosen / r.shown) * 100)}%"></i></span>
        <small>${t('Chosen {chosen} of {shown} times it was offered', { chosen: r.chosen, shown: r.shown })}</small></li>`).join('')}</ol>
    </section>`).join('') : `<p class="muted">${t('Your picks so far were between works of the same medium and movement, so there’s nothing to compare yet.')}</p>`}
    <p class="fine">${t('Based on medium and movement, the only details every work has today. Colour, subject and mood aren’t tagged yet, so they aren’t guessed.')}</p>
  </div>`;
}

/** "Your eye, so far": one true sentence from the member's last picks, with the counts (switch
 * taste_voice). `voice.label` is the medium or movement name, already readable. */
export function voiceCardHTML(voice, { signedIn, testing }) {
  if (!voice) return '';
  const value = `<b>${esc(t(voice.label))}</b>`;
  const line = voice.kind === 'shift'
    ? t('{value}: chosen {now} times in your last 10 picks, up from {before} in the 10 before.', { value, now: voice.won, before: voice.before })
    : voice.kind === 'pull'
      ? t('{value}: you chose it {won} of the {offered} times it was offered in your last 10 picks.', { value, won: voice.won, offered: voice.offered })
      : t('{value}: you passed on it all {offered} times it was offered in your last 10 picks.', { value, offered: voice.offered });
  return `<aside class="taste-voice" aria-live="polite">
    <button class="taste-voice-close" data-act="taste-voice-close" aria-label="${esc(t('Close'))}">${Icon('x', { size: 16 })}</button>
    <p class="eyebrow">${t('Your eye, so far')}</p>
    <p class="taste-voice-line">${line}</p>
    ${testing ? `<p class="muted">${t('The next pair is a test: one is {value}, one isn’t.', { value: esc(t(voice.label)) })}</p>` : ''}
    ${signedIn ? '' : `<p class="taste-voice-keep">${PremiumButton(t('Keep your Taste Map'), { act: 'sign-in', variant: 'secondary', size: 'sm' })}</p>`}
  </aside>`;
}

export function tastePage({ pair, cards, map, showMap, signedIn, guestCount, picks, share, busy, voice = null, testing = false }) {
  return `<div class="shell taste">
    <header class="page-head">
      <p class="eyebrow">${t('Discovery')}</p>
      <h1 class="display-lg">${t('Which one speaks to you?')}</h1>
      <p class="muted">${t('Pick one. Each pick teaches your Taste Map. Your picks are yours alone: they never change rankings, battles or the Index.')}</p>
    </header>
    ${voiceCardHTML(voice, { signedIn, testing })}
    ${pair ? `<div class="taste-pair${busy ? ' is-leaving' : ''}" aria-live="polite">
        ${cards[0]}
        <span class="taste-or" aria-hidden="true">${t('or')}</span>
        ${cards[1]}
      </div>
      <div class="taste-skip">${PremiumButton(t('Skip this pair'), { act: 'taste-skip', variant: 'ghost', size: 'sm' })}</div>`
      : EmptyState({ icon: 'grid', title: t('Nothing to compare yet'), body: t('There need to be at least two works to choose between.') })}
    ${signedIn ? '' : `<p class="taste-guest muted">${guestCount ? t('{n} picks kept on this device.', { n: guestCount }) + ' ' : ''}${t('You’re choosing as a guest. Sign in to keep your picks and your Taste Map.')}
      <button class="link-arrow" data-act="sign-in">${t('Sign in')}</button></p>`}
    ${showMap ? `<section class="section section-tight taste-map-section" id="taste-map">${tasteMapHTML(map)}
      ${picks.length ? `<details class="disclosure taste-history"><summary>${t('Your picks')} (${picks.length}) ${Icon('chevron', { size: 16 })}</summary>
        <ul class="taste-history-list">${picks.slice(0, 50).map((p) => `<li><span>${t('{winner} over {loser}', { winner: esc(p.winnerTitle), loser: esc(p.loserTitle) })}</span>
          <button class="link" data-act="taste-remove" data-id="${esc(p.id)}" aria-label="${esc(t('Remove this pick'))}">${Icon('x', { size: 14 })} ${t('Remove')}</button></li>`).join('')}</ul>
        ${PremiumButton(t('Reset my Taste Map'), { act: 'taste-reset', variant: 'ghost', size: 'sm', attrs: 'data-danger' })}</details>` : ''}
      ${signedIn ? `<div class="taste-share">
        <label class="check"><input type="checkbox" data-act="taste-share"${share ? ' checked' : ''}> ${t('Let people with the link see my Taste Map')}</label>
        ${share ? `<p class="fine">${t('Anyone with this link sees your name and the picks behind your Taste Map. Untick to turn the link off.')}</p>
          <div class="taste-share-link"><input readonly id="taste-share-url" value="${esc(share)}">${PremiumButton(t('Copy link'), { act: 'taste-share-copy', variant: 'secondary', size: 'sm' })}</div>`
          : `<p class="fine">${t('Off by default. Only you see your Taste Map.')}</p>`}
      </div>` : ''}
    </section>` : ''}
  </div>`;
}

export function sharedTastePage({ name, map }) {
  return `<div class="shell taste">
    <header class="page-head"><p class="eyebrow">${t('Taste Map')}</p><h1 class="display-lg">${esc(name)}</h1>
      <p class="muted">${t('Shared by {name}. Built only from their picks on Abremi.', { name: esc(name) })}</p></header>
    <section class="section section-tight">${tasteMapHTML(map, { shared: true })}</section>
    <p><a class="btn btn-primary" href="#taste">${t('Find your own taste')}</a></p>
  </div>`;
}

export function sharedTasteMissing() {
  return `<div class="shell taste">${EmptyState({ icon: 'lock', title: t('This Taste Map isn’t shared'), body: t('The link was turned off, or it was never shared.'), action: `<a class="btn btn-primary" href="#taste">${t('Find your own taste')}</a>` })}</div>`;
}
