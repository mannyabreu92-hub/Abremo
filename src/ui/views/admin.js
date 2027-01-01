// The moderator page (#admin): role applications, competitions, review queues, plan grants, gallery
// verification, beta tools (invites, feedback, app errors), integrity flags and the audit trail.
// Pure HTML builders, moved out of app.js; every action is checked again by the database.

import { esc, fmt, flag, Avatar, PremiumButton, EmptyState, SectionHeader } from '../components.js';
import { PALETTES } from '../../core/seed.js';
import { hashString } from '../../core/random.js';
import { PLANS } from '../../core/plans.js';
import { reviewQueuesHTML } from './careers.js';
import { reportsHTML } from './radar.js';
import { FEEDBACK_KINDS } from './membership.js';

const day = (t) => new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
const when = (t) => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const planName = (code) => PLANS.find((p) => p.code === code)?.name || code;

/**
 * @param {any} data everything loadAdmin() fetched
 * @param {{ roleLabel: (role: string) => string, competitionSection: string, contentSection?: string, planSearch?: { query: string, results: any[] | null } }} o
 */
export function adminPage(data, { roleLabel, competitionSection, contentSection = '', planSearch = { query: '', results: null } }) {
  const { queue, verified } = data;
  const stat = (n, label) => `<div><dt>${label}</dt><dd>${fmt(n)}</dd></div>`;
  return `<div class="shell admin">
    <header class="page-head page-head-row"><div><p class="eyebrow">Moderation</p><h1 class="display-lg">Applications</h1>
      <p class="muted">${queue.length} pending · ${verified.length} verified members</p></div>
      ${PremiumButton('Refresh', { act: 'admin-reload', variant: 'secondary' })}</header>
    <nav class="chip-row chip-row-wrap admin-jump" aria-label="Jump to">${[['admin-posts', 'Posts'], ['admin-movements', 'Movements'], ['admin-plans', 'Plans'], ['admin-galleries', 'Galleries'], ['admin-beta', 'Beta'], ['admin-guide', 'Guide'], ['integrity', 'Integrity']]
      .map(([id, label]) => `<a class="chip" href="#admin" data-act="admin-jump" data-v="${id}">${label}</a>`).join('')}</nav>
    ${queue.length ? queue.map((a) => `<article class="app-card">
      <header><div><p class="eyebrow">${esc(roleLabel(a.role))} · ${new Date(a.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</p>
        <h2 class="display-sm">${esc(a.applicant_name)} <span class="flag">${flag(a.applicant_country)}</span></h2>
        <p class="muted">${esc(a.email || '')} · currently ${esc(a.applicant_role)} · member since ${new Date(a.member_since).toLocaleDateString([], { month: 'short', year: 'numeric' })}${a.previous_declines ? ` · ${a.previous_declines} earlier decline${a.previous_declines === 1 ? '' : 's'}` : ''}</p></div></header>
      <blockquote class="quote app-statement">${esc(a.statement)}</blockquote>
      ${a.links?.length ? `<ul class="app-links">${a.links.map((l) => /^https:\/\//.test(l) ? `<li><a href="${esc(l)}" target="_blank" rel="noopener noreferrer nofollow">${esc(l)}</a></li>` : '').join('')}</ul>` : '<p class="muted">No links provided.</p>'}
      <dl class="stat-row app-stats">${stat(a.influence_added, 'Influence added')}${stat(a.likes, 'Admirations')}${stat(a.saves, 'Treasures')}${stat(a.reviews, 'Reviews')}</dl>
      <label class="field"><span>Note to the applicant (optional)</span><textarea id="note-${a.id}" rows="2" maxlength="500"></textarea></label>
      <div class="detail-actions">
        ${PremiumButton(`Approve as ${roleLabel(a.role)}`, { act: 'admin-decide', attrs: `data-id="${a.id}" data-v="approve"` })}
        ${PremiumButton('Decline', { act: 'admin-decide', variant: 'secondary', attrs: `data-id="${a.id}" data-v="decline"` })}
      </div></article>`).join('') : EmptyState({ icon: 'check', title: 'All caught up', body: 'No applications are waiting.' })}
    <section class="section section-tight">${SectionHeader({ eyebrow: 'Verified', title: 'Critics & collectors' })}
      ${verified.length ? `<ol class="rank-list">${verified.map((v) => `<li><div class="rank-row">${Avatar({ name: v.name, palette: hashString(v.name) % PALETTES.length }, 'md')}
        <span class="rank-text"><b>${esc(v.name)} <span class="flag">${flag(v.country)}</span></b><small>${esc(roleLabel(v.role))} · ${esc(v.email || '')}${v.approved_at ? ` · since ${new Date(v.approved_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}</small></span>
        ${PremiumButton('Remove role', { act: 'admin-revoke', variant: 'ghost', attrs: `data-id="${v.user_id}" data-name="${esc(v.name)}" data-danger` })}</div></li>`).join('')}</ol>` : '<p class="muted">Nobody yet.</p>'}
    </section>
    ${contentSection}
    ${competitionSection}
    ${reviewQueuesHTML({ exhibitions: data.exQueue || [], opportunities: data.oppQueue || [] })}
    ${galleriesHTML(data.galleries || [])}
    ${plansAdminHTML(data.holders || [], planSearch)}
    ${betaHTML(data.invites, data.feedback || [], data.errors || [])}
    ${featureSwitchesHTML(data.features)}
    ${disputesHTML(data.disputes || [])}
    ${guideMetricsHTML(data.guide)}
    <section class="section section-tight" id="admin-index">${SectionHeader({ eyebrow: 'The Abremi Index', title: 'Weekly chart' })}
      <p class="muted">Published automatically every Monday. Publish this week’s chart now (for example after excluding a burst of activity); it’s recorded in the audit log.</p>
      ${PremiumButton('Publish this week’s Index now', { act: 'index-publish', variant: 'secondary' })}</section>
    ${reportsHTML(data.reports || [])}
    ${integrityHTML(data.flags || [])}
    ${auditHTML(data.audit || [])}
  </div>`;
}

/** Gallery applications waiting for verification. */
export function galleriesHTML(queue) {
  return `<section class="section section-tight" id="admin-galleries">${SectionHeader({ eyebrow: 'Gallery accounts', title: 'Galleries to verify' })}
    ${queue.length ? queue.map((g) => `<article class="app-card">
      <p class="eyebrow">${esc(g.city)} · ${flag(g.country)} · applied ${esc(day(g.created_at))} by ${esc(g.member || 'a member')}</p>
      <h3 class="display-sm">${esc(g.name)}</h3>
      <p><a href="${esc(g.website)}" target="_blank" rel="noopener noreferrer nofollow">${esc(g.website)}</a></p>
      ${g.bio ? `<p class="muted">${esc(g.bio)}</p>` : ''}
      <label class="field"><span>Note (sent to the applicant, recorded)</span><input id="gal-note-${esc(g.id)}" maxlength="500"></label>
      <div class="detail-actions">
        ${PremiumButton('Verify gallery', { act: 'gallery-review', attrs: `data-id="${esc(g.id)}" data-v="verify"` })}
        ${PremiumButton('Decline', { act: 'gallery-review', variant: 'secondary', attrs: `data-id="${esc(g.id)}" data-v="decline"` })}
      </div></article>`).join('') : '<p class="muted">No gallery applications waiting.</p>'}
    <p class="fine">Check that the website belongs to a real gallery and that the applicant can speak for it.</p>
  </section>`;
}

/** Grant a plan for a fixed period (beta testers, partners), and see who has one. */
export function plansAdminHTML(holders, { query, results }) {
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const inMonth = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const yearOut = new Date(Date.now() + 366 * 864e5).toISOString().slice(0, 10);
  return `<section class="section section-tight" id="admin-plans">${SectionHeader({ eyebrow: 'Plans', title: 'Grant a plan' })}
    <p class="muted">While payments are off, plans are granted here for a fixed period. Every grant is recorded and the member is told.</p>
    <div class="search-row"><label class="field"><span>Find a member by display or artist name</span><input id="plan-search" value="${esc(query)}" minlength="2" maxlength="60"></label>
      ${PremiumButton('Search', { act: 'plan-search', variant: 'secondary' })}</div>
    ${results ? (results.length ? `<ul class="grant-list">${results.map((m) => `<li class="grant-row">
        <span class="rank-text"><b>${esc(m.name)} <span class="flag">${flag(m.country)}</span></b><small>${esc(m.role)}${m.artist_id ? ' · artist' : ''}${m.verified_gallery ? ' · verified gallery' : ''} · now ${esc(planName(m.plan))}</small></span>
        <select id="grant-plan-${esc(m.id)}" aria-label="Plan">${PLANS.filter((p) => p.code !== 'free' && (p.code !== 'gallery' || m.verified_gallery)).map((p) => `<option value="${p.code}">${esc(p.name)}</option>`).join('')}</select>
        <input id="grant-until-${esc(m.id)}" type="date" min="${tomorrow}" max="${yearOut}" value="${inMonth}" aria-label="Until">
        <input id="grant-note-${esc(m.id)}" maxlength="300" placeholder="Note (e.g. beta tester)" aria-label="Note">
        ${PremiumButton('Grant', { act: 'plan-grant', attrs: `data-id="${esc(m.id)}"` })}</li>`).join('')}</ul>` : '<p class="muted">No members match.</p>') : ''}
    <h3 class="sub-head">Current plans</h3>
    ${holders.length ? `<ul class="grant-list">${holders.map((h) => `<li class="grant-row"><span class="rank-text"><b>${esc(h.name)}</b>
        <small>${esc(planName(h.plan))} · ${h.source === 'grant' ? 'granted' : 'paid'}${h.ends_at ? ` · until ${esc(day(h.ends_at))}` : ''}${h.note ? ` · “${esc(h.note)}”` : ''}</small></span>
        ${h.source === 'grant' ? PremiumButton('Remove', { act: 'plan-revoke', variant: 'ghost', attrs: `data-id="${esc(h.user_id)}" data-name="${esc(h.name)}" data-danger` }) : ''}</li>`).join('')}</ul>`
      : '<p class="muted">Everyone is on Artist Free.</p>'}
  </section>`;
}

/** Feature switches (0029): new surfaces ship off; an admin turns each one on or off here, no redeploy. */
const FEATURE_LABELS = {
  signup_profile: ['Profile at sign-up', 'After their first sign-in, new members are asked for their name, country and Fan or Artist.'],
  discovery_loop: ['Discovery loop', 'A “Find your taste” page: pick between two works. Guests can play; picks never change rankings.'],
  taste_map: ['Taste Map', 'On the Find your taste page: what someone leans toward after 10 picks, with reset and opt-in sharing. Needs Discovery loop on.'],
  context_rankings: ['Contextual rankings', 'A “Rankings in context” page linked from Rankings: new work gaining attention this week, and what fans of a medium or movement admire. People counts only; it never changes the Rankings.'],
  collection_share: ['Shareable collections', 'A public collection’s Share button gives an abremi.app/collection/… link that shows its name, owner and works in WhatsApp, iMessage and social previews. Private collections are never shown.'],
  purchase_interest: ['Purchase interest', 'On member works that aren’t for sale: “Tell the artist you’re interested” (shares the member’s display name, never their email). Artists see who in Studio and can write first. Purchase conversations get a “What happens next” box. Nothing takes payment.'],
  work_reports: ['Reporting works and pages', 'Members can report a member’s artwork or artist page, with a reason (including “this is my work”). Reports never hide anything by themselves: you decide below, under Reported works and artist pages. Hiding a work tells its artist; reporters are never named.'],
  paid_tiers: ['Paid tiers (Free / Pro / Elite)', 'Shows the Free / Pro / Elite pricing page and turns on the limits, checked by the database: Free lists up to 10 works and keeps 3 collections; analytics, drops, editions, auctions and early access to drops need Pro or Elite. Discovery, admiring, treasuring, following and buying stay free. Nothing is ever deleted: works over a limit after a downgrade are unlisted and kept. Billing stays in test mode; sales of artwork stay off. Turning this off restores everything.'],
  studio_originals: ['Abremi Originals', 'The starter catalog becomes Abremi Originals: every generative work is credited to Abremi’s own studio (the made-up sample artists are retired), painted stroke by stroke (each work with its own hand, light and canvas), and shows Mood, Format and Price on request with an Inquire button that writes to the contact email. Nothing is paid in the app. Rankings work exactly as before.'],
  emerging_rankings: ['Emerging Artists board', 'A board on Rankings for member artists who joined in the last 12 months, ranked by the same score as Top Artists.'],
  review_sign_in: ['Password sign-in (App Store review)', 'Shows a small “Sign in with a password” link on the sign-in screen, so Apple’s reviewers can use the review account. Members keep the emailed code. Turn it on before submitting; you can turn it off after approval. Needs migration 0043.'],
  onboarding_flow: ['Your Abremi (welcome)', 'New visitors see a short welcome once: “The next great artist could be you”, then make or collect, a few works they love, one Art Battle pick, one treasure and one follow, then Discover. Every step can be skipped. It uses the normal actions, so picks count exactly as they do anywhere else; guests keep them and they move to the account at sign-in. No prices or plans. Existing accounts never see it. Needs migration 0061.'],
  artist_spotlight: ['Artist Spotlight', 'Artists tap “Feature me” on their own page. They appear in the Artist Spotlight on Home and the Featured page as soon as the database confirms a photo, a bio, 3 published works, a page at least 7 days old and no open reports. No approval needed; reports take them out automatically, and you can remove anyone below. The order rotates daily. Never paid for and never changes rankings. Needs migration 0061.'],
  post_your_art: ['Post your art', 'Every signed-in member sees a “Post your art” button. Fans are asked once to post as an artist and go straight to the upload form; collectors and critics are told first what switching to Artist changes (vote weight, verified status). Uploads still need the Artist role. Rankings are unchanged. Needs migration 0049.'],
  nudity_filter: ['Contains nudity checkbox', 'Artists can mark fine-art nudity on their works. Marked works are blurred until a signed-in member taps Show, and are left out of Home, Art of the Day, Art Battles and Swipe. Rankings are unchanged. Needs migration 0044.'],
  member_pages: ['Member pages', 'Every member (fans, collectors, critics, artists) gets a public page: cover photo, profile photo, short bio, role, “member since” and the collections they chose to share. Profile → Your page to edit it; names on posts and comments link to it. Members can make their page private. Never shown: email, admirations, treasures or purchases. Rankings are unchanged. Needs migration 0046.'],
  push_notifications: ['Push notifications (iPhone app)', 'Members can turn on push notifications in the iPhone app (Profile → Alerts): the alerts they see under the bell also reach their lock screen. Needs migration 0045, the Apple push key in Vercel and app version 1.1.'],
  account_safety: ['Block and delete account', 'Members can block anyone from their artist page, posts and comments, see who they blocked, and delete their account in the app. Required by the App Store. Needs migration 0042.'],
  rank_history: ['Rank history', 'Each artist page shows a chart of their worldwide rank, recorded by the server once a day. Recording has already started; this switch only shows it.'],
  auto_competitions: ['Automatic competitions', 'The server opens a Weekly Arena every Monday and a Monthly Arena on the 1st of each month (UTC), with the usual rules. Moderators can still cancel one or create others.'],
  swipe_discovery: ['Swipe discovery', 'A full-screen swipe page: one work at a time, right to admire, left to pass, up to treasure, opening with the Art of the Day. Start Exploring on the homepage leads to it. Swipes count exactly like the buttons; rankings work as before.'],
  artist_insights: ['Artist insights', 'On member artist pages: a “Where this information comes from” section (stated by the artist, verified by Abremi, community activity), and each artist’s choice of how images of their work may be used. Artists set it from Studio.'],
};
export function featureSwitchesHTML(features) {
  if (!features) return '';
  return `<section class="section section-tight" id="admin-features">${SectionHeader({ eyebrow: 'Beta', title: 'New features' })}
    ${features.length ? `<ul class="grant-list">${features.map((f) => {
      const [label, note] = FEATURE_LABELS[f.key] || [f.key, f.description || ''];
      return `<li class="grant-row"><span class="rank-text"><b>${esc(label)} · ${f.enabled ? 'On' : 'Off'}</b><small>${esc(note)}</small></span>
        ${PremiumButton(f.enabled ? 'Turn off' : 'Turn on', { act: 'feature-switch', variant: f.enabled ? 'ghost' : 'secondary', attrs: `data-v="${esc(f.key)}" data-on="${f.enabled ? '0' : '1'}"` })}</li>`;
    }).join('')}</ul>` : '<p class="muted">No feature switches yet. Run migration 0029 in Supabase to add them.</p>'}
    <p class="fine">Every new feature starts off. Turning one off puts the site back as it was, without a redeploy.</p>
  </section>`;
}

/** Beta tools: invite codes (and whether new sign-ups need one), feedback, and app errors. */
export function betaHTML(invites, feedback, errors) {
  const required = Boolean(invites?.invite_required);
  return `<section class="section section-tight" id="admin-beta">${SectionHeader({ eyebrow: 'Beta', title: 'Invites, feedback and errors' })}
    <div class="beta-toggle"><p><b>New sign-ups ${required ? 'need an invite code' : 'are open to everyone'}.</b> Existing members always sign in as usual.</p>
      ${PremiumButton(required ? 'Open sign-ups' : 'Require invite codes', { act: 'invite-required', variant: 'secondary', attrs: `data-v="${required ? 'off' : 'on'}"` })}</div>
    <div class="invite-form">
      <label class="field"><span>Uses</span><input id="invite-uses" type="number" min="1" max="500" value="10"></label>
      <label class="field"><span>Valid for (days)</span><input id="invite-days" type="number" min="1" max="365" value="30"></label>
      <label class="field"><span>Note</span><input id="invite-note" maxlength="200" placeholder="e.g. Lisbon artists"></label>
      ${PremiumButton('Create invite code', { act: 'invite-create' })}</div>
    ${invites?.codes?.length ? `<ul class="grant-list">${invites.codes.slice(0, 30).map((c) => `<li class="grant-row">
      <span class="rank-text"><b class="invite-code">${esc(c.code)}</b><small>${c.uses} of ${c.max_uses} used${c.expires_at ? ` · until ${esc(day(c.expires_at))}` : ''}${c.note ? ` · ${esc(c.note)}` : ''}${c.revoked ? ' · revoked' : ''}</small></span>
      ${c.revoked ? '' : `${PremiumButton('Copy', { act: 'invite-copy', variant: 'ghost', attrs: `data-v="${esc(c.code)}"` })}${PremiumButton('Copy link', { act: 'invite-link', variant: 'ghost', attrs: `data-v="${esc(c.code)}"` })}${PremiumButton('Revoke', { act: 'invite-revoke', variant: 'ghost', attrs: `data-v="${esc(c.code)}" data-danger` })}`}</li>`).join('')}</ul>` : ''}
    <h3 class="sub-head">Feedback (${feedback.length} open)</h3>
    ${feedback.length ? feedback.map((f) => `<article class="flag-card">
      <p class="eyebrow">${esc(FEEDBACK_KINDS[f.kind] || f.kind)} · ${esc(f.member || 'Member')} · ${esc(when(f.created_at))}${f.page ? ` · ${esc(f.page)}` : ''}</p>
      <p>${esc(f.message)}</p>${f.user_agent ? `<p class="fine">${esc(f.user_agent)}</p>` : ''}
      <div class="detail-actions">${PremiumButton('Mark resolved', { act: 'feedback-resolve', variant: 'secondary', attrs: `data-id="${esc(f.id)}"` })}</div></article>`).join('')
      : '<p class="muted">No open feedback.</p>'}
    <h3 class="sub-head">App errors, last 7 days</h3>
    ${errors.length ? `<ul class="error-list">${errors.map((e) => `<li><b>${esc(e.message)}</b><small>${e.count}× · last ${esc(when(e.last_seen))}${e.source ? ` · ${esc(e.source)}` : ''}${e.pages?.length ? ` · ${esc(e.pages.slice(0, 3).join(', '))}` : ''}${e.releases?.length ? ` · release ${esc(e.releases.join(', '))}` : ''}</small></li>`).join('')}</ul>`
      : '<p class="muted">No errors reported.</p>'}
    <p class="fine">Errors are recorded without accounts, emails or IP addresses, and deleted after 30 days.</p>
  </section>`;
}

/** Buyers' reported problems with orders. Refunds themselves are made in the Stripe dashboard. */
export function disputesHTML(list) {
  return `<section class="section section-tight" id="admin-disputes">${SectionHeader({ eyebrow: 'Orders', title: 'Problems to decide' })}
    ${list.length ? list.map((o) => `<article class="flag-card">
      <p class="eyebrow">${esc(o.buyer)} bought from ${esc(o.artist)} · ${esc((o.currency || 'usd').toUpperCase())} ${(o.amount_cents / 100).toFixed(2)}${o.tracking ? ` · ${esc(o.carrier || '')} ${esc(o.tracking)}` : ''}</p>
      <h3>${esc(o.title)}</h3><p>${esc(o.reason || '')}</p>
      <label class="field"><span>Decision (sent to both, recorded)</span><input id="dispute-note-${esc(o.id)}" maxlength="1000"></label>
      <div class="detail-actions">${PremiumButton('Approve a refund', { act: 'dispute-resolve', attrs: `data-id="${esc(o.id)}" data-v="refund" data-danger` })}
        ${PremiumButton('Decline', { act: 'dispute-resolve', variant: 'secondary', attrs: `data-id="${esc(o.id)}" data-v="decline"` })}</div>
      ${o.payment_intent ? `<p class="fine">Stripe payment: ${esc(o.payment_intent)}. Refund it in the Stripe dashboard; Abremi records the refund automatically.</p>` : ''}</article>`).join('')
      : '<p class="muted">No open problems.</p>'}
  </section>`;
}

/** How the Abremi Guide is used: counts only, never conversations. */
export function guideMetricsHTML(m) {
  if (!m) return '';
  const ev = m.events || {};
  const stat = (n, label) => `<div><dt>${label}</dt><dd>${fmt(n || 0)}</dd></div>`;
  const modes = { visitor: 'Discover', collector: 'Collect', artist: 'For artists' };
  return `<section class="section section-tight" id="admin-guide">${SectionHeader({ eyebrow: 'Abremi Guide', title: `Last ${m.days} days` })}
    <dl class="stat-row guide-stats">${stat(m.messages, 'Replies')}${stat(m.members, 'Members who asked')}${stat(m.returning, 'Came back another day')}${stat(ev.open, 'Times opened')}</dl>
    <h3 class="sub-head">What people did with suggestions</h3>
    <dl class="stat-row guide-stats">${stat(ev.artwork_click, 'Works opened')}${stat(ev.artist_visit, 'Artist pages visited')}${stat(ev.follow, 'Artists followed')}${stat(ev.collection_add, 'Added to collections')}${stat(ev.search, 'Searches tried')}</dl>
    <p class="fine">By mode: ${Object.entries(modes).map(([k, v]) => `${v} ${fmt((m.by_mode || {})[k] || 0)}`).join(' · ')}${m.failed ? ` · ${fmt(m.failed)} replies failed` : ''}. Conversations are never stored.</p>
  </section>`;
}

/** Integrity flags: bursts of admirations from brand-new accounts, for a moderator to confirm or dismiss. */
export function integrityHTML(flags) {
  return `<section class="section section-tight" id="integrity">${SectionHeader({ eyebrow: 'Ranking integrity', title: 'Flags to review' })}
    ${flags.length ? flags.map((f) => `<article class="flag-card">
      <p class="eyebrow">Burst from new accounts · ${esc(when(f.created_at))}</p>
      <h3><button class="link" data-act="artwork" data-id="${esc(f.target_id)}">${esc(f.title || f.target_id)}</button></h3>
      <p class="muted">${Number(f.details?.total) || 0} admirations or treasures in an hour, ${Number(f.details?.new_accounts) || 0} of them from accounts under 3 days old.</p>
      <label class="field"><span>Note (recorded in the audit log)</span><input id="flag-note-${esc(f.id)}" maxlength="500"></label>
      <div class="detail-actions">
        ${PremiumButton('Exclude those admirations', { act: 'flag-resolve', attrs: `data-id="${esc(f.id)}" data-v="exclude" data-danger` })}
        ${PremiumButton('Looks genuine', { act: 'flag-resolve', variant: 'secondary', attrs: `data-id="${esc(f.id)}" data-v="dismiss"` })}
      </div></article>`).join('') : '<p class="muted">Nothing to review. Abremi checks for bursts from new accounts every 10 minutes.</p>'}
    <p class="fine">Excluding never deletes anything: the admirations stop counting toward rankings, and the decision is recorded.</p>
  </section>`;
}

const AUDIT_LABELS = {
  'role_application.approved': 'approved a role application', 'role_application.declined': 'declined a role application',
  'role.revoked': 'removed a verified role', 'artwork.deleted': 'deleted an artwork',
  'integrity_flag.confirmed': 'excluded a burst of admirations', 'integrity_flag.dismissed': 'dismissed an integrity flag',
  'plan.granted': 'granted a plan', 'plan.revoked': 'removed a granted plan',
  'gallery.verified': 'verified a gallery', 'gallery.rejected': 'declined a gallery',
  'invite.created': 'created an invite code', 'invite.revoked': 'revoked an invite code',
  'beta.invites_required': 'required invite codes for sign-up', 'beta.invites_optional': 'opened sign-ups',
  'opportunity.published_by_gallery': 'published a listing (verified gallery)',
};
export function auditHTML(rows) {
  if (!rows.length) return '';
  return `<section class="section section-tight">${SectionHeader({ eyebrow: 'Audit trail', title: 'Recent sensitive actions' })}
    <ul class="audit-list">${rows.slice(0, 30).map((r) => `<li><b>${esc(r.actor_email || 'Someone')}</b> ${esc(AUDIT_LABELS[r.action] || r.action)}
      <small>· ${esc(new Date(r.created_at).toLocaleString())}${r.details?.note ? ` · “${esc(r.details.note)}”` : ''}${r.details?.title ? ` · ${esc(r.details.title)}` : ''}${r.details?.plan ? ` · ${esc(planName(r.details.plan))}` : ''}</small></li>`).join('')}</ul>
  </section>`;
}
