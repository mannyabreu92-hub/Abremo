// "How rankings work": the published formulas and integrity rules (community mode).
// Keep in step with supabase/migrations/0007_ranking_integrity.sql and src/core/scoring.js.

import { esc, t } from '../components.js';
import { ROLES, SAVE_MULTIPLIER } from '../../core/scoring.js';
import { kFactor, LOSS_FACTOR } from '../../core/elo.js';

export function howRankedSheet({ originals = false } = {}) {
  const weights = ROLES.map((r) => `${esc(t(r.label))} ×${r.weight}`).join(' · ');
  const score = (title, body) => `<div class="how-item"><h3>${title}</h3><p>${body}</p></div>`;
  return `<div class="how-ranked">
    <p class="eyebrow">${t('Transparency')}</p>
    <h2 class="display-md" id="modal-title">${t('How rankings work')}</h2>
    <p class="muted">${t('Abremi keeps five separate scores. They are calculated on the server from members’ real activity, are never combined into one number, and no payment or plan changes any of them.')}</p>
    <div class="how-list">
      ${score(t('Artwork popularity'), t('Every admiration counts by who gave it ({weights}); a treasure counts ×{x}; each critic review adds 2 points per star. <b>All Time</b> uses every admiration; <b>Trending This Week</b> halves an admiration’s value for every 7 days since it was given.', { weights, x: SAVE_MULTIPLIER }))}
      ${score(t('Artist reputation'), t('The popularity of all the artist’s works, plus their followers, each counted by role.'))}
      ${score(t('Critic credibility'), t('The share of a work’s or artist’s popularity that comes from verified critics and collectors, and the critic reviews behind it.'))}
      ${score(t('Collector interest'), t('Admirations and treasures from verified collectors only. Shown as Collectors’ Picks.'))}
      ${score(t('Battle performance'), t('Art Battle ratings (Elo). Only works that have actually battled are listed.'))}
    </div>
    <h3 class="how-sub">${t('What never counts')}</h3>
    <ul class="how-rules">
      <li>${t('Admirations, treasures, reviews or battle votes on your own work, and following yourself.')}</li>
      <li>${t('More than one admiration or treasure per member per work (you can change it, not repeat it).')}</li>
      <li>${t('Activity beyond 600 admirations and treasures, or 200 follows, an hour.')}</li>
      <li>${t('Bursts a moderator confirmed as coordinated: when a work gets 10 or more admirations in an hour and most come from accounts under 3 days old, a moderator reviews it. If confirmed, those admirations stop counting (they’re never deleted), and the decision is recorded.')}</li>
      <li>${originals ? t('Demo numbers on Abremi Originals: the studio’s works start at zero like everyone else.') : t('The sample catalog’s demo numbers: sample works start at zero like everyone else.')}</li>
    </ul>
    <p class="fine">${t('Verified sales will be a separate score when they arrive; an artist marking a work “sold” changes no ranking.')}</p>
    <button class="link-arrow" data-act="how-fair">${t('How fair voting works')}</button>
  </div>`;
}

// "How fair voting works": Art Battles and competitions. Every line here is enforced on the server:
// cast_battle_vote (0001_community.sql) and the competition rules (0008). Keep them in step.
export function fairVotingSheet() {
  const steps = ROLES.map((r) => `${esc(t(r.label))} ${kFactor(r.id)}`).join(' · ');
  const item = (title, body) => `<div class="how-item"><h3>${title}</h3><p>${body}</p></div>`;
  return `<div class="how-ranked fair-voting">
    <p class="eyebrow">${t('Transparency')}</p>
    <h2 class="display-md" id="modal-title">${t('How fair voting works')}</h2>
    <p class="muted">${t('Every vote is checked and counted on the server, never in your browser. No payment or plan changes any vote or rating.')}</p>
    <div class="how-list">
      ${item(t('Art Battles'), t('Each work has a rating, like chess players. When you pick a winner, it gains points and the other work loses {pct}% as much. Beating a higher-rated work earns more; beating a lower-rated one earns less.', { pct: LOSS_FACTOR * 100 }))}
      ${item(t('How far one vote moves'), t('The most a single vote can move a rating, by the voter’s verified role: {steps}.', { steps }))}
      ${item(t('Competitions'), t('One entry per artist and one vote per member, and every role counts the same. Voting needs an account at least 3 days old that has given 5 admirations. You can change your vote until the competition closes.'))}
      ${item(t('Results'), t('Vote totals stay hidden until a competition closes, so early numbers can’t sway anyone. The server closes it on time and publishes the totals; tied works share the place.'))}
    </div>
    <h3 class="how-sub">${t('What never counts')}</h3>
    <ul class="how-rules">
      <li>${t('Votes from visitors who aren’t signed in.')}</li>
      <li>${t('Voting for your own work. Two works by the same artist never face each other.')}</li>
      <li>${t('More than one battle vote a second, or judging the same pair again within 10 minutes.')}</li>
    </ul>
    <button class="link-arrow" data-act="how-ranked">${t('How rankings work')}</button>
  </div>`;
}
