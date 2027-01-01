// Every English text the translated screens can show, collected from the source. Used by
// tests/i18n.test.js (every language must have all of them) and by `node tests/i18n-keys.js`
// (prints the list, for translators).
import { readFileSync } from 'node:fs';
import { CATEGORIES, STYLES } from '../src/core/seed.js';
import { ROLES } from '../src/core/scoring.js';
import { SIGNALS } from '../src/core/insights.js';
import { AVAILABILITY } from '../src/core/community.js';
import { INQUIRY_KINDS } from '../src/ui/views/radar.js';
import { STEPS } from '../src/ui/views/launch.js';
import { KINDS, PHASE_LABEL, DEFAULT_RULES } from '../src/ui/views/arena.js';
import { TASTE_TIERS, ACHIEVEMENTS } from '../src/core/taste.js';
import { BADGES } from '../src/core/badges.js';
import { artistChecklist } from '../src/core/onboarding.js';
import { CLASSIC_BLURBS } from '../src/core/movements.js';
import { PLANS, EVERY_PLAN, planBenefits } from '../src/core/plans.js';
import { OPPORTUNITY_KINDS } from '../src/ui/views/careers.js';
import { FEEDBACK_KINDS } from '../src/ui/views/membership.js';
import { SPOTLIGHT_RULES } from '../src/ui/views/spotlight.js';
import { ONBOARD_TEXTS } from '../src/ui/views/onboarding.js';
import { MOODS, STUDIO_MEDIUM, LIFE_SERIES } from '../src/core/originals.js';
import { PAID_FEATURES, TIER_COMING, TIER_NAMES, TIERS, tierIncludes } from '../src/ui/views/tiers.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const STR = String.raw`'((?:\\.|[^'\\])*)'`;
const unq = (s) => s.replace(/\\'/g, "'");

/** The app.js functions that make up the translated screens. */
export const APP_FUNCTIONS = ['nudgeSignIn', 'masterpieceHTML', 'renderHome', 'footerHTML', 'langPickerHTML', 'discoverRowHTML',
  'renderDiscover', 'renderWelcome', 'checklistCardHTML', 'artworkSheet', 'renderArtworkPage', 'contactSheet', 'renderExplore', 'renderArtistPage', 'renderArtists',
  'emergingHTML', 'searchResultsHTML', 'renderOrders', 'renderCertificate', 'sendLink', 'verifyCode',
  // Phase 2: Arena, Rankings, Collections, Profile and notifications.
  'renderBattle', 'rankRow', 'memberRow', 'membersBoardsHTML', 'countryRow', 'chartStatusHTML', 'renderCharts',
  'renderCollections', 'sparkline', 'tasteCardHTML', 'renderProfile', 'alertsCardHTML', 'bindAlertsCard', 'streakCardHTML', 'renderNotifications',
  // Community (posts, comments).
  'renderCommunity', 'renderPost', 'artistPostsHTML', 'homePostsHTML', 'discoverSection',
  // Auctions (test mode).
  'renderAuctions', 'renderAuction', 'auctionSlotHTML',
  // Navigation: Shop and quick links.
  'renderShop',
  // Movement pages.
  'movementSlotHTML', 'renderMovements', 'renderMovement',
  // Footer and page titles.
  'footerHTML', 'pageTitle', 'renderIndex', 'renderOpportunities', 'studioHTML', 'renderStudio',
  // Swipe discovery (0039).
  'renderSwipe', 'swipeCommit', 'rankChartHover', 'passwordSignIn'];
/** View files that are translated in full. */
export const VIEW_FILES = ['src/ui/views/swipe.js', 'src/ui/views/rank-history.js', 'src/ui/views/safety.js', 'src/ui/views/auctions.js', 'src/ui/views/orders.js', 'src/ui/views/certificate.js', 'src/ui/views/launch.js', 'src/ui/views/arena.js', 'src/ui/views/explainers.js', 'src/ui/views/movements.js', 'src/ui/views/legal.js', 'src/ui/views/foundations.js', 'src/ui/views/featured.js', 'src/ui/views/setup.js', 'src/ui/views/taste.js', 'src/ui/views/context.js', 'src/ui/views/trust.js', 'src/ui/views/interest.js', 'src/ui/views/reports.js', 'src/ui/views/tiers.js', 'src/ui/views/member.js', 'src/ui/views/post-art.js'];

function functionSource(src, name) {
  const start = src.search(new RegExp(String.raw`\n(async )?function ${name}\(`));
  if (start < 0) throw new Error(`app.js: function ${name} not found`);
  const rest = src.slice(start + 1);
  const end = rest.search(/\n(async )?function |\n\/\/ ———|\nconst [A-Za-z]+ = /);
  return rest.slice(0, end < 0 ? undefined : end);
}

/** Text passed to the helpers that translate on their own (buttons, headers, empty states, toasts). */
function autoKeys(src) {
  const keys = [];
  const grab = (re, group = 1) => { for (const m of src.matchAll(re)) keys.push(unq(m[group])); };
  grab(new RegExp(String.raw`PremiumButton\(${STR}`, 'g'));
  grab(new RegExp(String.raw`PremiumButton\([^'\`]*\? ${STR} : ${STR}`, 'g'));
  grab(new RegExp(String.raw`PremiumButton\([^'\`]*\? ${STR} : ${STR}`, 'g'), 2);
  grab(new RegExp(String.raw`IconButton\('[a-zA-Z]+', ${STR}`, 'g'));
  grab(new RegExp(String.raw`toast\(${STR}`, 'g'));
  grab(new RegExp(String.raw`toast\([^;]*?\|\| ${STR}`, 'g'));
  for (const m of src.matchAll(/(EmptyState|SectionHeader)\(\{([^}]*)\}/g)) {
    for (const f of m[2].matchAll(new RegExp(String.raw`(?:title|body|eyebrow): ${STR}`, 'g'))) keys.push(unq(f[1]));
    for (const f of m[2].matchAll(new RegExp(String.raw`(?:title|body|eyebrow): [^,]*\? ${STR} : ${STR}`, 'g'))) keys.push(unq(f[1]), unq(f[2]));
    for (const f of m[2].matchAll(new RegExp(String.raw`(?:title|body|eyebrow): [^,]*\? ${STR} : [^,]*\? ${STR} : [^,]*\? ${STR} : ${STR}`, 'g'))) keys.push(...[1, 2, 3, 4].map((i) => unq(f[i])));
    for (const f of m[2].matchAll(new RegExp(String.raw`(?:title|body|eyebrow): [^,]*\? ${STR} : [^,]*\? ${STR} : [^,]*\? ${STR} : [^,]*\? ${STR} : ${STR}`, 'g'))) keys.push(...[1, 2, 3, 4, 5].map((i) => unq(f[i])));
  }
  return keys;
}

/** Explicit t('…') and tn(n, '…', '…') calls. */
function tKeys(src) {
  const keys = [];
  for (const m of src.matchAll(new RegExp(String.raw`\bt\(${STR}`, 'g'))) keys.push(unq(m[1]));
  for (const m of src.matchAll(new RegExp(String.raw`\btn\([^,]+, ${STR}, ${STR}`, 'g'))) keys.push(unq(m[1]), unq(m[2]));
  return keys;
}

export function collectKeys() {
  const app = read('src/ui/app.js');
  const keys = new Set();
  const add = (list) => { for (const k of list) if (k && /[A-Za-z]/.test(k)) keys.add(k); };
  // Every explicit t() in the code base is a key; helper text only in the translated screens.
  for (const f of ['src/ui/app.js', 'src/ui/components.js', 'src/ui/publish-note.js', 'src/ui/views/account.js', 'src/ui/views/radar.js', ...VIEW_FILES]) add(tKeys(read(f)));
  for (const name of APP_FUNCTIONS) add(autoKeys(functionSource(app, name)));
  for (const f of VIEW_FILES) add(autoKeys(read(f)));
  const account = read('src/ui/views/account.js');
  add(autoKeys(account.slice(account.indexOf('export function signInHTML'), account.indexOf('export function accountCardHTML') + 900)));
  const radar = read('src/ui/views/radar.js');
  add(autoKeys(radar.slice(radar.indexOf('export function inquirySheet'), radar.indexOf('export function inboxPage'))));
  // Public pages linked from the footer: the Index, Plans and Opportunities (not the Studio badge,
  // the gallery forms or the moderators' queues).
  const slice = (f, from, to) => { const src = read(f); return src.slice(src.indexOf(from), to ? src.indexOf(to) : undefined); };
  for (const part of [slice('src/ui/views/index.js', 'export function chartLabel', 'export function badgeEmbedHTML'),
    slice('src/ui/views/membership.js', 'export function plansPage', 'export function gallerySummaryHTML'),
    slice('src/ui/views/careers.js', 'export function opportunityCard', 'export function opportunityForm'),
    // Becoming an artist: the artist profile form and its checks.
    slice('src/ui/views/forms.js', 'export function artistProfileForm', 'export function artworkEditForm'),
    // Members' own screens: editing works and collections, the Studio, galleries, feedback and the plan line.
    slice('src/ui/views/forms.js', 'export function artworkEditForm'),
    slice('src/ui/views/index.js', 'export function badgeEmbedHTML'),
    read('src/ui/views/studio.js'),
    slice('src/ui/views/membership.js', 'export function gallerySummaryHTML')]) { add(tKeys(part)); add(autoKeys(part)); }
  add(Object.values(FEEDBACK_KINDS));
  // 0061: the "Your Abremi" welcome.
  { const part = read('src/ui/views/onboarding.js'); add(tKeys(part)); add(autoKeys(part)); add(ONBOARD_TEXTS); }
  // 0061: the Artist Spotlight (everything but the moderators' list).
  { const part = slice('src/ui/views/spotlight.js', 'export const SPOTLIGHT_RULES', 'export function adminSpotlightHTML'); add(tKeys(part)); add(autoKeys(part)); add(SPOTLIGHT_RULES.map(([, label]) => label)); }
  // The wall texts of A Life in Pictures, shown on each work of the series.
  add(LIFE_SERIES.map((e) => e.story));
  add([...Object.values(MOODS), STUDIO_MEDIUM]); // Abremi Originals: Mood and Medium
  // Paid tiers (0036): names, what each includes (with and without a set Elite rate), coming next, the walls.
  const someRates = { free: 0.2, pro: null, elite: 0.15 }, noRates = { free: 0.2, pro: null, elite: null };
  add([...Object.values(TIER_NAMES), ...Object.values(TIER_COMING).flat(), ...Object.values(PAID_FEATURES).flatMap((f) => [f.title, f.body]),
    ...TIERS.flatMap((c) => [...tierIncludes(c, { rates: someRates }), ...tierIncludes(c, { rates: noRates })].map(([k]) => k)),
    'See it early', 'Listed again.', 'Could not open early access.', 'Could not list it.']);
  add([...EVERY_PLAN, ...PLANS.flatMap((p) => planBenefits(p).map(([k]) => k)), 'An {badge} badge on your artist page', 'A {badge} badge on your artist page',
    '{n} upcoming drop at a time', '{n} upcoming drops at a time', 'Analytics for up to a year', 'Analytics for up to 90 days', ...Object.values(OPPORTUNITY_KINDS)]);
  // Community: everything but the moderators' list (admin stays English).
  const social = read('src/ui/views/social.js');
  const forMembers = social.slice(0, social.indexOf('export function contentReportsHTML'));
  add(tKeys(forMembers));
  add(autoKeys(forMembers));
  add(['Fan', 'Artist', 'Critic', 'Collector', 'Member', 'Everyone', 'Following', 'Posts', 'Discover artists', 'Live', 'Ended',
    'Buy now', 'Shop original art', 'Live auctions', 'Collections', 'Orders', 'Inbox', 'Studio', 'Plans', 'Arena', 'Rankings', 'Discover', 'Community', 'Auctions']);
  // Text from data, translated where it is shown.
  // Alert settings (ALERT_OPTIONS in app.js): each option's label and note.
  add([...app.matchAll(/\n {2}\['(?:new_work|auctions|saved_works|social|weekly_email|instant_email)', '([^']+)', '([^']+)'\],/g)].flatMap((m) => [m[1], m[2]]));
  add(CATEGORIES.map((c) => c.label));
  add(STYLES);
  add(Object.values(CLASSIC_BLURBS));
  // Counts on an artwork (singular and plural), and every page title (VIEW_TITLES in app.js).
  add(['{n} admiration', '{n} admirations', '{n} treasure', '{n} treasures']);
  add([...app.matchAll(/^const VIEW_TITLES = \{[\s\S]*?\};/gm)].flatMap((m) => [...m[0].matchAll(new RegExp(String.raw`: ${STR}`, 'g'))].map((x) => unq(x[1]))));
  add(ROLES.map((r) => r.label));
  add(['Critic reviews', 'Contemporary']);
  add(Object.values(SIGNALS).flatMap((s) => [s.label, s.desc]));
  add(Object.values(AVAILABILITY));
  add(Object.values(INQUIRY_KINDS).map((k) => k.label));
  add(STEPS.flatMap((s) => [s.eyebrow, s.title, s.body]));
  add(Object.values(KINDS).flatMap((k) => [k.label, k.blurb]));
  add(Object.values(PHASE_LABEL));
  add([DEFAULT_RULES, 'Battles', 'Competitions', 'History']);
  add(TASTE_TIERS.map((x) => x.label));
  add(Object.values(BADGES).flatMap((b) => [b.label, b.desc]));
  add(Object.values(ACHIEVEMENTS).flatMap((a) => [a.label, a.desc]));
  add(ROLES.map((r) => r.blurb));
  add(artistChecklist().steps.flatMap((s) => [s.title, s.body, s.cta]));
  // Achievements defined on the server (labels and criteria), as the migrations insert them.
  for (const f of ['0007_ranking_integrity.sql', '0008_competitions.sql', '0018_seasons.sql', '0027_contact_and_wording.sql']) {
    const sql = read(`supabase/migrations/${f}`);
    for (const m of sql.matchAll(/\('[a-z0-9_]+', '(?:member|artist)', '((?:''|[^'])*)', '((?:''|[^'])*)', \d+\)/g)) add([m[1], m[2]].map((x) => x.replace(/''/g, "'")));
  }
  add([...app.matchAll(/^const SORTS = \{[\s\S]*?^\};/gm)].flatMap((m) => [...m[0].matchAll(new RegExp(String.raw`label: ${STR}`, 'g'))].map((x) => unq(x[1]))));
  add([...app.matchAll(/^const DISCOVER_LABELS = \{.*\};/gm)].flatMap((m) => [...m[0].matchAll(new RegExp(STR, 'g'))].map((x) => unq(x[1]))));
  add([...app.matchAll(new RegExp(String.raw`Object\.assign\(auth, \{ error: ${STR}`, 'g'))].map((m) => unq(m[1])));
  add([...app.matchAll(new RegExp(String.raw`certificateCheckHTML\(\{ code, error: ${STR}`, 'g'))].map((m) => unq(m[1])));
  add([...app.matchAll(new RegExp(String.raw`error: data \? '' : ${STR}`, 'g'))].map((m) => unq(m[1])));
  add([...app.matchAll(new RegExp(String.raw`\.catch\(\(e\) => certs\.set\(code, \{ error: e\?\.message \|\| ${STR}`, 'g'))].map((m) => unq(m[1])));
  // Why Discover shows a work (src/core/feed.js).
  const feed = read('src/core/feed.js');
  add([...feed.matchAll(new RegExp(String.raw`\? ${STR} : ${STR}`, 'g'))].flatMap((m) => [unq(m[1]), unq(m[2])]));
  const orders = read('src/ui/views/orders.js');
  add([...orders.matchAll(/^const STATUS = \{.*\};/gm)].flatMap((m) => [...m[0].matchAll(new RegExp(String.raw`: ${STR}`, 'g'))].map((x) => unq(x[1]))));
  const cert = read('src/ui/views/certificate.js');
  add([...cert.matchAll(new RegExp(String.raw`row\(${STR}`, 'g'))].map((m) => unq(m[1])));
  const launch = read('src/ui/views/launch.js');
  for (const m of launch.matchAll(new RegExp(String.raw`benefit\('[a-z]+', ${STR}, ${STR}\)`, 'g'))) add([unq(m[1]), unq(m[2])]);
  // The page shell (index.html): text and labels marked for translation.
  const html = read('index.html');
  add([...html.matchAll(/data-i18n>([^<]+)</g)].map((m) => m[1].trim()));
  add([...html.matchAll(/data-i18n-(?:aria-label|title)="([^"]+)"/g)].map((m) => m[1]));
  // Messages from the server that buyers can see.
  add(['Purchased', 'This artist can’t take payments yet. Ask them about it instead.', 'Someone is already buying this work', 'This edition is sold out',
    'This work isn’t for sale at a listed price', 'That’s your own work', 'Sign in first']);
  return [...keys].sort();
}

/** {placeholders} in a text. */
export const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  for (const k of collectKeys()) console.log(k);
}
