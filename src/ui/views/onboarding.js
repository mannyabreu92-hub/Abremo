// "Your Abremi" (switch onboarding_flow, 0061): a short welcome for brand-new visitors, shown once.
// Every step can be skipped. Picks use the app's normal actions (admire, treasure, follow), so they
// count exactly as they would anywhere else. No prices, plans, counts or testimonials.
// Pure HTML builders and helpers; app.js supplies the works and handles the actions.

import { esc, Icon, PremiumButton, AbremiSymbol, ArtImage } from '../components.js';
import { t } from '../i18n.js';

export const ONBOARD_KEY = 'abremi:onboarded';
export const ONBOARD_STEPS = 5;
export const PATHS = ['make', 'collect', 'look'];
/** Texts passed through helpers (so the translation check can find them). */
export const ONBOARD_TEXTS = ['Begin', 'Skip this step', 'Finish', 'I make art', 'Show your work and be seen', 'I collect art', 'Find work worth keeping',
  'I’m here to look', 'Just discover', 'Your room is ready', 'Your collection has begun', 'Your Abremi is ready',
  'Set up your artist page when you’re ready. Any artist can ask to be featured once their page is complete.',
  'What you treasure stays in your collection. Discover shows you more like it.',
  'Discover now starts from what you picked. Keep admiring and it keeps learning.'];

/**
 * Whether to show the welcome: only to a guest on a device that has never seen it (nor the old
 * welcome card) and who hasn't admired, treasured or followed anything. Existing members never see it.
 */
export function shouldOnboard({ enabled, signedIn, seen, welcomed, interactions = 0, follows = 0 }) {
  return Boolean(enabled) && !signedIn && !seen && !welcomed && interactions === 0 && follows === 0;
}

/**
 * Up to n works to choose from: one per style first (so the choice is broad), skipping the visitor's
 * own works and anything the caller filtered out, then the rest in the order given.
 */
export function pickWorks(works, n = 9) {
  const out = [], styles = new Set(), ids = new Set();
  for (const w of works) if (out.length < n && !styles.has(w.style)) { styles.add(w.style); ids.add(w.id); out.push(w); }
  for (const w of works) if (out.length < n && !ids.has(w.id)) { ids.add(w.id); out.push(w); }
  return out;
}

const dots = (step) => `<div class="tour-dots" aria-hidden="true">${Array.from({ length: ONBOARD_STEPS }, (_, i) => `<i class="${i === step ? 'is-on' : ''}"></i>`).join('')}</div>`;
const skip = PremiumButton('Skip', { act: 'onboard-done', variant: 'ghost' });
const next = (step, label = 'Next', extra = '') => PremiumButton(label, { act: 'onboard-step', attrs: `data-v="${step + 1}"${extra}` });

/**
 * One step. o: { step, path, works (for step 2), picked (Set of admired ids), treasured (id or ''),
 * followed (Set of artist ids), artists (artistById), signedIn }.
 */
export function onboardingSheet(o) {
  const step = Math.max(0, Math.min(o.step || 0, ONBOARD_STEPS - 1));
  const picked = o.picked || new Set();
  let body;
  if (step === 0) {
    body = `<div class="onboard-mark">${AbremiSymbol(72)}</div>
      <p class="eyebrow">${t('Welcome to Abremi')}</p>
      <h2 class="display-md" id="modal-title">${t('The next great artist could be you.')}</h2>
      <p class="lede">${t('Abremi is a room for art that grows around what you love. Take a minute to make it yours.')}</p>
      <div class="detail-actions">${next(0, 'Begin')}${skip}</div>`;
  } else if (step === 1) {
    const opt = (v, icon, label, note) => `<button class="onboard-choice${o.path === v ? ' is-on' : ''}" data-act="onboard-path" data-v="${v}" aria-pressed="${o.path === v}">
        ${Icon(icon, { size: 22 })}<span><b>${t(label)}</b><small>${t(note)}</small></span></button>`;
    body = `<p class="eyebrow">${t('Step {n} of {total}', { n: 1, total: 3 })}</p>
      <h2 class="display-md" id="modal-title">${t('What brings you here?')}</h2>
      <div class="onboard-choices" role="group" aria-label="${esc(t('What brings you here?'))}">
        ${opt('make', 'brush', 'I make art', 'Show your work and be seen')}
        ${opt('collect', 'treasure', 'I collect art', 'Find work worth keeping')}
        ${opt('look', 'compass', 'I’m here to look', 'Just discover')}
      </div>
      <p class="fine">${t('This only changes a few words in the welcome. You can do everything on Abremi either way.')}</p>
      <div class="detail-actions">${next(1)}${skip}</div>`;
  } else if (step === 2) {
    const works = o.works || [];
    body = `<p class="eyebrow">${t('Step {n} of {total}', { n: 2, total: 3 })}</p>
      <h2 class="display-md" id="modal-title">${t('Tap a few works you love')}</h2>
      <p class="muted">${t('Each one is an admiration. Your Discover page learns from them.')}</p>
      <div class="onboard-grid">${works.map((w) => `<button class="onboard-work${picked.has(w.id) ? ' is-on' : ''}" data-act="onboard-admire" data-id="${esc(w.id)}" aria-pressed="${picked.has(w.id)}"
          aria-label="${esc(t('{title} by {artist}', { title: w.title, artist: o.artists?.[w.artistId]?.name || '' }))}">
          ${ArtImage(w)}<span class="onboard-tick" aria-hidden="true">${Icon('admire', { size: 18 })}</span></button>`).join('')}</div>
      <div class="detail-actions">${next(2, picked.size ? 'Next' : 'Skip this step')}${skip}</div>`;
  } else if (step === 3) {
    const chosen = (o.works || []).filter((w) => picked.has(w.id));
    const artistIds = [...new Set(chosen.map((w) => w.artistId))].slice(0, 3);
    body = `<p class="eyebrow">${t('Step {n} of {total}', { n: 3, total: 3 })}</p>
      <h2 class="display-md" id="modal-title">${t('Keep one, follow one')}</h2>
      ${chosen.length ? `<p class="muted">${t('Treasure the work you’d keep: it goes into your collection. Follow an artist to see their new work first.')}</p>
      <div class="onboard-grid onboard-grid-sm">${chosen.map((w) => `<button class="onboard-work${o.treasured === w.id ? ' is-on' : ''}" data-act="onboard-treasure" data-id="${esc(w.id)}" aria-pressed="${o.treasured === w.id}"
          aria-label="${esc(t('Treasure {title}', { title: w.title }))}">${ArtImage(w)}<span class="onboard-tick" aria-hidden="true">${Icon('treasure', { size: 18 })}</span></button>`).join('')}</div>
      <ul class="plain-list onboard-follow">${artistIds.map((id) => {
        const a = o.artists?.[id]; if (!a) return '';
        const on = o.followed?.has(id);
        return `<li><span>${esc(a.name)}</span><button class="follow-btn${on ? ' is-on' : ''}" data-act="onboard-follow" data-id="${esc(id)}" aria-pressed="${!!on}">${on ? t('Following') : t('Follow')}</button></li>`;
      }).join('')}</ul>`
      : `<p class="muted">${t('No picks yet, and that’s fine. You’ll find works to keep and artists to follow as you go.')}</p>`}
      <div class="detail-actions">${next(3, 'Finish')}${skip}</div>`;
  } else {
    const title = o.path === 'make' ? 'Your room is ready' : o.path === 'collect' ? 'Your collection has begun' : 'Your Abremi is ready';
    const lede = o.path === 'make' ? 'Set up your artist page when you’re ready. Any artist can ask to be featured once their page is complete.'
      : o.path === 'collect' ? 'What you treasure stays in your collection. Discover shows you more like it.'
      : 'Discover now starts from what you picked. Keep admiring and it keeps learning.';
    body = `<div class="onboard-mark">${AbremiSymbol(56)}</div>
      <h2 class="display-md" id="modal-title">${t(title)}</h2>
      <p class="lede">${t(lede)}</p>
      ${o.signedIn ? '' : `<p class="fine">${t('Your picks are saved on this device. Sign in any time to keep them in your account.')}</p>`}
      <div class="detail-actions">${PremiumButton('Start discovering', { act: 'onboard-done', attrs: 'data-v="discover"' })}
        ${o.path === 'make' ? PremiumButton('Set up my artist page', { act: 'onboard-done', variant: 'secondary', attrs: 'data-v="join"' }) : ''}</div>`;
  }
  return `<div class="onboard tour" data-step="${step}">${body}${dots(step)}</div>`;
}
