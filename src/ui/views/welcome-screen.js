// Welcome screen (switch welcome_screen, migration 0057): shown once after a new member's first
// sign-in. Three things to try. No money, no offers.
import { esc, Icon, t } from '../components.js';

/**
 * @param {{ name: string, done: { admire: boolean, vote: boolean, follow: boolean } }} o
 */
export function welcomeScreenHTML({ name, done }) {
  const steps = [
    ['admire', 'admire', t('Admire a work'), t('Tap Admire on any work you love. It shapes your taste and the rankings.'), '#discover'],
    ['vote', 'swords', t('Vote in a battle'), t('Two works, one choice. Pick the one you like more.'), '#battle'],
    ['follow', 'user', t('Follow an artist'), t('See their new works first.'), '#artists'],
  ];
  return `<div class="welcome-screen">
    <p class="eyebrow">${t('Welcome to Abremi')}</p>
    <h2 class="display-sm" id="modal-title">${name ? esc(t('Glad you’re here, {name}', { name })) : t('Glad you’re here')}</h2>
    <p class="muted">${t('Three easy things to try first:')}</p>
    <ol class="welcome-steps">${steps.map(([key, icon, title, body, href]) => `<li>
      <a class="welcome-step${done[key] ? ' is-done' : ''}" href="${href}" data-act="welcome-go">
        <span class="welcome-step-icon">${Icon(done[key] ? 'check' : icon, { size: 20 })}</span>
        <span class="welcome-step-text"><strong>${title}</strong><span class="muted">${body}</span></span>
        ${done[key] ? `<span class="tag">${t('Done')}</span>` : Icon('arrow', { size: 16 })}
      </a></li>`).join('')}</ol>
    <button class="btn btn-secondary welcome-close" data-act="welcome-close">${t('I’ll look around')}</button>
  </div>`;
}
