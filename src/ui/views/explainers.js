// "How rankings work": the published formulas and integrity rules (community mode).
// Keep in step with supabase/migrations/0007_ranking_integrity.sql and src/core/scoring.js.

import { esc, t } from '../components.js';
import { ROLES, SAVE_MULTIPLIER } from '../../core/scoring.js';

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
  </div>`;
}
