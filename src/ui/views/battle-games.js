// New ways to play Art Battle (switch battle_games, off by default).
// Every game is the same vote underneath: a pick is saved exactly like a Classic vote, with the
// same maths and the same server checks. Only what you see changes:
//   * Classic: as before.
//   * Blind: no titles, names or ratings until you pick. Then we show who made them.
//   * Lightning round: 10 pairs in a row. Each pair can be picked only after a short look,
//     so speed never beats looking (and the server's one-vote-a-second limit always holds).
//   * Which would you live with?: the same pick, asked as "which would you hang at home?".
// One of the three new games is "Today's game", turning each day. Classic is always there.
import { esc, Icon, PremiumButton, t } from '../components.js';

export const GAMES = ['classic', 'blind', 'lightning', 'live'];
export const DAILY = ['blind', 'lightning', 'live'];
export const LIGHTNING_PAIRS = 10;
/** The shortest look before a Lightning pick counts. Longer than the server's 1-second vote limit. */
export const MIN_LOOK_MS = 1200;

/** The day's featured game: the same for everyone on the same local date, turning each day. */
export function todayGame(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return DAILY[((day % DAILY.length) + DAILY.length) % DAILY.length];
}

export function gameName(key) {
  return { classic: t('Classic'), blind: t('Blind'), lightning: t('Lightning round'), live: t('Which would you live with?') }[key] || t('Classic');
}

export function gameBlurb(key) {
  return {
    classic: t('Pick the work you prefer.'),
    blind: t('No names and no ratings. Just the art. You’ll see who made them after you pick.'),
    lightning: t('10 pairs in a row. Take a real look: each pair can be picked after a moment.'),
    live: t('Picture both on your wall at home. Pick the one you’d live with.'),
  }[key] || '';
}

/** The game picker under the Battles tab. */
export function gamePickerHTML(mode, today = todayGame()) {
  return `<div class="battle-games">
    <div class="seg battle-game-tabs" role="tablist" aria-label="${esc(t('Ways to play'))}">${GAMES.map((k) => `<button role="tab" aria-selected="${mode === k}" class="${mode === k ? 'is-on' : ''}" data-act="battle-game" data-v="${k}">${esc(gameName(k))}${k === today ? ` <span class="battle-today">${t('Today')}</span>` : ''}</button>`).join('')}</div>
    <p class="battle-game-blurb">${esc(gameBlurb(mode))} <span class="muted">${t('Every pick counts as a normal vote.')}</span></p>
  </div>`;
}

/** A new Lightning round. */
export function newLightning(now = Date.now()) {
  return { n: 0, total: LIGHTNING_PAIRS, started: now, readyAt: now + MIN_LOOK_MS, picks: [], done: false };
}

/** Records one pick: how long it took and whether it matched the ratings' prediction. */
export function lightningPick(round, { at = Date.now(), favourite = false } = {}) {
  if (!round || round.done || at < round.readyAt) return false;
  const from = round.picks.length ? round.picks[round.picks.length - 1].at : round.started;
  round.picks.push({ at, ms: at - from, favourite });
  round.n = round.picks.length;
  round.done = round.n >= round.total;
  return true;
}

export function lightningSummary(round) {
  const picks = round?.picks || [];
  const ms = picks.reduce((s, p) => s + p.ms, 0);
  return { picks: picks.length, seconds: Math.round(ms / 1000), average: picks.length ? Math.round(ms / picks.length / 100) / 10 : 0,
    favourites: picks.filter((p) => p.favourite).length };
}

export function lightningBarHTML(round) {
  const pct = Math.round((round.n / round.total) * 100);
  return `<div class="lightning-bar"><span>${t('Pair {n} of {total}', { n: Math.min(round.n + 1, round.total), total: round.total })}</span>
    <span class="lightning-track" aria-hidden="true"><span style="width:${pct}%"></span></span></div>`;
}

/** The end of a Lightning round. Only facts about your own picks. */
export function lightningSummaryHTML(round, { signedIn = false, demo = false } = {}) {
  const s = lightningSummary(round);
  return `<div class="lightning-done">
    <p class="eyebrow">${Icon('trophy', { size: 14 })} ${t('Lightning round')}</p>
    <h2 class="display-sm">${t('{n} picks in {s} seconds', { n: s.picks, s: s.seconds })}</h2>
    <dl class="inline-stats">
      <div><dt>${t('Seconds per pick')}</dt><dd>${s.average}</dd></div>
      <div><dt>${t('Picked the favourite')}</dt><dd>${s.favourites} / ${s.picks}</dd></div>
    </dl>
    <p class="fine">${demo ? t('Demo: votes stay on this device.') : signedIn ? t('Every pick counted as a normal vote.') : t('Sign in to make your votes count. These weren’t recorded.')}</p>
    <div class="detail-actions">${PremiumButton('Play again', { act: 'battle-game', attrs: 'data-v="lightning"' })}${PremiumButton('Back to Classic', { act: 'battle-game', variant: 'secondary', attrs: 'data-v="classic"' })}</div>
  </div>`;
}
