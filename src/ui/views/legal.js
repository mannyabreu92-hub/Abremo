// Privacy, Terms, Contact (abremi.app/privacy, /terms, /contact) and the "Page not found" view.
// Every statement here describes what the code actually does; update it when that changes.
// Pure HTML builders, translated in full (tests/i18n-keys.js).

import { esc, Icon, t } from '../components.js';
import { isNativeApp } from '../native.js';

// The iPhone app has no auctions (they are web-only while nobody can be charged), so its legal
// pages say that instead of describing them (App Review 2.2: no test or beta wording in the app).
const inApp = () => isNativeApp();

export const LEGAL_UPDATED = '16 December 2026';

/** title and paragraphs arrive translated (each is a t('…') call, so tests/i18n-keys.js finds them). */
const section = (title, paras) => `<section class="legal-section"><h2 class="display-sm">${title}</h2>${paras.map((p) => `<p>${p}</p>`).join('')}</section>`;
const page = (eyebrow, title, intro, body) => `<div class="shell legal-page">
  <header class="page-head"><p class="eyebrow">${eyebrow}</p><h1 class="display-md">${title}</h1>
    <p class="muted">${intro}</p><p class="fine">${t('Last updated: {date}', { date: LEGAL_UPDATED })}</p></header>
  <div class="legal-body">${body}</div>
  <p class="legal-foot"><a class="link-arrow" href="/contact">${t('Questions? Contact us')} ${Icon('arrow', { size: 14 })}</a></p>
</div>`;

/**
 * salesOn: the database's sales_enabled flag (app_flags), so the page says what checkout does right now.
 * safety: the account_safety switch (0042), which puts Block and Delete account in the app.
 */
export function privacyPage({ salesOn = false, safety = false } = {}) {
  return page(t('Privacy'), t('Privacy policy'), t('What Abremi stores about you, why, and for how long.'), [
    section(t('Signing in'), [
      t('You sign in with your email address. We send you a one-time sign-in link (a magic link) or code; there are no passwords.'),
      t('Your email address is used to sign you in and, only if you turn it on, to send the weekly email. It is never shown to other members.'),
    ]),
    section(t('What is stored with your account'), [
      t('Your profile (display name, country and role) and what you do on Abremi: your admirations, treasures, collections, battle and competition votes, follows, posts and comments, messages and offers you send to artists, critic reviews, practice bids in test auctions, and your alert settings.'),
      t('Artworks you publish (the image, title and details) and your posts can be seen by anyone. You choose whether each collection is private or shared.'),
      t('To give artists statistics, we count how often works and profiles are seen. Visitors who are not signed in are counted with a random key made on their device, not with their identity. These counts are deleted after 400 days. Reports of app errors are deleted after 30 days.'),
    ]),
    section(t('On your device'), [
      t('Before you sign in, what you do is kept only in this browser’s storage. When you sign in, it is added to your account.'),
    ]),
    section(t('Photos you scan'), [
      t('Photos you take or upload in Scan are analysed entirely in your browser to suggest a style and a medium. They are never uploaded to Abremi or stored by us: the photo is discarded as soon as the analysis is done.'),
      t('Images of artworks that artists publish are different: they are uploaded and stored so they can be shown, until the artist deletes the work.'),
    ]),
    section(t('Ask Abremi and the Career Coach'), [
      t('What you type into Ask Abremi or the Career Coach is sent to our AI provider (Anthropic) to write the reply. Conversations are not stored: we keep only the time, the kind of request and whether it worked, for up to 400 days.'),
    ]),
    section(t('Payments'), salesOn ? [
      t('Payments are made on Stripe’s checkout page. Abremi never sees or stores your card details. Artists receive their payouts through Stripe.'),
      t('When you buy a work, the shipping address you give Stripe is kept with the order and shown only to you and the artist, so they can ship it.'),
      inApp() ? t('Auctions are not available in the iPhone app.') : t('Auctions are in test mode: bids are practice only and no money moves.'),
    ] : [
      inApp() ? t('Sales are switched off. Abremi does not take payments and does not process any card or bank details.') : t('Sales are switched off. Abremi does not take payments and does not process any card or bank details. Auctions are in test mode: bids are practice only and no money moves.'),
    ]),
    section(t('Who helps us run Abremi'), [
      t('Supabase stores the database and images and sends sign-in emails; Vercel hosts the site; Resend sends the weekly email if you turn it on. We do not sell your data and we do not show advertising.'),
    ]),
    section(t('Your choices'), [
      t('You can change your alerts, hide yourself from the member leaderboards, and delete your works and posts at any time.'),
      safety ? t('You can delete your account yourself from the Me page: your profile and everything tied to it are deleted. To get a copy of your data, contact us.')
        : t('To get a copy of your data or have your account deleted, contact us and we will do it.'),
    ]),
  ].join(''));
}

/** salesOn and safety as in privacyPage. The buying rules are shown either way, so people can read them before sales open. */
export function termsPage({ salesOn = false, originals = false, safety = false } = {}) {
  return page(t('Terms'), t('Terms of use'), t('The rules for using Abremi, in plain words.'), [
    section(t('The rankings'), [
      t('Rankings are organic: they come only from real members’ admirations and treasures, Art Battle votes and critic reviews.'),
      t('Each admiration counts by the verified role of the member who gives it: Fan ×1, Artist ×3, Critic ×5, Collector ×9. A treasure counts twice. Critics and collectors are verified by our moderators. Your own works and moderator-excluded bursts of activity never count.'),
      t('Nobody can pay to move the rankings: plans and subscriptions are never part of them. The weekly Abremi Index is a frozen chart counted the same way. Rankings reflect the community’s taste; they are not an appraisal of an artwork’s value.'),
    ]),
    originals ? section(t('Abremi Originals'), [
      t('Abremi Originals are generative digital works made by Abremi’s own studio. They are credited to the studio, not to any person, and are sold directly by Abremi: the format (a digital file or a print) and the price are agreed with you by email. Nothing is paid in the app, and there is no commission.'),
      t('Their admirations, treasures and rankings come only from real members, counted exactly like everyone else’s.'),
    ]) : section(t('The starter catalog'), [
      t('Many works and artists you see are sample content from Abremi’s starter catalog. They are labelled as samples, they are not real people, and they are never for sale or priced. Their admirations, treasures and rankings come only from real members.'),
    ]),
    section(t('Auctions and sales'), [
      inApp() ? t('Auctions are not available in the iPhone app.') : t('Auctions are in test mode: bids are practice only, nobody is charged, winning does not create a sale, and no money moves.'),
      salesOn ? t('Inquiries and offers are messages between members. A purchase happens only when you pay with the Buy button.')
        : t('Sales are switched off: no purchases happen on Abremi at the moment. Inquiries and offers are messages between members.'),
    ]),
    section(t('Buying and refunds'), [
      ...(salesOn ? [] : [t('Sales are not open yet. When they open, these rules apply to every purchase.')]),
      t('You pay on Stripe’s checkout page. The artist receives the price minus Abremi’s 20% commission, ships the work to you and adds the tracking to your order.'),
      t('Works are final sale: there are no returns because you changed your mind.'),
      t('If a work arrives damaged or is not as described, use Report a problem on the order (Orders page) within 14 days of delivery. A moderator reviews every report and may ask you for photos.'),
      t('If your report is approved, you get a full refund, including Abremi’s commission, and the artist pays to ship the work back.'),
      t('If sales tax or VAT applies, it is shown on the checkout page before you pay. Import duties and customs fees that your country charges on delivery are not included and are paid by the buyer.'),
    ]),
    section(t('What you upload and post'), [
      t('You are responsible for what you upload and post. Only publish artwork you made or have the right to show, and keep posts, comments and messages lawful and respectful: no harassment, no impersonation, no spam.'),
      t('You keep ownership of your work. While it is published, you allow Abremi to show it on Abremi and on its share pages. Moderators may hide content that breaks these rules, and members can report it.'),
    ]),
    section(t('Zero tolerance for objectionable content and abuse'), [
      t('By signing in, you agree to these terms. Abremi has zero tolerance for objectionable content and abusive members: hateful, sexually explicit, violent, harassing or illegal content is not allowed.'),
      t('Artistic nudity is allowed in fine art, such as figure studies, classical nudes and sculpture. Pornographic or sexually explicit content is not. Anything that sexualizes minors is removed at once and reported to the authorities.'),
      t('Use Report on any artwork, post, comment or message. We act on reports within 24 hours: content that breaks these rules is removed, and so are the members who post it.'),
      t('Moderators may remove any content or suspend any account that breaks these terms, at their discretion and without notice.'),
      ...(safety ? [t('You can block any member from their page or from their posts and comments. You stop seeing each other’s posts and comments, and they can no longer message you.')] : []),
    ]),
    ...(safety ? [section(t('Deleting your account'), [
      t('You can delete your account at any time from the Me page. Your profile, works, posts and everything tied to your account are deleted. If you have an order, a live auction or bid, or a plan that is still billing, the app tells you what to finish first.'),
    ])] : []),
    section(t('Suggestions from AI'), [
      t('Ask Abremi and the Career Coach can be wrong. Check every fact before you rely on it or publish it.'),
    ]),
    section(t('Changes'), [
      t('We may update these terms as Abremi grows. The date at the top shows the latest version.'),
    ]),
  ].join(''));
}

/** email: the address from the server's settings, or null when none is set (never invented). */
export function contactPage({ email, loading, community }) {
  const how = loading
    ? '<div class="skeleton-list" aria-hidden="true"><div class="skel skel-row"></div></div>'
    : email
      ? `<p class="contact-email"><a class="btn btn-primary" href="mailto:${esc(email)}">${Icon('mail', { size: 16 })}<span>${esc(email)}</span></a></p>`
      : '';
  return `<div class="shell legal-page">
    <header class="page-head"><p class="eyebrow">${t('Contact')}</p><h1 class="display-md">${t('Contact Abremi')}</h1>
      <p class="muted">${t('Questions, press, partnerships, a problem with your account, or a request about your data: write to us.')}</p></header>
    <div class="legal-body">
      ${how}
      ${community ? `<section class="legal-section"><h2 class="display-sm">${t('Send feedback in the app')}</h2>
        <p>${t('Signed-in members can also write to the team from the app; it reaches our moderators directly.')}</p>
        <p><button class="btn btn-secondary" data-act="feedback-open"><span>${t('Send feedback')}</span></button></p></section>` : ''}
      <section class="legal-section"><h2 class="display-sm">${t('Reporting content')}</h2>
        <p>${t('To report a post, comment or message, use Report on it. Moderators review every report.')}</p></section>
    </div>
  </div>`;
}

export function notFoundPage() {
  return `<div class="shell not-found">
    <header class="page-head page-head-center"><p class="eyebrow">404</p><h1 class="display-md">${t('Page not found')}</h1>
      <p class="muted">${t('The address may be mistyped, or the page has moved.')}</p>
      <p><a class="btn btn-primary" href="/"><span>${t('Back to Home')}</span></a></p></header>
  </div>`;
}
