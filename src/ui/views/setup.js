// "Make your profile": shown once after a new member's first sign-in, while the feature switch
// signup_profile is on (migration 0029). Name, country, and Fan or Artist; nothing else.
import { esc, PremiumButton, t } from '../components.js';
import { regionName } from '../i18n.js';
import { ALL_COUNTRY_CODES } from '../../core/countries.js';

export function profileSetupSheet({ name = '', country = 'US', role = 'fan', error = '', busy = false }) {
  const countries = ALL_COUNTRY_CODES.map((c) => [c, regionName(c, c)]).sort((a, b) => a[1].localeCompare(b[1]));
  const choice = (v, label, blurb) => `<label class="role-card intent-card"><input type="radio" name="setup-role" value="${v}"${role === v ? ' checked' : ''}><b>${label}</b><small>${blurb}</small></label>`;
  return `<form class="auth profile-setup" id="profile-setup" novalidate>
    <p class="eyebrow">${t('Welcome to Abremi')}</p>
    <h2 class="display-sm" id="modal-title">${t('Make your profile')}</h2>
    <p class="muted">${t('Three quick things so people know who you are. You can change them any time on your profile.')}</p>
    <label class="field"><span>${t('Your name')}</span><input id="setup-name" maxlength="40" autocomplete="name" value="${esc(name)}" placeholder="${esc(t('The name people will see'))}"></label>
    <label class="field"><span>${t('Country')}</span><select id="setup-country">${countries.map(([c, n]) => `<option value="${c}"${c === country ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <fieldset class="intent">
      <legend>${t('I’m here as')}</legend>
      <div class="intent-grid">
        ${choice('fan', t('Fan'), t('Discover, admire and treasure art.'))}
        ${choice('artist', t('Artist'), t('Publish your work and build your artist page.'))}
      </div>
    </fieldset>
    <p class="fine">${t('Critics and collectors apply for verification later, from your profile.')}</p>
    <p class="form-error" id="setup-error" role="alert"${error ? '' : ' hidden'}>${esc(error)}</p>
    <div class="detail-actions">
      ${PremiumButton(busy ? t('Saving…') : t('Save my profile'), { act: 'setup-save', attrs: busy ? 'disabled' : '' })}
      ${PremiumButton(t('Skip for now'), { act: 'setup-skip', variant: 'ghost' })}
    </div>
  </form>`;
}
