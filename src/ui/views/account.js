// Account views: sign-in, the account card, About, and installing the app.
// Pure HTML builders (moved out of app.js); app.js passes in the state they show.

import { esc, fmt, Icon, PremiumButton, t } from '../components.js';

/** About Abremi. roles: [{ label, weight }]. */
export function aboutHTML({ roles, community }) {
  return `<div class="about">
    <p class="eyebrow">About</p><h2 class="display-md" id="modal-title">Abremi</h2>
    <p class="lede about-lede">A gallery without walls, where every work is seen on its own merit.</p>
    <p>Abremi was made for the moment a work of art stops you. Paintings, photography, sculpture, street art and digital work arrive one at a time and are given the whole screen, the way a curator would hang them in a quiet room. What moves you, you keep. What you keep shapes what others discover next.</p>
    <h3 class="sub-head">Taste with weight</h3>
    <p>Every appreciation counts, and every voice is weighed by experience: ${roles.map((r) => `${esc(r.label)} ×${r.weight}`).join(', ')}. Critics and collectors are verified before their judgement carries more weight, so the rankings reflect considered taste rather than noise.</p>
    <h3 class="sub-head">The work comes first</h3>
    <p>We fall in love with a painting before we know who painted it. So the rankings begin with works, not names, and an unknown artist’s first piece stands beside an established name on equal terms.</p>
    <h3 class="sub-head">Honest by design</h3>
    <p>${community
      ? 'Nothing on Abremi can be bought into the rankings. Every number you see comes from real members, how each score is calculated is published, and no one’s own work ever counts in their favour.'
      : 'This is a preview: the activity you see is simulated on this device. With accounts, every number comes from real members, and nothing can be bought into the rankings.'}</p>
    <p class="about-sign">Look closely. Keep what moves you. Help the right work find its audience.</p>
  </div>`;
}

/** The "install the app" card. st: pwa.status() */
export function installCardHTML(st) {
  if (!st?.available) return '';
  return `<section class="install-card">
    <img src="icons/icon-192.png" alt="" width="56" height="56" class="install-icon">
    <div><p class="eyebrow">Abremi app</p><p><b>Put Abremi on your home screen</b></p>
    <p class="muted">Full screen, one tap away, and it works offline.</p></div>
    ${PremiumButton(st.canPrompt ? 'Install' : 'How to install', { act: 'pwa-install', variant: 'secondary', icon: 'download' })}
  </section>`;
}

/** Step-by-step for iPhone and iPad, which have no install prompt. */
export function iosInstallHTML(host) {
  return `<div class="install-guide">
    <p class="eyebrow">Install Abremi</p>
    <h2 class="display-md" id="modal-title">Add it to your Home Screen</h2>
    <ol class="steps">
      <li><span class="step-icon">${Icon('share', { size: 22 })}</span><div><b>Tap Share</b><small>The square with an arrow, in Safari’s toolbar. On iPad it’s at the top.</small></div></li>
      <li><span class="step-icon">${Icon('plusSquare', { size: 22 })}</span><div><b>Choose “Add to Home Screen”</b><small>Scroll down the list if you don’t see it.</small></div></li>
      <li><span class="step-icon"><img src="icons/icon-192.png" alt="" width="26" height="26"></span><div><b>Tap Add</b><small>Abremi opens full screen, like any other app.</small></div></li>
    </ol>
    <p class="fine">Don’t see Share? Open <b>${esc(host)}</b> in Safari. Apps like Instagram use their own browser, which can’t install apps.</p>
  </div>`;
}

/**
 * The sign-in sheet: email (and an invite code while sign-ups need one), then the code from the email.
 * passwordSignIn: the review_sign_in switch (0043) — a quiet link to a password form, for the App Store review account.
 * @param {{ auth: { stage: string, email: string, invite?: string, busy: boolean, error: string }, standalone: boolean, local: number, inviteRequired: boolean, passwordSignIn?: boolean }} o
 */
export function signInHTML({ auth, standalone, local, inviteRequired, passwordSignIn = false }) {
  if (auth.stage === 'password' && passwordSignIn) {
    return `<form class="auth" id="password-form" novalidate>
      <p class="eyebrow">${t('Sign in')}</p>
      <h2 class="display-md" id="modal-title">${t('Sign in with a password')}</h2>
      <p class="muted">${t('For accounts that were given a password. Members sign in with an emailed code.')}</p>
      <label class="field"><span>${t('Email')}</span>
        <input id="auth-pw-email" type="email" autocomplete="username" inputmode="email" value="${esc(auth.email)}"></label>
      <label class="field"><span>${t('Password')}</span>
        <input id="auth-password" type="password" autocomplete="current-password"></label>
      ${auth.error ? `<p class="form-error" role="alert">${esc(t(auth.error))}</p>` : ''}
      <div class="detail-actions">
        ${PremiumButton(auth.busy ? 'Signing in…' : 'Sign in', { act: 'password-sign-in', attrs: auth.busy ? 'disabled' : '' })}
        ${PremiumButton('Use an emailed code instead', { act: 'auth-back', variant: 'ghost' })}
      </div>
      <p class="fine auth-terms">${t('By continuing, you agree to the {terms}, including zero tolerance for objectionable content and abusive members.', { terms: `<a href="/terms">${t('Terms of use')}</a>` })}</p>
    </form>`;
  }
  if (auth.stage === 'link') {
    return `<div class="auth">
      <p class="eyebrow">${t('Check your inbox')}</p>
      <h2 class="display-md" id="modal-title">${t('Finish signing in')}</h2>
      <p class="muted">${t('Tap below to sign in to Abremi on this device.')}</p>
      ${auth.error ? `<p class="form-error" role="alert">${esc(t(auth.error))}</p>` : ''}
      <div class="detail-actions">${PremiumButton(auth.busy ? 'Checking…' : 'Sign in', { act: 'confirm-link', size: 'lg', attrs: auth.busy ? 'disabled' : '' })}</div>
    </div>`;
  }
  if (auth.stage === 'sent') {
    return `<div class="auth">
      <p class="eyebrow">${t('Check your inbox')}</p>
      <h2 class="display-md" id="modal-title">${t('One tap to sign in')}</h2>
      ${standalone
        ? `<p class="muted">${t('We emailed {email}. Type the code from the email below to sign in here, without leaving the app.', { email: `<b>${esc(auth.email)}</b>` })}</p>`
        : `<p class="muted">${t('We sent a sign-in link to {email}. Open it on this device and you’re in.', { email: `<b>${esc(auth.email)}</b>` })}</p>`}
      <label class="field"><span>${t('Or enter the code from the email')}</span>
        <input id="auth-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456"></label>
      ${auth.error ? `<p class="form-error" role="alert">${esc(t(auth.error))}</p>` : ''}
      <div class="detail-actions">
        ${PremiumButton(auth.busy ? 'Checking…' : 'Verify code', { act: 'verify-code', attrs: auth.busy ? 'disabled' : '' })}
        ${PremiumButton('Use a different email', { act: 'auth-back', variant: 'ghost' })}
      </div>
      <p class="fine">${t('No email after a minute? Check spam, or go back and send it again.')} ${t('Use the newest email: asking again cancels the earlier code.')}</p>
    </div>`;
  }
  return `<div class="auth">
    <p class="eyebrow">${t('Join Abremi')}</p>
    <h2 class="display-md" id="modal-title">${t('Make your taste count')}</h2>
    <p class="muted">${t('Members’ admirations, treasures, follows and battle votes shape the global rankings. Sign in with your email. There’s no password to remember.')}</p>
    <p class="fine auth-who">${t('New here? Your email creates a free account. Already a member? Use the same email to sign in.')}</p>
    <label class="field"><span>${t('Email')}</span>
      <input id="auth-email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" value="${esc(auth.email)}"></label>
    ${inviteRequired ? `<label class="field"><span>${t('Invite code (new members)')}</span>
      <input id="auth-invite" autocapitalize="characters" autocomplete="off" maxlength="10" placeholder="${t('10 characters')}" value="${esc(auth.invite || '')}"></label>
      <p class="fine">${t('Abremi is invite-only during the beta. Already a member? Leave this empty.')}</p>` : ''}
    ${auth.error ? `<p class="form-error" role="alert">${esc(t(auth.error))}</p>` : ''}
    <div class="detail-actions">${PremiumButton(auth.busy ? 'Sending…' : 'Email me a sign-in link', { act: 'send-link', size: 'lg', attrs: auth.busy ? 'disabled' : '' })}</div>
    <p class="fine auth-terms">${t('By continuing, you agree to the {terms}, including zero tolerance for objectionable content and abusive members.', { terms: `<a href="/terms">${t('Terms of use')}</a>` })}</p>
    ${local ? `<p class="fine">${local === 1 ? t('The work you admired or treasured on this device will be added to your account.') : t('The {n} works you admired or treasured on this device will be added to your account.', { n: local })}</p>` : ''}
    ${passwordSignIn ? `<p class="fine"><button class="link-quiet" data-act="auth-password">${t('Sign in with a password')}</button></p>` : ''}
  </div>`;
}

/**
 * The account card on Profile.
 * @param {{ community: boolean, me: { email?: string } | null, members: number, publicLeaderboards: boolean, isAdmin: boolean, safety?: boolean }} o
 */
export function accountCardHTML({ community, me, members, publicLeaderboards, isAdmin, safety = false }) {
  if (!community) {
    return `<section class="account-card"><div><p class="eyebrow">Demo mode</p><p class="muted">Everything you do is saved on this device only.</p></div></section>`;
  }
  if (!me) {
    return `<section class="account-card is-invite">
      <div><p class="eyebrow">${t('Community')}</p><h3 class="display-sm">${t('Make your taste count')}</h3>
      <p class="muted">${members ? t('Sign in so your admirations, treasures, follows and battle votes count in the global rankings, alongside {n} members.', { n: fmt(members) }) : t('Sign in so your admirations, treasures, follows and battle votes count in the global rankings.')}</p></div>
      ${PremiumButton('Sign in with email', { act: 'sign-in', size: 'lg' })}
    </section>`;
  }
  return `<section class="account-card">
    <div><p class="eyebrow">Signed in</p><p><b>${esc(me.email || 'Member')}</b></p>
    <p class="muted">Synced with the community${members ? ` · ${fmt(members)} member${members === 1 ? '' : 's'}` : ''}</p></div>
    <div class="account-actions">
      <label class="check"><input type="checkbox" id="public-leaderboards" ${publicLeaderboards ? 'checked' : ''}> Appear on member leaderboards</label>
      ${isAdmin ? '<a class="btn btn-secondary" href="#admin"><span>Review applications</span></a>' : ''}
      ${PremiumButton('Sign out', { act: 'sign-out', variant: 'secondary' })}
    </div>
    ${safety ? `<p class="account-links"><button class="link-quiet" data-act="blocked-members">${t('Blocked members')}</button>
      <button class="link-quiet is-danger" data-act="delete-account">${t('Delete account')}</button></p>` : ''}
  </section>`;
}
