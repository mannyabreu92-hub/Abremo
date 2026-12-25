import { seasonName, STREAK_MILESTONES } from '../core/streak.js';
import { ALL_COUNTRY_CODES } from '../core/countries.js';
import { buildSeedWorld, CATEGORIES, STYLES, COUNTRIES, PALETTES, CURRENT_YEAR, categoryById, countryByCode } from '../core/seed.js';
import { ROLES, ROLE_WEIGHTS, SAVE_MULTIPLIER, influenceBreakdown, emptyRoleCounts } from '../core/scoring.js';
import { battleResult, expectedScore, pickBattlePair, kFactor, LOSS_FACTOR, START_RATING } from '../core/elo.js';
import { updateTaste, topStyles, EXPLOIT_RATIO, nextArtwork } from '../core/feed.js';
import { swipeAction, swipeLean, swipeReaction, artOfTheDay } from '../core/swipe.js';
import { checkoutBreakdown } from '../core/marketplace.js';
import { BADGES, BADGE_RULES, userBadges } from '../core/badges.js';
import { rankMap, movement, rollSnapshot, hourKey } from '../core/rankings.js';
import { extractFeatures, classifyStyle, guessMedium, similarArtists } from '../core/recognition.js';
import { createWorld } from '../core/world.js';
import { createProfileWriteTracker } from './profile-writes.js';
import { mulberry32, hashString } from '../core/random.js';
import { artSVG } from './art.js';
import { loadState, saveState, resetState } from './store.js';
import { createSupabaseCloud } from './cloud.js';
import { prepareImage, blobToDataURL } from './images.js';
import { validateUpload, priceOrNull, PRICE_MIN } from '../core/media.js';
import { credibility, dailyMasterpiece, dayKey, momentum, percentiles, artistSignals, SIGNALS, countryStandings } from '../core/insights.js';
import { tasteScore, personalInfluence, dailyActivity, earnedAchievements, ACHIEVEMENTS, COLLECTION_PRESETS, MIN_DISCOVERIES } from '../core/taste.js';
import { initPWA, pageBuild } from './pwa.js';
import { initNative, isNativeApp, NATIVE_HIDDEN_VIEWS, pushAvailable, pushToken, enablePush, disablePush, onPushTap, onAppLink } from './native.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';
import { originalsCatalog, isRetiredSampleArtist, STUDIO_ID, moodOf } from '../core/originals.js';
import { emptyCommunity, snapshotToCommunity, mineToState, guestContributions, sampleCatalog, collectionsToState, AVAILABILITY, imageURL } from '../core/community.js';
import { artistProfileForm, validateArtistProfile, artworkEditForm, collectionEditForm, nudityCheckHTML } from './views/forms.js';
import { howRankedSheet, fairVotingSheet } from './views/explainers.js';
import { rankHistoryHTML } from './views/rank-history.js';
import { gamePickerHTML, todayGame, newLightning, lightningPick, lightningBarHTML, lightningSummaryHTML, MIN_LOOK_MS } from './views/battle-games.js';
import { inviteCardHTML, inviteLandingHTML, inviteLink, inviteMessage, INVITE_CODE_RE } from './views/invites.js';
import { filterButtonHTML, filterChipsHTML, filterSheetHTML } from './views/shop-filters.js';
import { filterWorks, emptyFilters, toggle as toggleFilter } from '../core/shop-filters.js';
import { artworkTopHTML, moreByHTML } from './views/artwork-details.js';
import { siblings, moreByArtist } from '../core/artwork-details.js';
import { roomSoundButtonHTML } from './views/room-sound.js';
import { ROOM_VIEWS, soundWanted, setSoundWanted, startRoomSound, stopRoomSound } from './room-sound.js';
import { showsRowHTML, showsPageHTML, showRoomHTML, showsAdminHTML, showResultsHTML } from './views/curated-shows.js';
import { showWorks, showStep, visibleShows, showProblem } from '../core/curated-shows.js';
import { welcomeScreenHTML } from './views/welcome-screen.js';
import { featuredCardHTML, featuredApplySheetHTML, featuredQueueHTML, applyProblem, safeLinks } from './views/featured-apply.js';
import { inquirySheet, inboxPage, threadPage, dropsSection, dropPage, createDropForm } from './views/radar.js';
import { memberResultsHTML, messageSheetHTML, messagesPage, chatPage, chatNotFoundHTML } from './views/messages.js';
import { memberPageHTML, memberNotFoundHTML, memberPageForm, MEMBER_BIO_MAX, PAGE_KEY_RE } from './views/member.js';
import { postArtButtonHTML, postArtSheetHTML, ownWorkCheckHTML } from './views/post-art.js';
import { postCard, composerHTML, feedPage, commentsHTML, reportSheet, contentReportsHTML, discoverHTML } from './views/social.js';
import { interestsOf, suggestArtists, freshWorks, discoverRows, newFromArtists } from '../core/discover.js';
import { privacyPage, termsPage, contactPage, notFoundPage } from './views/legal.js';
import { movementsIndexPage, movementPage, styleSlug, adminMovementsHTML } from './views/movements.js';
import { foundationsPage, masterPage, museumPage } from './views/foundations.js';
import { masterBySlug } from '../core/foundations.js';
import { featuredPage, featuredArtistPage } from './views/featured.js';
import { FEATURED_DIR, isFeaturedSlug } from '../core/featured.js';
import { auctionsPage, auctionPage, auctionCard, createAuctionSheet, timeLeft, cents } from './views/auctions.js';
import { arenaTabs, competitionsHTML, historyHTML, competitionPage, enterSheet, createCompetitionForm, competitionCard } from './views/arena.js';
import { plansPage, galleryForm, galleryPageHTML, feedbackSheet, membershipCardHTML } from './views/membership.js';
import { tiersPage, planWallHTML, earlyAccessSheet } from './views/tiers.js';
import { welcomeCardHTML, tourSheet, joinPage, checklistHTML, WELCOME_KEY } from './views/launch.js';
import { artistChecklist, inviteFromLink, needsProfileSetup, PLACEHOLDER_NAME, suggestedCountry, validateProfileSetup } from '../core/onboarding.js';
import { profileSetupSheet } from './views/setup.js';
import { tastePage, pickCardHTML, sharedTastePage, sharedTasteMissing } from './views/taste.js';
import { swipePage, swipeCardHTML, swipeReason } from './views/swipe.js';
import { hallHTML, viewingHTML } from './views/museum-mode.js';
import { hallWorks, hallStep, hallIndexOf } from '../core/museum-mode.js';
import { contextPage } from './views/context.js';
import { trustPanelHTML, imageUseLineHTML, imageUseSheet } from './views/trust.js';
import { interestNoteHTML, interestStudioHTML, writeInterestedSheet, nextStepHTML } from './views/interest.js';
import { reportLinkHTML, workReportSheet, workReportsHTML } from './views/reports.js';
import { blockSheetHTML, blockedMembersHTML, deleteAccountHTML } from './views/safety.js';
import { tasteMap, pickPair, loadGuestChoices, saveGuestChoices, clearGuestChoices } from '../core/taste-map.js';
import { observe as tasteObserve, testPair as tasteTestPair, isVoiceTurn } from '../core/taste-voice.js';
import { t, tn, setLang, detectLang, getLang, LANGS, formatDate, locale } from './i18n.js';
import { guidePanelHTML, replyHTML, GUIDE_COPY } from './views/assistant.js';
import { isSubPage, backTarget, isBackSwipe, arrangeDiscover, heroOriginal, ROOT_VIEWS } from '../core/nav.js';
import { aboutHTML, installCardHTML, iosInstallHTML, signInHTML, accountCardHTML } from './views/account.js';
import {
  esc, fmt, money, flag, countryName, initials, Icon, ArtImage, Avatar, PremiumButton, IconButton, AbremiSymbol,
  ArtworkCard, ArtworkGrid, ArtistCard, CategoryFilter, Select, SearchBar,
  ArtBattleCard, BattleArena, CollectionCard, EmptyState, LoadingSkeleton, SectionHeader, Movement, lotNumber, setArtVeil,
} from './components.js';

// ——— State ———
// Community mode: everyone's likes, follows and votes are shared through Supabase.
// Demo mode (no configuration): everything stays on this device, exactly as before.
const COMMUNITY = Boolean(window.__abremiCloud || (SUPABASE_URL && SUPABASE_ANON_KEY));
// Community mode shows the catalog as labelled sample works with no simulated activity:
// every like, follower, review and battle rating it shows is real.
const seed = COMMUNITY ? sampleCatalog(buildSeedWorld()) : buildSeedWorld();
let state = loadState();
let cloud = null; // backend adapter, once connected
let me = null; // signed-in account { id, email }
let pendingWrites = 0;
const profileWrites = createProfileWriteTracker(); // a slower account load never undoes the member's own change
let pwa = null; // install + offline support, set up after the first render's helpers exist
let isAdmin = false; // can review Critic & Collector applications (checked by the server)
const auth = { stage: 'email', email: '', invite: '', tokenHash: '', busy: false, error: '' };
if (COMMUNITY) state.community ||= emptyCommunity();

/** What the rankings are computed from: this device's actions, or the whole community's. */
function viewState() {
  if (!COMMUNITY) return state;
  const c = state.community;
  return {
    ...state,
    deltas: c.deltas, elo: c.elo, followerDeltas: c.followerDeltas, rankedOnly: true, scores: c.scores || null,
    memberArtists: c.artists || [], memberArtworks: c.artworks || [], myArtistId: myArtistId(),
    uploads: [], // device-only demo uploads are not part of the shared catalog
  };
}
/** The viewer's own artist id: their member artist in community mode, the local 'me' in demo mode. */
function myArtistId() {
  return COMMUNITY ? (me ? `m_${me.id}` : null) : 'me';
}
/** Signed-in members and demo users move the rankings; guests in community mode do not. */
const counts = () => !COMMUNITY || Boolean(me);
// Abremi Originals (switch studio_originals): the same works, credited to Abremi's own studio.
// The switch is only known once the server answers, so the last answer is remembered on this device
// (it is a public site switch, not a member benefit) and used to draw the first page without a flash.
const FEATURES_KEY = 'abremi:features';
let featuresKnown = false;
const rememberedFeatures = (() => {
  try { const raw = localStorage.getItem(FEATURES_KEY); return raw ? { studio_originals: !!JSON.parse(raw).studio_originals } : null; } catch { return null; }
})();
const originalsOn = () => (featuresKnown ? featureOn('studio_originals') : COMMUNITY && !!rememberedFeatures?.studio_originals);
let originalsSeed = null;
let worldSeed = catalogSeed();
function catalogSeed() { return originalsOn() ? (originalsSeed ||= originalsCatalog(seed)) : seed; }
/** Rebuild the catalog when the Originals switch changes. True if it did. */
function syncCatalog() {
  const next = catalogSeed();
  if (next === worldSeed) return false;
  worldSeed = next;
  world = createWorld(worldSeed, viewState());
  return true;
}
let world = createWorld(worldSeed, viewState());
const rng = mulberry32((Date.now() ^ 0x9e3779b9) >>> 0);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const discover = { category: '', styles: 6 };
let battlePair = null;
let battleOutcome = null; // { winner: index, res, crowd }
/** Ways to play (switch battle_games). round: the Lightning round in progress. */
const game = { mode: 'classic', /** @type {any} */ round: null };
const charts = { tab: 'global', expanded: '', country: '', category: '', memberCountry: '', memberSeason: '', memberMedium: '' };
const explore = { category: '', style: '', country: '', sort: 'trending', limit: 24 };
// A phone shows twelve artists at a time (two to a row); wider screens show twenty-four.
const artistsPage = () => (typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches ? 12 : 24);
const artistsView = { country: '', category: '', limit: artistsPage() };
const homeFeed = { category: '', mode: 'trending' };
let sheetRenderer = null;

// Pages most visitors never open (moderation, Studio, orders, the Index, career tools) load on first
// use, so a first visit downloads less. lazyView() returns the module, or null while it loads; the
// page or sheet that asked is drawn again once it arrives. The service worker still precaches them.
const LAZY_VIEWS = {
  admin: () => import('./views/admin.js'),
  studio: () => import('./views/studio.js'),
  orders: () => import('./views/orders.js'),
  index: () => import('./views/index.js'),
  careers: () => import('./views/careers.js'),
  certificate: () => import('./views/certificate.js'),
  batch: () => import('./views/batch.js'),
};
const lazyModules = {};
const lazyLoading = {};
function lazyView(name) {
  if (lazyModules[name]) return lazyModules[name];
  if (!lazyLoading[name]) {
    const view = currentView(), sheet = sheetRenderer;
    lazyLoading[name] = LAZY_VIEWS[name]().then((m) => {
      lazyModules[name] = m;
      if (sheet && sheetRenderer === sheet) refreshSheet();
      else if (!sheetRenderer && currentView() === view) renderView();
    }).catch(async (e) => {
      delete lazyLoading[name];
      if (navigator.onLine && await repairIfStale(e)) return;
      toast('This page couldn’t load. Check your connection and try again.', { force: true });
    });
  }
  return null;
}
const lazyPage = (root, name) => {
  const m = lazyView(name);
  if (!m) root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 4, variant: 'list' })}</div>`;
  return m;
};
let lastFocus = null;
let lastScan = null;
let scanning = false;

function commit() {
  if (!saveState(state)) toast('Storage is full — some changes may not persist.');
  world = createWorld(worldSeed, viewState());
}

// ——— Helpers ———
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const role = () => ROLES.find((r) => r.id === state.user.role);
const artistOf = (art) => world.artistById[art.artistId];
const reactionOf = (id) => state.interactions[id];
/** Community mode's catalog is sample content; say so wherever a sample work or artist is shown in full. */
const SampleNote = (kind, item) => (item?.original ? `<p class="sample-note original-note">${Icon('spark', { size: 14 })} ${kind === 'artist'
  ? t('Abremi Originals is Abremi’s own studio. Every work here is a generative digital work made by the studio and sold directly by Abremi, with no commission. Its followers, admirations and rankings come only from real members.')
  : t('An Abremi Original: a generative digital work by Abremi’s own studio, sold directly by Abremi. Available as a digital file or a print; the format and price are arranged with you.')}</p>`
  : `<p class="sample-note">${Icon('info', { size: 14 })} ${kind === 'artist'
  ? t('Sample artist: part of Abremi’s starter catalog, not a real person. Their followers and rankings come only from real members.')
  : t('Sample artwork from Abremi’s starter catalog. Not for sale; its admirations, treasures and rankings come only from real members.')}</p>`);
const cardCtx = (w, extra = {}) => ({ artist: artistOf(w), reaction: reactionOf(w.id), ...extra });
const card = (w, extra) => ArtworkCard(w, cardCtx(w, extra));
const isMine = (w) => w.artistId === myArtistId();
/** Real members always come before starter-catalog (sample) artists; the order within each group is kept. */
const membersFirst = (list, get = (x) => x) => list.map((x, i) => [x, i]).sort((a, b) => Number(Boolean(get(b[0]).member)) - Number(Boolean(get(a[0]).member)) || a[1] - b[1]).map(([x]) => x);
const catalog = () => world.artworks.filter((a) => !isMine(a));
/** Member counts stay hidden until the community is large enough to impress (a count of 3 doesn't). */
const SHOW_MEMBERS_FROM = 50_000;
const shownMembers = (n) => (n >= SHOW_MEMBERS_FROM ? n : 0);
const coverOf = (artistId) => (world.worksByArtist[artistId] || []).slice().sort((a, b) => world.influence[b.id] - world.influence[a.id])[0];

function toast(msg, { action, act, duration = 2400, force = false } = {}) {
  // A prompt with a button stays readable for a moment instead of being replaced by routine messages.
  if (!action && !force && Date.now() < (toast.holdUntil || 0)) return;
  toast.holdUntil = action ? Date.now() + 2500 : 0;
  const el = $('#toast');
  el.textContent = t(msg);
  if (action) {
    const b = document.createElement('button');
    b.className = 'toast-action';
    b.dataset.act = act;
    b.textContent = t(action);
    el.append(b);
  }
  el.classList.toggle('has-action', Boolean(action));
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show', 'has-action'), action ? Math.max(duration, 5000) : duration);
}

/** Once per visit, remind guests that their votes only count after signing in. */
function nudgeSignIn(what = 'admirations') {
  if (!COMMUNITY || me || nudgeSignIn.done) return;
  nudgeSignIn.done = true;
  toast({ admirations: t('Sign in so your admirations count in the rankings'), votes: t('Sign in so your votes count in the rankings'), follows: t('Sign in so your follows count in the rankings') }[what] || t('Sign in so your admirations count in the rankings'), { action: 'Sign in', act: 'sign-in' });
}

// ——— Modal ———
function openSheet(renderer, { wide = false, drawer = false } = {}) {
  if (!sheetRenderer) lastFocus = document.activeElement;
  sheetRenderer = renderer;
  const sheet = $('#sheet');
  $('#sheet-body').innerHTML = renderer();
  $('.modal-panel', sheet).classList.toggle('is-wide', wide);
  $('.modal-panel', sheet).classList.toggle('is-drawer', drawer);
  $('.modal-panel', sheet).scrollTop = 0;
  sheet.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => {
    sheet.classList.add('open');
    $('.modal-close', sheet).focus({ preventScroll: true });
  });
}

const welcome = { pending: false, checking: false }; // the welcome screen (0057), waiting for a panel to close
function closeSheet() {
  const sheet = $('#sheet');
  if (sheet.hidden) return;
  sheet.classList.remove('open');
  sheetRenderer = null;
  sheetArtworkId = null;
  document.body.classList.remove('modal-open');
  setTimeout(() => { if (!sheetRenderer) sheet.hidden = true; }, 240);
  lastFocus?.focus?.({ preventScroll: true });
  if (welcome.pending) setTimeout(maybeWelcome, 300);
}

function refresh() {
  renderView();
  // A sheet holding a form (inquiry, profile, drop…) keeps what's being typed; other sheets redraw.
  if (!$('#sheet-body form')) refreshSheet();
}

// ——— Router ———
const VIEWS = {
  home: renderHome, discover: renderDiscover, explore: renderExplore, battle: renderBattle, artists: renderArtists,
  collections: renderCollections, charts: renderCharts, scan: renderScan, profile: renderProfile, artist: renderArtistPage, admin: renderAdmin,
  art: renderArtworkPage, collection: renderSharedCollection, competition: renderCompetition, studio: renderStudio,
  inbox: renderInbox, inquiry: renderInquiry, messages: renderMessages, chat: renderChat, drop: renderDrop, coach: renderCoach, opportunities: renderOpportunities,
  plans: renderPlans, gallery: renderGallery, index: renderIndex, orders: renderOrders, join: renderJoin, welcome: renderWelcome, certificate: renderCertificate,
  community: renderCommunity, post: renderPost, auctions: renderAuctions, auction: renderAuction, shop: renderShop, movements: renderMovements, movement: renderMovement,
  privacy: renderPrivacy, terms: renderTerms, contact: renderContact, notfound: renderNotFound,
  foundations: renderFoundations, master: renderMaster, museum: renderMuseum, featured: renderFeatured,
  taste: renderTaste, tastemap: renderSharedTaste, // behind the switches discovery_loop / taste_map (0030)
  context: renderContext, // behind the switch context_rankings (0031)
  swipe: renderSwipe, // behind the switch swipe_discovery (0039)
  hall: renderHall, // Museum mode, behind the switch museum_mode (0054)
  viewing: renderViewing,
  member: renderMemberPage, // behind the switch member_pages (0046)
  invite: renderInvite, // behind the switch invite_friends (0052)
  shows: renderShows, show: renderShow, // behind the switch curated_shows (0056)
};
/** Real addresses (abremi.app/privacy …). Any other path but the home page is "Page not found". */
const PATH_VIEWS = { '/privacy': 'privacy', '/terms': 'terms', '/contact': 'contact' };
function pathView() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  return p === '/' || p === '/index.html' ? null : PATH_VIEWS[p] || 'notfound';
}
/** #view or #view/param (e.g. #artist/a12). Unknown hash routes fall back to home; unknown paths are "Page not found". */
/** Friendly hashes people type or share that point at a view with another internal name. */
const HASH_ALIASES = { rankings: 'charts' };
function route() {
  const pv = pathView();
  if (pv) return { name: pv, param: '' };
  const [raw, ...rest] = location.hash.slice(1).split('?')[0].split('/'); // '?…' carries messages, e.g. #orders?paid=1
  const name = HASH_ALIASES[raw] || raw;
  if (NATIVE_HIDDEN_VIEWS.has(name) && isNativeApp()) return { name: 'discover', param: '' };
  return VIEWS[name] ? { name, param: decodeURIComponent(rest.join('/')) } : { name: 'home', param: '' };
}
const currentView = () => route().name;
const NAV_SECTION = { shows: 'discover', show: 'discover', swipe: 'discover', artist: 'artists', art: 'shop', explore: 'shop', collection: 'profile', collections: 'profile', competition: 'battle', studio: 'profile',
  inbox: 'profile', inquiry: 'profile', messages: 'profile', chat: 'profile', orders: 'profile', drop: 'home', coach: 'profile', opportunities: 'artists', community: 'community', post: 'community',
  auctions: 'auctions', auction: 'auctions', plans: 'shop', welcome: 'profile', movements: 'shop', movement: 'shop', foundations: 'artists', master: 'artists', museum: 'artists', featured: 'artists', taste: 'home', tastemap: 'home', context: 'charts', member: 'community' };

/** Each view's browser-tab title (also what a shared link shows before the page loads). */
const VIEW_TITLES = { shows: 'Exhibitions', show: 'Exhibitions', discover: 'Discover', shop: 'Shop', auctions: 'Auctions', auction: 'Auctions', community: 'Community', post: 'Community',
  charts: 'Rankings', artists: 'Artists', explore: 'Explore', battle: 'Arena', competition: 'Arena', collections: 'Collections', profile: 'Profile',
  index: 'The Index', plans: 'Plans', join: 'For artists', opportunities: 'Opportunities', inbox: 'Inbox', messages: 'Messages', chat: 'Messages', orders: 'Orders', studio: 'Studio',
  scan: 'Scan', admin: 'Admin', movements: 'Art movements', foundations: 'Masters of Dominican art', museum: 'Museo Abreu', featured: 'Contemporary artists from the book', privacy: 'Privacy policy', terms: 'Terms of use', contact: 'Contact', notfound: 'Page not found',
  gallery: 'Gallery', drop: 'Drops', coach: 'Career Coach', certificate: 'Certificate', welcome: 'Welcome', collection: 'Collections', inquiry: 'Inbox', taste: 'Discovery', tastemap: 'Taste Map', swipe: 'Swipe', context: 'Rankings in context', member: 'Member', invite: 'You’re invited', hall: 'Gallery Hall', viewing: 'Viewing Room' };
function pageTitle(name, param) {
  if (name === 'art') {
    const w = world.artworkById[param];
    const a = w && artistOf(w);
    if (w) return `${a ? t('{title} by {artist}', { title: w.title, artist: a.name }) : w.title} — Abremi`;
  }
  if (name === 'artist' && world.artistById[param]) return `${world.artistById[param].name} — Abremi`;
  if (name === 'show' && shows.list?.find((x) => x.id === param)) return `${shows.list.find((x) => x.id === param).title} — Abremi`;
  if (name === 'member' && memberPages.get(param)?.data?.name) return `${memberPages.get(param).data.name} — Abremi`;
  if (name === 'master' && masterBySlug(param)) return `${masterBySlug(param).name} — Abremi`;
  if (name === 'featured' && param && featured.bySlug.get(param)) return `${featured.bySlug.get(param).name} — Abremi`;
  if (name === 'movement') {
    const m = moves.pages.get(param.toLowerCase())?.m;
    const classic = STYLES.find((x) => styleSlug(x) === param.toLowerCase());
    if (classic || m) return `${classic ? t(classic) : m.name} — Abremi`;
  }
  return VIEW_TITLES[name] ? `${t(VIEW_TITLES[name])} — Abremi` : `Abremi — ${t('Discover Art. Shape Culture.')}`;
}

function renderView() {
  const name = currentView();
  const splash = document.getElementById('boot-splash');
  if (splash) { splash.classList.add('is-gone'); setTimeout(() => splash.remove(), 500); }
  $$('[data-view]').forEach((a) => {
    const on = a.dataset.view === (NAV_SECTION[name] || name);
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const r = role();
  const navProfile = $('#nav-profile');
  if (COMMUNITY && !me) {
    navProfile.innerHTML = `<span class="nav-signin">${t('Join free')}</span>`; // new and returning members both start here
    navProfile.dataset.act = 'sign-in';
  } else {
    navProfile.innerHTML = `<span class="avatar avatar-sm avatar-me">${esc(initials(state.user.name))}</span><span class="nav-role">${t(r.label)} <b>×${r.weight}</b></span>`;
    delete navProfile.dataset.act;
  }
  updateNotificationDot();
  const menuInstall = $('#menu-install');
  if (menuInstall) menuInstall.hidden = !pwa?.status().available;
  const menuAdmin = $('#menu-admin');
  if (menuAdmin) menuAdmin.hidden = !(COMMUNITY && me && isAdmin);
  const menuInbox = $('#menu-inbox');
  if (menuInbox) {
    menuInbox.hidden = !(COMMUNITY && me);
    const unread = (radar.list || []).filter((q) => q.unread).length;
    menuInbox.textContent = unread ? `Inbox (${unread})` : 'Inbox';
  }
  VIEWS[name]($('#view'));
  syncRoomSound(name);
  document.title = pageTitle(name, route().param);
  renderTrail(name, route().param);
  const footer = $('#site-footer');
  if (footer) footer.innerHTML = footerHTML(); // on every view
  observeImpressions();
  renderGuide();
}

// ——— Way-finding: a Back bar on every page that isn't a tab, and where it goes ———
/** How many steps into the app this history entry is (0 = where the visit started). */
const navDepth = () => Number(history.state?.abremiDepth) || 0;
function markNavDepth() {
  if (history.state?.abremiDepth !== undefined) return; // came back to an entry we already know
  history.replaceState({ ...(history.state || {}), abremiDepth: lastDepth + 1 }, '');
}
let lastDepth = -1;
function sectionOf(name) {
  return NAV_SECTION[name] || (ROOT_VIEWS.includes(name) ? name : 'home');
}
/** In the iPhone app Rankings is a tab (it takes Auctions' place), so it has no Back bar there. */
const subPage = (name, param) => isSubPage(name, param) && !(name === 'charts' && !param && isNativeApp());
function renderTrail(name, param) {
  const view = $('#view');
  view.querySelector(':scope > .trail')?.remove();
  if (!subPage(name, param) || name === 'notfound') return;
  const section = sectionOf(name);
  const sectionLabel = section === 'home' ? t('Home') : section === 'profile' ? t('Me') : t(VIEW_TITLES[section] || section);
  const here = document.title.replace(/ — Abremi$/, '');
  view.insertAdjacentHTML('afterbegin', `<nav class="trail" aria-label="${t('Where you are')}"><div class="trail-inner">
    <button class="trail-back" data-act="back">${Icon('back', { size: 16 })}<span>${t('Back')}</span></button>
    <span class="trail-path"><a href="#${section}">${esc(sectionLabel)}</a>${here && here !== sectionLabel ? `<span class="trail-sep" aria-hidden="true">›</span><span class="trail-here" aria-current="page">${esc(here)}</span>` : ''}</span>
  </div></nav>`);
}
function goBack() {
  if (sheetRenderer) { closeSheet(); return; }
  const { name, param } = route();
  const to = backTarget(name, param, navDepth(), NAV_SECTION);
  if (to.history) history.back(); else location.hash = to.hash;
}

// ——— Analytics (community mode): impressions, artwork views and profile visits of member work ———
// Each is sent once per day per work or page; the server counts each person once a day, ignores
// artists' own views, and never uses these for rankings.
const trackedToday = new Set();
const pendingEvents = [];
let flushTimer = null;
function guestKey() {
  try {
    let k = localStorage.getItem('abremi:guest-key');
    if (!k) { k = crypto.randomUUID(); localStorage.setItem('abremi:guest-key', k); }
    return k;
  } catch { return null; }
}
function track(kind, target) {
  if (!COMMUNITY || !target) return;
  const key = `${kind}:${target}:${new Date().toISOString().slice(0, 10)}`;
  if (trackedToday.has(key)) return;
  trackedToday.add(key);
  pendingEvents.push({ k: kind, t: target });
  if (pendingEvents.length >= 50) flushEvents();
  else flushTimer ||= setTimeout(flushEvents, 5000);
}
function flushEvents() {
  clearTimeout(flushTimer);
  flushTimer = null;
  if (!cloud?.recordEvents || !pendingEvents.length) return;
  const batch = pendingEvents.splice(0, 100);
  cloud.recordEvents(batch, me ? null : guestKey()).catch(() => {});
}
const trackArtwork = (kind, id) => { const w = world.artworkById[id]; if (w?.member && !isMine(w)) track(kind, id); };
const impressionObserver = COMMUNITY && 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { impressionObserver.unobserve(e.target); trackArtwork('impression', e.target.dataset.id); }
  }, { threshold: 0.5 })
  : null;
function observeImpressions() {
  if (!impressionObserver) return;
  impressionObserver.disconnect();
  $$('#view .art-frame[data-id], #view .rank-row[data-act=artwork][data-id]').forEach((el) => impressionObserver.observe(el));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) flushEvents(); });

function navigate() {
  // On a page with its own address (/privacy, a mistyped path), going to an app page moves to the home address.
  const hashName = location.hash.slice(1).split('?')[0].split('/')[0];
  if (pathView() && VIEWS[HASH_ALIASES[hashName] || hashName]) history.replaceState(history.state, '', `/${location.hash}`);
  markNavDepth();
  lastDepth = navDepth();
  closeSheet();
  closePopovers();
  closeSearch();
  const swap = () => {
    renderView();
    window.scrollTo(0, 0);
  };
  if (document.startViewTransition && !reducedMotion.matches) {
    // A transition can be skipped (e.g. the phone rotates mid-way); the new page still renders.
    const t = document.startViewTransition(swap);
    for (const p of [t.ready, t.finished, t.updateCallbackDone]) p?.catch(() => {});
  }
  else {
    swap();
    const v = $('#view');
    v.classList.remove('view-enter');
    void v.offsetWidth;
    v.classList.add('view-enter');
  }
}

// ——— Reactions (like / save / pass) ———
/** Where a contribution is tallied: this device (demo), the community (members), or nowhere (guests). */
function ensureDelta(id) {
  const target = !COMMUNITY ? state.deltas : me ? state.community.deltas : null;
  if (!target) return { likes: emptyRoleCounts(), saves: emptyRoleCounts(), reviews: { count: 0, ratingSum: 0 } };
  return (target[id] ||= { likes: emptyRoleCounts(), saves: emptyRoleCounts(), reviews: { count: 0, ratingSum: 0 } });
}

/** Send a write to the server; on failure, say so and reload the truth. */
function remote(task, failMessage = 'Could not save that. Check your connection.') {
  if (!cloud || !me) return;
  pendingWrites++;
  Promise.resolve()
    .then(task)
    .catch((e) => {
      toast(e?.message && !/fetch|network/i.test(e.message) ? e.message : failMessage);
      return resync();
    })
    .finally(() => { pendingWrites--; });
}

/** Move an artwork between none / like / super / pass, keeping influence deltas exact. */
function setReaction(art, next) {
  const id = art.id;
  const prev = state.interactions[id];
  if (prev === next) return;
  const before = standingOf(id);
  const pointsBefore = contributionOf(prev, state.interactionRoles?.[id]);
  const prevRole = state.interactionRoles?.[id] || state.user.role;
  if ((prev === 'like' || prev === 'super') && !(COMMUNITY && isMine(art))) {
    const d = ensureDelta(id);
    const bucket = prev === 'like' ? d.likes : d.saves;
    bucket[prevRole] = Math.max(0, (bucket[prevRole] || 0) - 1);
  }
  state.interactionRoles ||= {};
  const own = COMMUNITY && isMine(art); // your own likes are kept for you, but never count
  if (next) {
    const r = state.user.role;
    if (next === 'like' && !own) ensureDelta(id).likes[r]++;
    if (next === 'super' && !own) ensureDelta(id).saves[r]++;
    state.interactions[id] = next;
    state.interactionRoles[id] = r;
    if (next !== prev && !(prev === 'like' && next === 'super')) state.taste = updateTaste(state.taste, art, next);
  } else {
    delete state.interactions[id];
    delete state.interactionRoles[id];
  }
  // Remember how well-known the work was when you found it: the basis of your Taste Score.
  if ((next === 'like' || next === 'super') && !state.discoveries[id]) {
    state.discoveries[id] = { at: Date.now(), rankAt: before.rank, influenceAt: before.influence, style: art.style };
  }
  const added = own ? 0 : contributionOf(next, state.interactionRoles?.[id]) - pointsBefore;
  if (own && next && next !== 'pass' && !prev) toast('Kept for you. Your own admirations don’t count toward rankings.');
  if (added && counts()) {
    state.activity.push({ t: Date.now(), id, pts: added });
    if (state.activity.length > 600) state.activity.splice(0, state.activity.length - 600);
  }
  commit();
  if (added > 0 && counts()) influenceFeedback(added, before, standingOf(id), next === 'super');
  checkAchievements();
  if (COMMUNITY) { // every artwork in community mode (catalog or member upload) exists on the server
    if (me) remote(() => cloud.setReaction(id, next || null));
    else if (next === 'like' || next === 'super') nudgeSignIn('admirations');
  }
}

// ——— Influence, taste and achievements (all from real activity) ———
function contributionOf(kind, roleId) {
  const w = ROLE_WEIGHTS[roleId || state.user.role] || 1;
  return kind === 'like' ? w : kind === 'super' ? w * SAVE_MULTIPLIER : 0;
}

let rankCache = null;
function currentRanks() {
  if (!rankCache || rankCache.world !== world) rankCache = { world, map: rankMap(world.topArtworks()) };
  return rankCache.map;
}

function standingOf(id) {
  return { rank: currentRanks()[id] ?? world.artworks.length, influence: world.influence[id] ?? 0 };
}

/** "+3 Influence added", plus the work's climb when your vote moved it. */
function influenceFeedback(points, before, after, superLike = false) {
  const chip = document.createElement('div');
  chip.className = 'influence-chip';
  const climbed = before.rank - after.rank;
  chip.innerHTML = `${superLike ? 'Treasured · ' : ''}<b>+${points}</b> Influence added${climbed > 0 ? `<span>↑ ${climbed} to No. ${after.rank}</span>` : ''}`;
  document.body.append(chip);
  setTimeout(() => chip.remove(), 2200);
}

function myDiscoveries() {
  return Object.entries(state.discoveries)
    .filter(([id]) => (state.interactions[id] === 'like' || state.interactions[id] === 'super') && world.artworkById[id])
    .map(([id, d]) => ({ id, ...d }));
}

function standingsNow() {
  const ranks = currentRanks();
  return { rankOf: (id) => ranks[id] ?? null, influenceOf: (id) => world.influence[id] ?? 0, total: world.artworks.length };
}

function myTaste() {
  return tasteScore(myDiscoveries(), standingsNow());
}

function followersTotal(artistId) {
  const a = world.artistById[artistId];
  return a ? Object.values(world.followersOf(a)).reduce((x, y) => x + y, 0) : 0;
}

// Community mode: achievements are earned on the server (with evidence and public criteria);
// demo mode keeps the on-device ones.
let serverAchievements = { defs: null, earned: [] };
async function loadAchievements() {
  if (!cloud?.achievementDefinitions) return;
  try {
    const [defs, earned] = await Promise.all([
      serverAchievements.defs ? null : cloud.achievementDefinitions(),
      me ? cloud.myAchievements() : [],
    ]);
    if (defs) serverAchievements.defs = Object.fromEntries(defs.map((d) => [d.code, { label: d.label, desc: d.criteria, audience: d.audience }]));
    serverAchievements.earned = earned || [];
    // Season places are defined when a season closes: take their labels from what you earned.
    for (const a of serverAchievements.earned) if (a.label && !serverAchievements.defs[a.code]) serverAchievements.defs[a.code] = { label: a.label, desc: a.criteria, audience: a.audience || 'member' };
    if (me) loadStreak();
    if (me) checkAchievements();
  } catch { /* older database without achievements: nothing to show */ }
}
// ——— Art Battle streak (community mode; computed by the server) ———
let myStreak = null;
async function loadStreak() {
  if (!cloud?.myBattleStreak || !me) return;
  try { myStreak = await cloud.myBattleStreak(); } catch { myStreak = null; return; }
  const slot = $('#streak-slot'); // update in place: a full re-render would wipe forms on the page
  if (slot) slot.innerHTML = streakCardHTML();
}
function streakCardHTML() {
  if (!COMMUNITY || !me || !myStreak) return '';
  const s = myStreak;
  const next = STREAK_MILESTONES.find((n) => n > s.best);
  const note = s.current && !s.today ? t('Vote today to keep it going.') : s.today ? t('You’ve voted today.') : t('Vote in the Art Battle to start one.');
  return `<section class="panel streak-panel">
    <p class="eyebrow">${t('Art Battle streak')}</p>
    <p class="influence-total">${s.current}<small> ${s.current === 1 ? t('day') : t('days')}</small></p>
    <p class="muted">${esc(note)} ${tn(s.best, 'Best: {n} day.', 'Best: {n} days.')}${next ? ` ${t('Next milestone: {n} days.', { n: next })}` : ''}</p>
    <p class="fine">${s.grace_used ? t('One vote a day (UTC) keeps it going; one missed day a week is forgiven, and you’ve used this week’s.') : t('One vote a day (UTC) keeps it going; one missed day a week is forgiven.')}</p>
  </section>`;
}

/** { code: { label, desc } } for the achievements this mode uses. */
const achievementCatalog = () => (COMMUNITY ? serverAchievements.defs || {} : ACHIEVEMENTS);

function myAchievements(taste = myTaste()) {
  if (COMMUNITY) return me ? serverAchievements.earned.map((a) => a.code) : [];
  return earnedAchievements({
    discoveries: myDiscoveries(),
    now: standingsNow(),
    collections: state.collections,
    taste,
    follows: Object.fromEntries(Object.keys(state.follows).filter((id) => state.followMeta[id]).map((id) => [id, state.followMeta[id]])),
    followersNow: followersTotal,
  });
}

let celebrating = false;
const celebrationQueue = [];
function checkAchievements() {
  const fresh = myAchievements().filter((a) => !state.achievementsSeen.includes(a));
  if (!fresh.length) return;
  state.achievementsSeen.push(...fresh);
  saveState(state);
  celebrationQueue.push(...fresh);
  if (!celebrating) nextCelebration();
}

function nextCelebration() {
  const id = celebrationQueue.shift();
  if (!id) { celebrating = false; return; }
  celebrating = true;
  const a = achievementCatalog()[id];
  if (!a) { nextCelebration(); return; }
  const el = document.createElement('div');
  el.className = 'celebrate';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="celebrate-card"><span class="celebrate-mark">${AbremiSymbol(30)}</span>
    <p class="eyebrow">Achievement unlocked</p><h3 class="display-sm">${esc(a.label)}</h3><p>${esc(a.desc)}</p>
    <span class="sparks" aria-hidden="true">${'<i></i>'.repeat(10)}</span></div>`;
  let closed = false;
  const done = () => {
    if (closed) return;
    closed = true;
    el.classList.add('out');
    setTimeout(() => { el.remove(); nextCelebration(); }, 260);
  };
  el.addEventListener('click', done);
  document.body.append(el);
  setTimeout(done, 3600);
}

function react(art, kind) {
  const prev = reactionOf(art.id);
  const purchased = state.purchases.some((p) => p.artworkId === art.id);
  let next;
  if (kind === 'like') next = prev === 'like' || prev === 'super' ? null : 'like';
  else next = prev === 'super' ? 'like' : 'super';
  if (purchased && prev === 'super') return toast('Purchased works stay in your collection.');
  setReaction(art, next);
  if (next === 'super' && !counts()) toast(`Treasured “${art.title}”`);
  else if (next === 'like' && !counts() && nudgeSignIn.done) toast(t('Admired'));
  syncReactionButtons(art.id);
  if (next && currentView() === 'discover') setTimeout(maybeAskInterests, 450);
}

function syncReactionButtons(id) {
  const r = reactionOf(id);
  $$(`[data-act="react"][data-id="${id}"]`).forEach((b) => {
    const on = b.dataset.v === 'like' ? r === 'like' || r === 'super' : r === 'super';
    const changed = b.classList.contains('is-on') !== on;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
    if (changed && on && !reducedMotion.matches) {
      b.classList.remove('pop');
      void b.offsetWidth;
      b.classList.add('pop');
    }
  });
  if (['collections', 'profile'].includes(currentView())) renderView();
  refreshSheet();
}

// ——— Home ———
// ——— Cultural signals for artists (cached per world) ———
let insightCache = null;
function artistInsights() {
  if (insightCache?.world === world) return insightCache;
  const prev = (COMMUNITY ? baselineRanks()?.artist : state.snapshot?.prev?.artist) || null;
  const influenceOf = {}, cred = {};
  for (const a of world.artists) {
    const works = world.worksByArtist[a.id] || [];
    const agg = { likes: emptyRoleCounts(), saves: emptyRoleCounts(), reviews: { count: 0, ratingSum: 0 } };
    for (const w of works) {
      const c = world.countsOf(w);
      for (const r of Object.keys(agg.likes)) { agg.likes[r] += c.likes[r] || 0; agg.saves[r] += c.saves[r] || 0; }
      agg.reviews.count += c.reviews?.count || 0;
      agg.reviews.ratingSum += c.reviews?.ratingSum || 0;
    }
    influenceOf[a.id] = works.reduce((s, w) => s + world.influence[w.id], 0);
    cred[a.id] = credibility(agg);
  }
  const mom = Object.fromEntries(world.artists.map((a) => [a.id, momentum(influenceOf[a.id], followersTotal(a.id))]));
  const pct = percentiles(Object.values(mom));
  const signals = {};
  for (const a of world.artists) {
    signals[a.id] = artistSignals({
      rankDelta: prev && prev[a.id] != null ? prev[a.id] - world.globalArtistRanks[a.id] : null,
      momentumPercentile: pct(mom[a.id]),
      collectorShare: cred[a.id].collectorShare,
      globalRank: world.globalArtistRanks[a.id],
      debutYear: a.debutYear,
      currentYear: CURRENT_YEAR,
    });
  }
  insightCache = { world, signals, cred, mom, pct };
  return insightCache;
}

function signalChips(artistId, { compact = false } = {}) {
  const list = artistInsights().signals[artistId] || [];
  return list.map((k) => `<span class="signal signal-${k}" title="${esc(t(SIGNALS[k].desc))}">${SIGNALS[k].icon}${compact ? '' : ` ${t(SIGNALS[k].label)}`}</span>`).join('');
}

const credOf = (w) => credibility(world.countsOf(w)).share;

/** Today's Daily Masterpiece, fixed for the day once revealed on this device. */
function todaysMasterpiece() {
  const today = dayKey();
  const kept = state.masterpiece?.day === today && world.artworkById[state.masterpiece.id];
  if (kept) {
    const ranks = currentRanks();
    return { artwork: kept, rank: ranks[kept.id], day: today, revealAt: (() => { const d = new Date(); d.setHours(24, 0, 0, 0); return d; })() };
  }
  const pick = dailyMasterpiece(world.topArtworks().filter((r) => r.rank != null && !isMine(r.item)), credOf, new Date());
  if (pick) { state.masterpiece = { day: today, id: pick.artwork.id }; saveState(state); }
  return pick;
}

const countdown = (ts) => `<b class="countdown" data-countdown="${ts}">${formatCountdown(ts - Date.now())}</b>`;
function formatCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

function masterpieceHTML(mp, { compact = false } = {}) {
  if (!mp) return '';
  const w = mp.artwork, a = artistOf(w);
  const c = credibility(world.countsOf(w));
  const r = reactionOf(w.id);
  const date = formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' });
  return `<section class="masterpiece${compact ? ' is-compact' : ''} spotlight" aria-label="${t('Daily Masterpiece')}">
    <button class="mp-frame" data-act="artwork" data-id="${w.id}" aria-label="${esc(t('View {title}', { title: w.title }))}">${ArtImage(w, { full: true })}</button>
    <div class="mp-body">
      <p class="eyebrow mp-eyebrow">${AbremiSymbol(14)} ${t('Daily Masterpiece')} · ${esc(date)}</p>
      <h2 class="display-md">${esc(w.title)}</h2>
      <button class="artist-line" data-act="artist" data-id="${a.id}">${Avatar(a, 'sm')}<span><b>${esc(a.name)}</b><small>${esc(countryName(a.country))}</small></span></button>
      <ul class="mp-why">
        <li><span>${t('Standing')}</span><b>${t('No. {n} worldwide', { n: mp.rank })}</b></li>
        <li><span>${t('Credibility')}</span><b>${t('{pct}% from critics & collectors', { pct: Math.round(c.share * 100) })}</b></li>
        <li><span>${t('Work')}</span><b>${esc(w.medium)} · ${w.year}</b></li>
      </ul>
      <p class="mp-note">${t('Chosen each day from the 60 most influential works, favouring those critics and collectors rate highest.')}</p>
      <div class="mp-actions">
        <button class="btn btn-icon${r === 'like' || r === 'super' ? ' is-on' : ''}" data-act="react" data-v="like" data-id="${w.id}" aria-pressed="${r === 'like' || r === 'super'}" aria-label="${t('Admire')}">${Icon('admire', { size: 18 })}</button>
        ${PremiumButton('Add to collection', { act: 'add-to-collection', variant: 'secondary', icon: 'folderPlus', attrs: `data-id="${w.id}"` })}
        <span class="mp-next">${Icon('clock', { size: 16 })} ${t('Next reveal in')} ${countdown(mp.revealAt.getTime())}</span>
      </div>
    </div>
  </section>`;
}

// ——— Home ———
function renderHome(root) {
  const top = world.topArtworks();
  const mp = todaysMasterpiece();
  if (mp && state.masterpieceSeen !== mp.day) { state.masterpieceSeen = mp.day; saveState(state); }
  // With Originals on, a painting from A Life in Pictures hangs at the top, lit like a gallery wall
  // (one a day); otherwise Today's Masterpiece leads, as before.
  const hung = originalsOn() ? heroOriginal(catalog(), Math.floor(Date.now() / 864e5)) : null;
  // First visit, before the server says which picture leads: show the lit wall with nothing on it yet.
  const heroPending = COMMUNITY && !featuresKnown && !rememberedFeatures;
  const heroArt = hung || mp?.artwork || curated(top.map((r) => r.item))[0] || top[0].item;
  const nothingRanked = COMMUNITY && top[0]?.rank == null;
  const feedSource = homeFeed.mode === 'following'
    ? catalog().filter((w) => state.follows[w.artistId]).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0) || world.influence[b.id] - world.influence[a.id])
    : homeFeed.mode === 'new'
    ? catalog().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0) || b.year - a.year || world.influence[b.id] - world.influence[a.id])
    : top.map((r) => r.item);
  const feed = curated(feedSource).filter((w) => !homeFeed.category || w.category === homeFeed.category).slice(0, 8);
  const ins = artistInsights();
  const rising = membersFirst(world.artists.filter((a) => !a.isMe && ins.signals[a.id]?.includes('rising'))
    .sort((a, b) => ins.mom[b.id] - ins.mom[a.id])).slice(0, 4);
  if (!battlePair) newBattle();
  const countries = countryBoard().slice(0, 5);
  const members = COMMUNITY ? shownMembers(state.community?.members || 0) : 0;
  const proof = members
    ? tn(members, '{n} member shaping the rankings', '{n} members shaping the rankings').replace(String(members), fmt(members))
    : COMMUNITY ? '' : t('{artists} artists · {countries} countries · {works} works', { artists: fmt(world.artists.filter((a) => !a.isMe).length), countries: COUNTRIES.length, works: fmt(catalog().length) });

  root.innerHTML = `<div class="home">
    <section class="hero landing">
      <div class="landing-art spotlight${hung ? ' is-hung' : ''}${heroPending ? ' is-pending' : ''}">
        <button class="landing-frame" data-act="artwork" data-id="${heroArt.id}" aria-label="${esc(t('View {title}', { title: heroArt.title }))}">${ArtImage(heroArt, { eager: true })}</button>
        ${hung ? `<p class="landing-label"><i>${esc(hung.title)}</i> · ${t('Abremi Originals')}</p>` : ''}
      </div>
      <div class="landing-copy shell">
        <p class="eyebrow">${t('A new generation of art discovery')}</p>
        <h1 class="display-hero">${t('Discover Art.')}<br><span class="gold-serif">${t('Shape Culture.')}</span></h1>
        <p class="lede">${t('Swipe. Collect. Support.')}<br>${t('The global art discovery platform.')}</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="${swipeOn() ? '#swipe' : '#discover'}"><span>${t('Start Exploring')}</span>${Icon('arrow', { size: 18 })}</a>
          <a class="text-link" href="#shop">${t('Shop original art')}</a>
        </div>
        ${proof ? `<p class="landing-proof">${esc(proof)}</p>` : ''}
        ${pwa?.status().available ? `<button class="link-arrow get-app" data-act="pwa-install">${Icon('download', { size: 16 })} ${t('Get the Abremi app')}</button>` : ''}
      </div>
    </section>

    <div class="shell">
      ${quickLinksHTML([['#shop', 'collection', 'Shop original art', true], ['#auctions', 'clock', 'Live auctions', true], ['#discover', 'compass', 'Discover', false],
        ['#community', 'user', 'Community', false], ['#battle', 'swords', 'Arena', false], ['#charts', 'chart', 'Rankings', false],
        ...(featureOn('discovery_loop') ? [['#taste', 'compass', t('Find your taste'), false]] : [])])}
      ${welcomed() ? '' : welcomeCardHTML()}
      ${masterpieceHTML(mp)}
      ${foundingHTML()}
      ${COMMUNITY ? (radar.drops ? dropsSection(radar.drops, { image: storageImage }) : (loadDrops(), '')) : ''}
      ${emergingHTML()}

      ${rising.length ? `<section class="section">
        ${SectionHeader({ eyebrow: 'Discover them first', title: 'Rising artists', action: `<a class="link-arrow" href="#artists">${t('All artists')} ${Icon('arrow', { size: 16 })}</a>` })}
        <div class="artist-grid">${rising.map((a) => ArtistCard(a, { cover: coverOf(a.id), following: !!state.follows[a.id], rank: world.globalArtistRanks[a.id], signals: signalChips(a.id) })).join('')}</div>
      </section>` : ''}

      <section class="section">
        ${SectionHeader({ eyebrow: 'Discover', title: homeFeed.mode === 'following' ? 'From artists you follow' : homeFeed.mode === 'new' ? 'New discoveries' : nothingRanked && originalsOn() ? 'Abremi Originals' : nothingRanked ? 'Sample works' : 'Trending now', action: `<div class="seg seg-sm" role="tablist">
          <button role="tab" class="${homeFeed.mode === 'trending' ? 'is-on' : ''}" aria-selected="${homeFeed.mode === 'trending'}" data-act="home-mode" data-v="trending">${t('Trending')}</button>
          <button role="tab" class="${homeFeed.mode === 'new' ? 'is-on' : ''}" aria-selected="${homeFeed.mode === 'new'}" data-act="home-mode" data-v="new">${t('New')}</button>
          <button role="tab" class="${homeFeed.mode === 'following' ? 'is-on' : ''}" aria-selected="${homeFeed.mode === 'following'}" data-act="home-mode" data-v="following">${t('Following')}</button></div>` })}
        ${CategoryFilter(CATEGORIES, homeFeed.category, { act: 'home-cat', allLabel: t('All'), pills: true })}
        ${feed.length ? ArtworkGrid(feed.map((w) => card(w))) : homeFeed.mode === 'following'
          ? EmptyState({ icon: 'user', title: Object.keys(state.follows).length ? 'Nothing from them here yet' : 'Follow artists to see their work here', body: 'Newest works from the artists you follow appear first.', action: `<a class="btn btn-secondary" href="#artists"><span>${t('Find artists')}</span></a>` })
          : EmptyState({ title: 'Nothing here yet', body: 'Try another medium.' })}
        <div class="section-foot"><a class="link-arrow" href="#explore">${t('Explore all works')} ${Icon('arrow', { size: 16 })}</a></div>
      </section>
      ${homePostsHTML()}

      <section class="section battle-section">
        ${SectionHeader({ eyebrow: 'Art Battle', title: 'Vote for your favourite masterpiece', action: `<a class="link-arrow" href="#battle">${t('Open the arena')} ${Icon('arrow', { size: 16 })}</a>` })}
        ${battleArenaHTML(true)}
      </section>

      <section class="section home-boards">
        <div>
          ${SectionHeader({ eyebrow: 'Rankings', title: 'Top artworks worldwide', action: `<a class="link-arrow" href="#charts">${t('See all')} ${Icon('arrow', { size: 16 })}</a>` })}
          <ol class="rank-list">${top.slice(0, 5).map((r) => rankRow(r, 'art', undefined)).join('')}</ol>
        </div>
        <div>
          ${SectionHeader({ eyebrow: 'Countries', title: 'Cultural influence by country', action: `<button class="link-arrow" data-act="charts-goto" data-v="countries">${t('All countries')} ${Icon('arrow', { size: 16 })}</button>` })}
          <ol class="rank-list">${countries.map(countryRow).join('')}</ol>
        </div>
      </section>
    </div>
  </div>`;
}

// ——— Languages ———
/** Five language buttons (each named in its own language). */
function langPickerHTML(id) {
  const now = getLang();
  return `<div class="lang-picker" id="${id}" role="group" aria-label="${t('Language')}">${Icon('globe', { size: 14 })}${LANGS.map((l) => `<button class="lang-btn${l.code === now ? ' is-on' : ''}" data-act="set-lang" data-v="${l.code}" lang="${l.code === 'zh' ? 'zh-Hans' : l.code}" aria-pressed="${l.code === now}">${l.label}</button>`).join('')}</div>`;
}
/** The page shell (menus, tab bar) is plain HTML: translate the parts marked data-i18n. */
function applyStaticText() {
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.dataset.en ??= el.textContent.trim();
    el.textContent = t(el.dataset.en);
  }
  for (const attr of ['aria-label', 'title']) {
    for (const el of document.querySelectorAll(`[data-i18n-${attr}]`)) el.setAttribute(attr, t(el.getAttribute(`data-i18n-${attr}`)));
  }
  const code = $('#lang-code');
  if (code) code.textContent = getLang().toUpperCase();
  const list = $('#lang-menu');
  if (list) {
    const now = getLang();
    list.innerHTML = `<p class="popover-title">${t('Language')}</p>${LANGS.map((l) => `<button role="menuitemradio" class="lang-option${l.code === now ? ' is-on' : ''}" aria-checked="${l.code === now}" data-act="set-lang" data-v="${l.code}" lang="${l.code === 'zh' ? 'zh-Hans' : l.code}"><span>${l.label}</span>${l.code === now ? Icon('check', { size: 16 }) : ''}</button>`).join('')}`;
  }
}

function footerHTML() {
  return `<footer class="footer"><span class="abremi-logo">${AbremiSymbol(20)}<span class="brand-word">Abremi</span></span><span>${t('Discover art. Shape culture.')}</span>
    <nav class="footer-links" aria-label="${t('More')}"><a href="#join">${t('For artists')}</a><a href="#index">${t('The Index')}</a><a href="#opportunities">${t('Opportunities')}</a><a href="#plans">${t('Plans')}</a>${COMMUNITY ? `<button class="link" data-act="feedback-open">${t('Send feedback')}</button>` : ''}<button class="link" data-act="about">${t('About')}</button></nav>
    <nav class="footer-links footer-legal" aria-label="${t('Legal')}"><a href="/privacy">${t('Privacy')}</a><a href="/terms">${t('Terms')}</a><a href="/contact">${t('Contact')}</a></nav>
    <span class="footer-copy">© 2026 Abremi</span>
    ${langPickerHTML('footer-lang')}</footer>`;
}

// ——— Discover: many styles at once ———
const DISCOVER_LABELS = { oil: 'Painting', photography: 'Photography', digital: 'Digital Art', sculpture: 'Sculpture', street: 'Street Art', mixed: 'Mixed Media', illustration: 'Illustration', ai: 'AI Art', nft: 'NFT' }; // translated where shown

function discoverRowHTML({ key, eyebrow = '', title, note = '', tag = '', works }) {
  if (!works.length) return '';
  return `<section class="discover-row" data-row="${esc(key)}">
    <header class="discover-row-head">
      ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
      <h2 class="display-sm">${title}${tag}</h2>
      ${note ? `<p class="muted discover-row-note">${note}</p>` : ''}
    </header>
    <div class="art-rail" role="list">${works.map((w) => `<div class="art-rail-item" role="listitem">${ArtworkCard(w, { artist: artistOf(w), reaction: reactionOf(w.id) })}</div>`).join('')}</div>
  </section>`;
}

function renderDiscover(root) {
  if (COMMUNITY) loadFounding();
  if (showsOn()) freshShows();
  const order = ['oil', 'photography', 'digital', 'sculpture', 'street', 'mixed', 'illustration', 'ai', 'nft'];
  const cats = order.map((id) => ({ id, label: DISCOVER_LABELS[id] || categoryById[id].label })); // CategoryFilter translates labels
  const interests = interestsOf({ mine: world.artworks.filter(isMine), taste: state.taste });
  for (const m of loop.interests?.mediums || []) interests.categories[m] = Math.max(interests.categories[m] || 0, 2);
  // Plan badges come from the server (plan_badges), never from this device.
  const rows = discoverRows({ artworks: catalog(), featuredArtists: founding.ids, paidArtists: Object.keys(member.badges || {}),
    interests, category: discover.category });
  const styles = rows.styles.slice(0, discover.styles);
  const body = arrangeDiscover({
    featured: discoverRowHTML({ key: 'featured', eyebrow: t('Chosen by Abremi'), title: t('Featured on Abremi'), works: rows.featured,
      note: t('Picked by our team. It doesn’t affect rankings.') }),
    subscribers: discoverRowHTML({ key: 'subscribers', eyebrow: t('Abremi members'), title: t('From Pro and Elite artists'), works: rows.subscribers,
      tag: ` <span class="tag discover-paid-tag">${t('Paid plan')}</span>`,
      note: t('Artists on a paid Abremi plan. A plan only puts work in this row: it never changes the other rows or the rankings.') }),
    forYou: discoverRowHTML({ key: 'for-you', eyebrow: t('Your taste'), title: t('Picked for you'), works: rows.forYou,
      note: t('From the styles and mediums you admire and asked to see.') }),
    // New from our artists (switch follow_news): members' newest works, newest first, two per artist.
    fresh: featureOn('follow_news') ? discoverRowHTML({ key: 'new-from-artists', eyebrow: t('Just posted'), title: t('New from our artists'),
      works: newFromArtists({ artworks: catalog(), artists: world.artists, category: discover.category }),
      note: t('The newest work from Abremi artists, newest first. Not ranked.') }) : '',
    // A Life in Pictures: the Originals series from the founder's own story (only when Originals are on).
    life: discoverRowHTML({ key: 'life', eyebrow: t('Abremi Originals'), title: t('A Life in Pictures'),
      works: catalog().filter((w) => w.series === 'life' && (!discover.category || w.category === discover.category)),
      note: t('Growing up in Santo Domingo, young fatherhood and the U.S. Army: twelve works from the founder’s own story.') }),
    styles: styles.map((r) => discoverRowHTML({ key: `style-${r.style}`, eyebrow: t('Style'), title: esc(t(r.style)), works: r.works })),
  }).join('');
  root.innerHTML = `<div class="shell discover">
    <header class="page-head discover-head">
      <p class="eyebrow">${t('Discover')}</p>
      <h1 class="display-md">${t('Art in every style')}</h1>
      <p class="muted">${t('Browse many styles at once. Tap a work to see it, or admire and treasure it right here.')}</p>
      <a class="link-arrow" href="#movements">${t('Art movements')} ${Icon('arrow', { size: 14 })}</a>
      ${swipeOn() ? `<a class="btn btn-primary discover-swipe" href="#swipe">${Icon('compass', { size: 18 })}<span>${t('Swipe through art')}</span></a>` : ''}
      ${museumOn() ? `<a class="btn btn-secondary discover-hall" href="#hall">${Icon('grid', { size: 18 })}<span>${t('Walk the Gallery Hall')}</span></a>` : ''}
    </header>
    ${CategoryFilter(cats, discover.category, { act: 'discover-cat', allLabel: t('All'), pills: true })}
    ${showsOn() ? showsRowHTML(showItems().slice(0, 6)) : ''}
    ${body || EmptyState({ title: 'Nothing here yet', body: 'Try another medium.' })}
    ${rows.styles.length > styles.length ? `<div class="discover-more">${PremiumButton('More styles', { act: 'discover-more', variant: 'secondary' })}</div>` : ''}
  </div>`;
}

// ——— Exhibitions (switch curated_shows, 0056) ———
const shows = { list: null, at: 0, loading: false, step: new Map(), edit: null, ids: [], error: '' };
const showsOn = () => COMMUNITY && featureOn('curated_shows') && !!cloud?.curatedShows;
async function loadShows() {
  if (!cloud?.curatedShows || shows.loading) return;
  shows.loading = true;
  try { shows.list = await cloud.curatedShows(); } catch { shows.list ||= []; }
  shows.at = Date.now();
  shows.loading = false;
  if (['discover', 'shows', 'show', 'admin'].includes(currentView())) renderView();
}
const freshShows = () => { if (shows.list == null || Date.now() - shows.at > 60_000) setTimeout(loadShows, 0); };
const curatedHidden = () => { const shown = new Set(curated(world.artworks).map((w) => w.id)); return (w) => !shown.has(w.id); };
/** Published shows with something to see, each with its visible works. */
function showItems() {
  const hidden = curatedHidden();
  return visibleShows(shows.list, world.artworkById, hidden).map((show) => ({ show, works: showWorks(show, world.artworkById, hidden) }));
}
const workLine = (w) => `${w.medium || t(categoryById[w.category]?.label || '')}${w.year ? `, ${w.year}` : ''}`;

function renderShows(root) {
  if (!showsOn()) return renderNotFound(root);
  freshShows();
  if (shows.list == null) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3 })}</div>`; return; }
  root.innerHTML = showsPageHTML(showItems());
}

function renderShow(root) {
  if (!showsOn()) return renderNotFound(root);
  freshShows();
  if (shows.list == null) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 1 })}</div>`; return; }
  const id = route().param;
  const item = showItems().find((x) => x.show.id === id);
  if (!item) return renderNotFound(root);
  const step = Math.min(shows.step.get(id) || 0, item.works.length + 1);
  root.innerHTML = showRoomHTML({ ...item, step, artistOf, label: workLine });
}

/** Move through the show on screen: -1 back, 1 forward. */
function showGo(dir) {
  const id = route().param;
  const item = showItems().find((x) => x.show.id === id);
  if (!item) return;
  const next = showStep(shows.step.get(id) || 0, dir, item.works.length);
  if (next === (shows.step.get(id) || 0)) return;
  shows.step.set(id, next);
  renderView();
  window.scrollTo({ top: 0 });
}

function showsAdminSection() {
  if (!showsOn()) return '';
  freshShows();
  return `<section class="section section-tight" id="admin-shows">${SectionHeader({ eyebrow: t('Discover'), title: t('Exhibitions') })}
      <p class="muted">${t('Put together a show from works already on Abremi. Members walk through it one work at a time. Shows never change rankings.')}</p>
      ${showsAdminHTML({ list: shows.list, edit: shows.edit, ids: shows.ids, byId: world.artworkById, artistOf, error: shows.error })}</section>`;
}
/** The works matching the search box under the form (first 40). */
function showSearch(q) {
  const box = $('#show-results');
  if (!box) return;
  const words = q.trim().toLowerCase();
  if (!words) { box.innerHTML = ''; return; }
  const found = world.artworks.filter((w) => `${w.title} ${artistOf(w)?.name || ''}`.toLowerCase().includes(words)).slice(0, 40);
  box.innerHTML = showResultsHTML(found, shows.ids, artistOf);
}
function showFormKeep(fn) {
  const f = $('#show-form');
  const draft = f ? { title: f.elements.title.value, intro: f.elements.intro.value, published: f.elements.published.checked, q: $('#show-search')?.value || '' } : null;
  fn();
  renderView();
  const g = $('#show-form');
  if (draft && g) {
    g.elements.title.value = draft.title; g.elements.intro.value = draft.intro; g.elements.published.checked = draft.published;
    $('#show-search').value = draft.q; showSearch(draft.q);
  }
}

// ——— Museum sound (switch museum_sound, 0058): optional quiet room tone in museum rooms ———
const roomSound = { on: false };
/** Shows the Sound button in a room (and keeps the sound going if the member turned it on); stops it elsewhere. */
function syncRoomSound(name = currentView()) {
  const inRoom = featureOn('museum_sound') && ROOM_VIEWS.has(name) && !!$('#view .show-room, #view .museum-room');
  let btn = $('#room-sound');
  if (!inRoom) { btn?.remove(); if (roomSound.on) { stopRoomSound(); roomSound.on = false; } return; }
  if (soundWanted() && !roomSound.on) {
    roomSound.on = true; // optimistic; corrected below if the browser needs a tap first
    startRoomSound().then((ok) => { if (!ok) { roomSound.on = false; } drawRoomSoundButton(); });
  }
  drawRoomSoundButton();
}
function drawRoomSoundButton() {
  const old = $('#room-sound');
  const html = roomSoundButtonHTML(roomSound.on);
  if (old) { old.outerHTML = html; return; }
  // In the room's own top bar, so it never covers a work or its label.
  const bar = $('#view .show-top, #view .museum-room-head');
  if (bar) bar.insertAdjacentHTML('beforeend', html); else document.body.insertAdjacentHTML('beforeend', html);
}
async function toggleRoomSound() {
  if (roomSound.on) { stopRoomSound(); roomSound.on = false; setSoundWanted(false); }
  else { roomSound.on = await startRoomSound(); setSoundWanted(roomSound.on); if (!roomSound.on) toast(t('This browser can’t play sound here.')); }
  drawRoomSoundButton();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (roomSound.on) stopRoomSound(); }
  else if (roomSound.on) startRoomSound();
});

// ——— Artwork & artist modals ———
function artworkSheet(id) {
  sheetArtworkId = id;
  const w = world.artworkById[id];
  const a = artistOf(w);
  const counts = world.countsOf(w);
  const rows = influenceBreakdown(counts);
  const max = Math.max(1, ...rows.map((r) => r.points));
  const globalRank = world.topArtworks().find((r) => r.item.id === id)?.rank;
  const countryRank = world.topArtworks({ country: a.country }).find((r) => r.item.id === id)?.rank;
  const catRank = world.topArtworks({ category: w.category }).find((r) => r.item.id === id)?.rank;
  const r = reactionOf(id);
  const avg = counts.reviews.count ? (counts.reviews.ratingSum / counts.reviews.count).toFixed(1) : '—';
  const myReview = state.reviews.find((x) => x.artworkId === id);
  const following = !!state.follows[a.id];
  const details = featureOn('artwork_details');
  const sib = details ? siblings(curated(world.artworks), w) : null;
  return `${details ? artworkTopHTML({ categoryId: w.category, categoryLabel: categoryById[w.category].label, artist: a, ...sib }) : ''}<div class="detail-grid">
    <figure class="detail-figure">
      <div class="detail-art">${ArtImage(w, { eager: true })}</div>
      ${nudityNoteHTML(w)}
      <figcaption class="wall-label detail-label"><i class="art-title">${esc(w.title)}</i><span class="art-artist">${esc(a.name)}</span><span class="art-meta">${esc(w.original ? t(w.medium) : w.medium)}${w.year ? `, ${w.year}` : ''}</span></figcaption>
    </figure>
    <div class="detail-body">
      <p class="eyebrow">${esc(t(categoryById[w.category].label))} · <a class="eyebrow-link" href="#movement/${styleSlug(w.style)}">${esc(t(w.style))}</a></p>
      <h2 class="display-md" id="modal-title">${esc(w.title)}</h2>
      ${w.sample ? SampleNote('artwork', w) : ''}
      <div class="panel-artist">
        <button class="artist-line" data-act="artist" data-id="${a.id}">${Avatar(a, 'sm')}<span><b>${esc(a.name)}${verifiedBadge(a.id)}</b><small>${esc(countryName(a.country))}</small></span></button>
        ${a.isMe ? '' : `<button class="follow-btn${following ? ' is-on' : ''}" data-act="follow" data-id="${a.id}" aria-pressed="${following}">${following ? t('Following') : t('Follow')}</button>`}
      </div>
      ${w.story ? `<p class="eyebrow life-series">${t('From the series A Life in Pictures')}</p><p class="artwork-description">${esc(t(w.story))}</p>` : w.description ? `<p class="artwork-description">${esc(w.description)}</p>` : ''}
      <dl class="spec">
        <div><dt>${t('Medium')}</dt><dd>${esc(w.original ? t(w.medium) : w.medium)}</dd></div>
        <div><dt>${t('Year')}</dt><dd>${w.year}</dd></div>
        ${w.dimensions ? `<div><dt>${t('Size')}</dt><dd>${esc(w.dimensions)}</dd></div>` : ''}
        ${w.editionSize ? `<div><dt>${t('Edition')}</dt><dd>${t('Prints, edition of {size} · {left} left', { size: w.editionSize, left: Math.max(0, w.editionSize - (w.editionsSold || 0)) })}</dd></div>` : ''}
        ${w.original ? `<div><dt>${t('Mood')}</dt><dd>${esc(t(moodOf(w.style)))}</dd></div>
        <div><dt>${t('Format')}</dt><dd>${t('Digital file or print, arranged with you')}</dd></div>
        <div><dt>${t('Price')}</dt><dd>${t('On request')}</dd></div>` : ''}
        ${w.sample ? '' : `<div><dt>${forSale(w) ? t('Price') : t('Availability')}</dt><dd>${forSale(w) ? (w.availability === 'on_request' ? t('On request') : money(w.price)) : esc(t(AVAILABILITY[w.availability]))}</dd></div>`}
      </dl>
      ${featureOn('artist_insights') && w.member && !w.sample ? (() => { const u = imageUseOf(a.id); return imageUseLineHTML(u.policy, u.loading); })() : ''}
      ${COMMUNITY && w.member ? `<div class="movement-slot" data-movement-slot="${id}">${movementSlotHTML(w)}</div>` : ''}
      <div class="detail-actions">
        <button class="btn btn-icon${r === 'like' || r === 'super' ? ' is-on' : ''}" data-act="react" data-v="like" data-id="${id}" aria-pressed="${r === 'like' || r === 'super'}" aria-label="${t('Admire')}">${Icon('admire', { size: 18 })}</button>
        <button class="btn btn-icon${r === 'super' ? ' is-on' : ''}" data-act="react" data-v="super" data-id="${id}" aria-pressed="${r === 'super'}" aria-label="${t('Treasure')}">${Icon('treasure', { size: 18 })}</button>
        ${w.original ? PremiumButton('Inquire', { act: 'original-inquire', icon: 'mail', attrs: `data-id="${id}"` }) : ''}
        ${w.sample || !forSale(w) ? '' : PremiumButton(state.purchases.some((p) => p.artworkId === id) ? 'Purchased' : w.availability === 'on_request' ? 'Inquire' : `${t('Inquire')} · ${money(w.price)}`, { act: 'buy', attrs: `data-id="${id}"` })}
        ${canBuy(w) ? PremiumButton(w.editionSize ? `${t('Buy a print')} · ${money(w.price)}` : `${t('Buy')} · ${money(w.price)}`, { act: 'checkout-buy', attrs: `data-id="${id}"` }) : ''}
        ${COMMUNITY && w.member && !isMine(w) && forSale(w) ? PremiumButton('Make an offer', { act: 'offer-open', variant: 'secondary', attrs: `data-id="${id}"` }) : ''}
        ${COMMUNITY && w.member && !isMine(w) && !forSale(w) ? PremiumButton(loop.watches.has(id) ? 'On your waitlist' : 'Notify me if available', { act: 'watch-toggle', variant: 'secondary', icon: 'bell', attrs: `data-id="${id}" aria-pressed="${loop.watches.has(id)}"` }) : ''}
        ${interestOffered(w) ? PremiumButton(loop.buying.has(id) ? 'The artist knows you’re interested' : 'Tell the artist you’re interested', { act: 'buy-interest-toggle', variant: loop.buying.has(id) ? 'secondary' : 'primary', icon: 'mail', attrs: `data-id="${id}" aria-pressed="${loop.buying.has(id)}"` }) : ''}
        ${PremiumButton('Add to collection', { act: 'add-to-collection', variant: 'secondary', icon: 'folderPlus', attrs: `data-id="${id}"` })}
        ${state.user.role === 'critic' && !myReview ? PremiumButton('Review', { act: 'review', variant: 'secondary', icon: 'pen', attrs: `data-id="${id}"` }) : ''}
        ${COMMUNITY && w.member ? `<span class="auction-slot" data-auction-slot="${id}">${auctionSlotHTML(w)}</span>` : ''}
        ${isMine(w) && COMMUNITY ? PremiumButton('Edit', { act: 'edit-artwork', variant: 'secondary', icon: 'pen', attrs: `data-id="${id}"` }) : ''}
        ${isMine(w) ? PremiumButton('Delete', { act: 'delete-artwork', variant: 'ghost', attrs: `data-id="${id}" data-danger` }) : ''}
        ${museumOn() && w.member && !w.sample && w.image ? `<a class="btn btn-secondary viewing-link" href="#viewing/${encodeURIComponent(id)}">${Icon('scan', { size: 16 })}<span>${t('Viewing Room')}</span></a>` : ''}
        ${IconButton('share', 'Share this artwork', { act: 'share-artwork', attrs: `data-id="${id}"` })}
        ${w.member && w.image ? IconButton('download', 'Share card for Instagram', { act: 'share-card', attrs: `data-id="${id}"` }) : ''}
      </div>
      ${interestOffered(w) && !loop.buying.has(id) ? interestNoteHTML() : ''}
      ${COMMUNITY && featureOn('work_reports') && w.member && !w.sample && !isMine(w) ? reportLinkHTML('artwork', id) : ''}
      ${canBuy(w) ? `<p class="fine buy-terms">${t('Final sale, unless it arrives damaged or not as described (report within 14 days).')} <a href="/terms">${t('Buying and refunds')}</a></p>` : ''}
      ${myReview ? `<blockquote class="quote"><span class="stars-static">${'★'.repeat(myReview.rating)}${'☆'.repeat(5 - myReview.rating)}</span>${esc(myReview.text)}</blockquote>` : ''}
      <div class="stat-row">
        <div><b>${globalRank ?? '—'}</b><small>${t('Worldwide')}</small></div>
        ${a.country ? `<div><b>${countryRank ?? '—'}</b><small>${esc(countryName(a.country))}</small></div>` : ''}
        <div><b>${catRank ?? '—'}</b><small>${esc(t(categoryById[w.category].label))}</small></div>
        <div><b>${!COMMUNITY || state.community?.elo?.[w.id] != null ? Math.round(world.eloOf(w)) : '—'}</b><small>${t('Battle Elo')}</small></div>
      </div>
      ${globalRank == null ? `<p class="fine">${t('Not ranked yet: a work is ranked once members admire or treasure it.')}</p>` : ''}
      <div class="influence">
        <div class="influence-head"><h3>${t('Influence score')}</h3><span>${fmt(world.influence[id])}</span></div>
        ${rows.map((x) => `<div class="meter-row"><span>${esc(t(x.label))}</span><div class="meter"><i style="width:${(x.points / max) * 100}%"></i></div><span class="num">${fmt(x.points)}</span></div>
          <p class="meter-sub">${x.role === 'review' ? t('{n} reviews · average {avg}★', { n: x.likes, avg }) : [t(x.likes === 1 ? '{n} admiration' : '{n} admirations', { n: fmt(x.likes) }), t(x.saves === 1 ? '{n} treasure' : '{n} treasures', { n: fmt(x.saves) }), t('weight ×{w}', { w: ROLE_WEIGHTS[x.role] })].join(' · ')}</p>`).join('')}
      </div>
      ${COMMUNITY && w.member ? commentsSection(`art:${id}`) : ''}
    </div>
  </div>${details ? moreByHTML(a, moreByArtist(curated(world.artworks), w).map((x) => ArtworkCard(x, { artist: a, reaction: reactionOf(x.id) }))) : ''}`;
}

// ——— Artwork page upgrade (switch artwork_details) ———
/** Show another of the artist's works where this one is: the artwork page, or the open panel. */
function artStep(id) {
  if (!id || !world.artworkById[id]) return;
  trackArtwork('artwork_view', id);
  if (currentView() === 'art' && !sheetRenderer) { location.hash = `art/${encodeURIComponent(id)}`; return; }
  openSheet(() => artworkSheet(id), { wide: true });
  $('#sheet .modal-panel')?.scrollTo?.({ top: 0 });
}
/** Previous (-1) or next (1) from the artwork on screen, if there is one. */
function artStepBy(dir) {
  // The open panel's work, else the page's (from the address, which is right even mid-render).
  const id = (sheetRenderer && sheetArtworkId) || (currentView() === 'art' ? route().param : null);
  const w = id && world.artworkById[id];
  if (!w) return;
  const sib = siblings(curated(world.artworks), w);
  artStep((dir < 0 ? sib.prev : sib.next)?.id);
}

/** Member works can be marked sold or not for sale by their artist; sample works are never for sale. */
const forSale = (w) => !w.sample && (!w.availability || w.availability === 'available' || w.availability === 'on_request');
/** Purchase interest (0033): member works that aren't for sale, not your own, switch on. */
const interestOffered = (w) => COMMUNITY && featureOn('purchase_interest') && w.member && !w.sample && !isMine(w) && !forSale(w) && w.availability !== 'sold';

/** Every artwork has a shareable page: #art/<id>. */
function renderArtworkPage(root) {
  const id = route().param;
  if (!world.artworkById[id]) {
    root.innerHTML = `<div class="shell">${EmptyState({ title: 'Artwork not found', body: 'It may have been removed by the artist.', action: `<a class="btn btn-secondary" href="#explore"><span>${t('Explore art')}</span></a>` })}</div>`;
    return;
  }
  trackArtwork('artwork_view', id);
  keepFields(root, () => { root.innerHTML = `<div class="shell artwork-page">${artworkSheet(id)}</div>`; });
}

/** Artists have their own page (#artist/<id>), so links and search results navigate there. */
function openArtist(id) {
  if (!world.artistById[id]) return;
  artistTab = 'artwork';
  const target = `artist/${encodeURIComponent(id)}`;
  if (location.hash.slice(1) === target) { closeSheet(); renderView(); } else location.hash = target;
}

function buySheet(id) {
  const w = world.artworkById[id];
  const a = artistOf(w);
  const b = checkoutBreakdown(w.price);
  const bought = state.purchases.some((p) => p.artworkId === id);
  return `<div class="buy">
    <header class="buy-head"><div class="buy-thumb">${ArtImage(w)}</div><div>
      <p class="eyebrow">Acquire</p><h2 class="display-sm" id="modal-title">${esc(w.title)}</h2><p class="muted">${esc(a.name)} · ${esc(w.medium)}</p></div></header>
    <table class="receipt">
      <tr><td>Artwork</td><td>${money(b.price)}</td></tr>
      <tr><td>Abremi commission (${(b.rate * 100).toFixed(1).replace('.0', '')}%)</td><td>${money(b.fee)}</td></tr>
      <tr class="total"><td>Artist receives</td><td>${money(b.artistPayout)}</td></tr>
    </table>
    <p class="fine">The commission slides from 10% to 5% as the price rises. Buyers pay the listed price.</p>
    <div class="detail-actions">${bought ? `<span class="tag tag-gold">${Icon('check', { size: 16 })} In your collection</span>` : PremiumButton(`Purchase · ${money(w.price)}`, { act: 'purchase', attrs: `data-id="${id}"`, size: 'lg' })}</div>
    <h3 class="sub-head">Or write to the artist</h3>
    <label class="field"><span class="sr-only">Message</span><textarea id="msg" rows="3" placeholder="Hi ${esc(a.name.split(' ')[0])}, I’d love to know more about “${esc(w.title)}”…"></textarea></label>
    <div class="detail-actions">${PremiumButton('Send inquiry', { act: 'send-message', variant: 'secondary', attrs: `data-id="${id}"` })}</div>
    <p class="fine">Prototype: no payment is taken and messages stay on this device.</p>
  </div>`;
}

function contactSheet(artistId) {
  const a = world.artistById[artistId];
  return `<div class="buy"><p class="eyebrow">${t('Contact')}</p><h2 class="display-sm" id="modal-title">${esc(t('Write to {name}', { name: a.name }))}</h2>
    <label class="field"><span class="sr-only">${t('Message')}</span><textarea id="msg" rows="5" placeholder="${t('Commission request, studio visit, collaboration…')}"></textarea></label>
    <div class="detail-actions">${PremiumButton('Send', { act: 'send-message', attrs: `data-artist="${artistId}"` })}</div>
    <p class="fine">Prototype: messages are stored on this device only.</p></div>`;
}

/**
 * Abremi Originals are sold directly by Abremi's own studio. Nothing is paid in the app: the buyer writes
 * to the studio, and the format (digital file or print) and price are agreed with them. No commission.
 */
function originalInquirySheet(w) {
  const subject = encodeURIComponent(w ? `${t('Abremi Original')}: ${w.title}` : t('Abremi Originals'));
  const write = contact.email
    ? `<a class="btn btn-primary" href="mailto:${esc(contact.email)}?subject=${subject}">${Icon('mail', { size: 16 })}<span>${t('Write to the studio')}</span></a>`
    : COMMUNITY && !contact.loaded ? '<div class="skeleton-list" aria-hidden="true"><div class="skel skel-row"></div></div>'
      : `<a class="btn btn-primary" href="/contact"><span>${t('Contact Abremi')}</span></a>`;
  return `<div class="buy original-sheet"><p class="eyebrow">${t('Abremi Original')}</p>
    <h2 class="display-sm" id="modal-title">${esc(w ? w.title : t('Abremi Originals'))}</h2>
    ${w ? `<div class="original-sheet-work"><span class="rank-thumb">${ArtImage(w)}</span><small>${esc(t(w.style))} · ${esc(t(moodOf(w.style)))}</small></div>` : ''}
    <p>${t('Abremi Originals are sold directly by Abremi’s own studio. Write to us with the title and we’ll agree the format with you, a high-resolution digital file or a print, and the price.')}</p>
    <div class="detail-actions">${write}</div>
    <p class="fine">${t('Nothing is paid in the app. The full price goes to the studio; there is no commission.')}</p></div>`;
}

function reviewSheet(id) {
  const w = world.artworkById[id];
  return `<div class="buy"><p class="eyebrow">Critic review</p><h2 class="display-sm" id="modal-title">${esc(w.title)}</h2>
    <p class="muted">A 5★ critic review adds ${ROLE_WEIGHTS.critic * 2} influence, twice the weight of a critic's like.</p>
    <div class="stars" id="stars" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<button role="radio" aria-checked="false" data-act="star" data-n="${n}" aria-label="${n} stars">${Icon('star', { size: 28 })}</button>`).join('')}</div>
    <label class="field"><span class="sr-only">Review</span><textarea id="review-text" rows="4" placeholder="What makes this work matter?"></textarea></label>
    <div class="detail-actions">${PremiumButton('Publish review', { act: 'submit-review', attrs: `data-id="${id}"` })}</div></div>`;
}

function collectionSheet(kind) {
  const ids = collectionIds(kind);
  const titles = { saved: 'Treasures', liked: 'Admired works', purchased: 'Acquired' };
  return `<div><p class="eyebrow">Your collection</p><h2 class="display-md" id="modal-title">${titles[kind]}</h2>
    ${ids.length ? ArtworkGrid(ids.map((id) => card(world.artworkById[id])), { className: 'art-grid-tight' }) : EmptyState({ icon: 'bookmark', title: 'Nothing here yet', body: 'Save works from Discover to build your collection.' })}</div>`;
}

function userCollectionSheet(id) {
  const c = state.collections.find((x) => x.id === id);
  if (!c) return EmptyState({ title: 'Collection not found' });
  const works = c.ids.map((x) => world.artworkById[x]).filter(Boolean);
  return `<div class="user-collection"><p class="eyebrow">${c.private ? `${Icon('lock', { size: 12 })} Private collection` : c.server ? 'Shared collection' : 'Collection'} · ${c.server ? 'saved to your account' : 'on this device'}</p>
    <h2 class="display-md" id="modal-title">${esc(c.name)}</h2>
    ${c.description ? `<p class="muted">${esc(c.description)}</p>` : ''}
    <div class="detail-actions">
      ${PremiumButton(c.private ? 'Private' : c.server ? 'Shared: anyone with the link' : 'Not private', { act: 'collection-private', variant: 'secondary', icon: 'lock', attrs: `data-v="${c.id}" aria-pressed="${c.private}"` })}
      ${c.server && !c.private ? PremiumButton('Share link', { act: 'share-collection', variant: 'secondary', icon: 'share', attrs: `data-v="${c.id}"` }) : ''}
      ${c.server ? PremiumButton('Edit', { act: 'edit-collection', variant: 'ghost', icon: 'pen', attrs: `data-v="${c.id}"` }) : ''}
      ${PremiumButton('Delete collection', { act: 'collection-delete', variant: 'ghost', attrs: `data-v="${c.id}" data-danger` })}
    </div>
    ${works.length ? ArtworkGrid(works.map((w) => card(w)), { className: 'art-grid-tight' }) : EmptyState({ icon: 'folderPlus', title: 'Empty for now', body: 'Open any artwork and choose “Add to collection”.' })}</div>`;
}

let newCollectionFor = null;
let portraitChoice = null; // the portrait photo picked in the artist profile form
function newCollectionSheet() {
  return `<form class="auth" id="new-collection-form"><p class="eyebrow">New collection</p><h2 class="display-md" id="modal-title">Name your collection</h2>
    <div class="chip-row chip-row-wrap">${COLLECTION_PRESETS.map((p) => `<button type="button" class="chip" data-act="collection-preset" data-v="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <label class="field"><span>Name</span><input id="collection-name" maxlength="60" autocomplete="off" placeholder="Personal Museum"></label>
    <label class="check"><input type="checkbox" id="collection-private" checked> Private</label>
    <div class="detail-actions">${PremiumButton('Create collection', { act: 'collection-create' })}</div>
    <p class="fine">${syncedCollections() ? 'Saved to your account. Private collections are visible only to you; shared ones to anyone with the link.' : COMMUNITY ? 'Saved on this device. Sign in to keep your collections with your account.' : 'Collections are saved on this device.'}</p></form>`;
}

function addToCollectionSheet(artworkId) {
  const w = world.artworkById[artworkId];
  return `<div class="auth"><p class="eyebrow">Add to collection</p><h2 class="display-sm" id="modal-title">${esc(w?.title || '')}</h2>
    ${state.collections.length ? `<ul class="pick-list">${state.collections.map((c) => {
      const inIt = c.ids.includes(artworkId);
      return `<li><button class="pick${inIt ? ' is-on' : ''}" data-act="collection-toggle" data-v="${c.id}" data-id="${artworkId}" aria-pressed="${inIt}">
        <span>${c.private ? Icon('lock', { size: 14 }) : ''} ${esc(c.name)}</span><small>${c.ids.length} works</small>${inIt ? Icon('check', { size: 18 }) : Icon('plus', { size: 18 })}</button></li>`;
    }).join('')}</ul>` : '<p class="muted">You have no collections yet.</p>'}
    <div class="detail-actions">${PremiumButton('New collection', { act: 'new-collection', variant: 'secondary', icon: 'plus', attrs: `data-id="${artworkId}"` })}</div></div>`;
}

function collectionIds(kind) {
  const by = (v) => Object.entries(state.interactions).filter(([, x]) => x === v).map(([k]) => k).filter((id) => world.artworkById[id]);
  if (kind === 'saved') return by('super');
  if (kind === 'liked') return by('like');
  return [...new Set(state.purchases.map((p) => p.artworkId))].filter((id) => world.artworkById[id]);
}

// ——— Battles ———
function newBattle() {
  battlePair = pickBattlePair(curated(catalog()), rng);
  battleOutcome = null;
  if (game.round && !game.round.done) armLook();
}

// ——— Ways to play (switch battle_games): the same vote, shown differently ———
const gameMode = () => (featureOn('battle_games') ? game.mode : 'classic');
/** Lightning: a pair can be picked only after a short look. */
function armLook() {
  if (!game.round) return;
  game.round.readyAt = Date.now() + MIN_LOOK_MS;
  const round = game.round;
  setTimeout(() => { if (game.round === round) $('.arena')?.classList.remove('is-looking'); }, MIN_LOOK_MS);
}
function setGame(mode) {
  game.mode = mode;
  game.round = mode === 'lightning' ? newLightning() : null;
  newBattle();
  lastBattle = null;
}

function battleArenaHTML(compact = false) {
  // A pair picked before Originals switched on points at retired sample artists: pick again.
  if (!battlePair || battlePair.some((w) => !artistOf(w))) newBattle();
  const mode = compact ? 'classic' : gameMode();
  const cards = battlePair.map((w, i) => {
    let result = null;
    if (battleOutcome) {
      const won = battleOutcome.winner === i;
      result = {
        state: won ? 'won' : 'lost',
        delta: won ? `+${battleOutcome.res.gain}` : `−${battleOutcome.res.loss}`,
        // The ratings' prediction before the vote, labelled as such (it is not a count of voters).
        note: t('Predicted {pct}%', { pct: won ? battleOutcome.crowd : 100 - battleOutcome.crowd }),
      };
    }
    return ArtBattleCard(w, { artist: artistOf(w), index: i, elo: world.eloOf(w), result, blind: mode === 'blind' });
  });
  const html = BattleArena(cards, { compact });
  return mode === 'lightning' && game.round && !battleOutcome && Date.now() < game.round.readyAt ? html.replace('class="arena', 'class="arena is-looking') : html;
}

/** What your last battle vote did: the ratings before and after, and the odds the ratings gave beforehand. */
let lastBattle = null;
let battleSettled = null;
function battleResultHTML(o) {
  const how = `<button class="link-arrow" data-act="how-fair">${t('How fair voting works')} ${Icon('arrow', { size: 14 })}</button>`;
  const w = o && world.artworkById[o.w], l = o && world.artworkById[o.l];
  if (!w || !l) return `<p class="battle-result-intro">${t('Pick the work you prefer. After each vote you’ll see exactly what it changed.')} ${how}</p>`;
  const status = { counted: t('Your vote counted.'), pending: t('Counting your vote…'), demo: t('Demo: votes stay on this device.'),
    guest: t('Sign in to make your votes count. This one wasn’t recorded.'), failed: t('Your vote was not counted. Try again.') }[o.status];
  const moved = o.status === 'counted' || o.status === 'demo';
  const row = (art, from, to, d, up) => `<li><span class="battle-move-title">${esc(art.title)}</span><span class="battle-move-rating">${Math.round(from)} → ${Math.round(to)}</span><span class="move ${up ? 'move-up' : 'move-down'}">${up ? '+' : '−'}${d}</span></li>`;
  return `<div class="battle-result-card is-${o.status}">
    <p class="battle-result-status">${status}</p>
    ${moved ? `<ul class="battle-moves">${row(w, o.wr, o.wr + o.gain, o.gain, true)}${row(l, o.lr, o.lr - o.loss, o.loss, false)}</ul>` : ''}
    <p class="battle-result-odds">${t('Before your vote, the ratings gave “{title}” a {pct}% chance to win.', { title: w.title, pct: o.chance })}${o.chance < 50 ? ` ${t('An upset: the lower-rated work won, so it gained more.')}` : ''}</p>
    ${how}
  </div>`;
}

// ——— Artist Arena: Battles, Competitions and History ———
const arena = { tab: 'battles', list: null, at: 0, details: new Map(), adminKind: 'weekly' };
async function loadArena(force = false) {
  if (!cloud?.arena || (!force && Date.now() - arena.at < 15_000)) return;
  arena.at = Date.now();
  try { arena.list = await cloud.arena(); } catch { arena.list ||= []; }
  // A competition that moved on (entries → voting → results) is fetched again when opened.
  for (const c of arena.list) if (arena.details.get(c.id)?.data && arena.details.get(c.id).data.phase !== c.phase) arena.details.delete(c.id);
  // Only the Arena tab redraws here; the moderator page redraws when its own data loads (so a
  // background refresh never wipes a form someone is filling in).
  if (currentView() === 'battle' && !sheetRenderer && !document.activeElement?.matches('input, textarea, select')) renderView();
}
const coverThumb = (id) => (world.artworkById[id] ? ArtImage(world.artworkById[id]) : '');

function renderBattle(root) {
  if (arena.tab !== 'battles') {
    if (COMMUNITY && !arena.list) loadArena(true);
    root.innerHTML = `<div class="shell battle arena-view">
      <header class="battle-head"><h1 class="display-md">${Icon('trophy', { size: 26 })} ${t('Artist Arena')}</h1>
        <p class="lede">${arena.tab === 'history' ? t('Past competitions and their winners.') : t('Daily, weekly and themed competitions. One entry per artist, one vote per member.')}</p>
        <button class="link-arrow how-fair" data-act="how-fair">${Icon('info', { size: 14 })} ${t('How fair voting works')}</button></header>
      ${arenaTabs(arena.tab)}
      ${arena.tab === 'history' ? historyHTML(arena.list, { cover: coverThumb }) : competitionsHTML(arena.list, { cover: coverThumb, signedIn: Boolean(me), demo: !COMMUNITY })}
    </div>`;
    return;
  }
  if (!battlePair) newBattle();
  const mode = gameMode();
  if (mode === 'lightning' && !game.round) { game.round = newLightning(); armLook(); }
  const round = mode === 'lightning' ? game.round : null;
  const play = round?.done
    ? lightningSummaryHTML(round, { signedIn: Boolean(me), demo: !COMMUNITY })
    : `${round ? lightningBarHTML(round) : ''}${battleArenaHTML()}
    <div class="battle-result" aria-live="polite">${battleResultHTML(lastBattle)}</div>`;
  const history = (state.battles.history || []).slice(0, 6).filter((h) => world.artworkById[h.w] && world.artworkById[h.l]);
  root.innerHTML = `<div class="shell battle">
    <header class="battle-head">
      <h1 class="display-md">${Icon('trophy', { size: 26 })} ${t('Art Battle')}</h1>
      <p class="lede">${mode === 'live' ? t('Which would you live with?') : t('Vote for your favourite masterpiece.')}</p>
      <button class="link-arrow how-fair" data-act="how-fair">${Icon('info', { size: 14 })} ${t('How fair voting works')}</button>
      ${arenaTabs('battles')}
      ${featureOn('battle_games') ? gamePickerHTML(mode, todayGame()) : ''}
      <dl class="inline-stats">
        <div><dt>${t('Your votes')}</dt><dd>${state.battles.voted}</dd></div>
        <div><dt>${t('Crowd streak')}</dt><dd>${state.battles.streak}</dd></div>
        <div><dt>${t('Vote weight')}</dt><dd>K ${kFactor(state.user.role)}</dd></div>
      </dl>
    </header>
    ${play}
    <p class="fine center">${t('Winners gain rating; losers drop only {pct}% as much. Keys: ← and →.', { pct: LOSS_FACTOR * 100 })}</p>
    ${history.length ? `<section class="section section-tight battle-history">
      ${SectionHeader({ eyebrow: 'Your votes', title: 'Recent battles' })}
      <ol class="rank-list">${history.map((h) => {
        const w = world.artworkById[h.w], l = world.artworkById[h.l];
        return `<li><button class="rank-row" data-act="artwork" data-id="${w.id}"><span class="rank-thumb">${ArtImage(w)}</span>
          <span class="rank-text"><b>${esc(w.title)}</b><small>${esc(t('beat {title}', { title: l.title }))} · ${new Date(h.t).toLocaleString(locale(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></span>
          <span class="rank-score"><span class="move move-up">+${h.gain}</span></span></button></li>`;
      }).join('')}</ol>
    </section>` : ''}
  </div>`;
}

// ——— Community (0022): posts, comments, likes and reports. Never part of the rankings. ———
// Blocking and account deletion (0042). blocked: user ids you blocked (null until loaded).
const safety = { /** @type {Set<string> | null} */ blocked: null, /** @type {any[] | null} */ list: null, listError: '',
  /** @type {{ kind: string, id: string, name: string, key: string } | null} */ target: null, error: '', busy: false,
  /** @type {{ stage: string, blocker?: string, error?: string, email?: string }} */ del: { stage: 'loading' } };
async function loadBlocked() {
  if (!me || !cloud?.blockedMembers) return;
  try { safety.list = await cloud.blockedMembers(); safety.listError = ''; safety.blocked = new Set(safety.list.map((m) => m.id)); }
  catch (e) { safety.listError = e?.message || t('That didn’t work. Try again.'); }
}
/** Posts and comments are fetched again so a block takes effect everywhere at once. */
function forgetSocial() {
  Object.assign(social, { list: null, more: false, at: 0, home: null, homeAt: 0 });
  social.posts.clear(); social.artist.clear(); social.comments.clear();
  memberPages.clear();
}
const memberUid = (artistId) => (String(artistId || '').startsWith('m_') ? String(artistId).slice(2) : '');

const social = { scope: 'all', list: null, more: false, at: 0, loading: false, home: null, homeAt: 0, homeLoading: false,
  posts: new Map(), artist: new Map(), comments: new Map(), report: null, /** @type {{ kind: string, id: string } | null} */ workReport: null, photo: null, posting: false,
  discover: { category: '', country: '', limit: 12 } };
/** The person shown next to a post or comment: their artist (with portrait) when they have a page. */
const personOf = (author) => (author?.artist_id && world.artistById[author.artist_id])
  || { name: author?.name || '?', palette: hashString(author?.name || '?') % PALETTES.length, avatar: author?.avatar_path ? storageImage(author.avatar_path) : '' };
const socialAvatar = (author) => Avatar(personOf(author), 'sm');
const postHTML = (p, extra = {}) => postCard(p, {
  avatar: socialAvatar, image: storageImage, signedIn: Boolean(me), canBlock: Boolean(me) && featureOn('account_safety'),
  artwork: (id) => (world.artworkById[id] ? { title: world.artworkById[id].title, thumb: ArtImage(world.artworkById[id]) } : null), ...extra });

/** Redraw a page without losing what someone is typing in it (a post, a comment). */
function keepFields(root, draw) {
  const typed = [...root.querySelectorAll('textarea[id], select[id], input[id]:not([type=file])')]
    .map((el) => [el.id, /** @type {HTMLInputElement} */ (el).value]).filter(([, v]) => v);
  const active = /** @type {HTMLInputElement | null} */ (root.contains(document.activeElement) ? document.activeElement : null);
  const caret = active?.id ? [active.id, active.selectionStart, active.selectionEnd] : null;
  draw();
  for (const [id, value] of typed) {
    const el = /** @type {HTMLInputElement | null} */ (root.querySelector(`#${CSS.escape(id)}`));
    if (el && !el.value) el.value = value;
  }
  if (caret) {
    const el = /** @type {HTMLInputElement | null} */ (root.querySelector(`#${CSS.escape(caret[0])}`));
    if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(caret[1], caret[2]); } catch { /* selects */ } }
  }
}

/** After comments arrive or change: redraw only what shows them (never an unrelated open form). */
function redrawSocial(key) {
  const sel = `.comments[data-key="${CSS.escape(key)}"]`;
  if (sheetRenderer && $('#sheet-body')?.querySelector(sel)) refreshSheet();
  else if ($('#view')?.querySelector(sel)) renderView();
}

async function loadFeed({ more = false } = {}) {
  if (!cloud?.socialFeed || social.loading) return;
  social.loading = true;
  const scope = social.scope;
  try {
    const before = more && social.list?.length ? social.list[social.list.length - 1].created_at : null;
    const page = await cloud.socialFeed({ scope, before, limit: 20 });
    if (scope === social.scope) {
      social.list = more ? [...(social.list || []), ...page] : page;
      social.more = page.length === 20;
      social.at = Date.now();
    }
  } catch (e) {
    social.list ||= [];
    social.at = Date.now();
    toast(e?.message || t('Posts couldn’t load. Try again.'), { force: true });
  } finally {
    social.loading = false;
  }
  if (currentView() === 'community' && !sheetRenderer) renderView();
}

async function loadHomePosts() {
  if (!cloud?.socialFeed || social.homeLoading) return;
  social.homeLoading = true;
  try { social.home = await cloud.socialFeed({ scope: 'all', limit: 3 }); } catch { social.home ||= []; }
  social.homeAt = Date.now();
  social.homeLoading = false;
  if (currentView() === 'home' && !sheetRenderer && !document.activeElement?.matches('input, textarea, select')) renderView();
}

async function loadPost(id) {
  const prev = social.posts.get(id);
  if (!cloud?.socialPost || prev?.loading) return;
  social.posts.set(id, { ...prev, loading: true, at: prev?.at || 0 });
  let post = prev?.post;
  try { post = await cloud.socialPost(id); } catch { /* keep what we had */ }
  social.posts.set(id, { post: post ?? null, at: Date.now(), loading: false });
  if (route().name === 'post' && route().param === id && !sheetRenderer) renderView();
}

async function loadArtistPosts(artistId) {
  const prev = social.artist.get(artistId);
  if (!cloud?.socialFeed || prev?.loading) return;
  social.artist.set(artistId, { ...prev, loading: true, at: prev?.at || 0 });
  let list = prev?.list || [];
  try { list = await cloud.socialFeed({ scope: 'all', artistId, limit: 50 }); } catch { /* keep */ }
  social.artist.set(artistId, { list, at: Date.now(), loading: false });
  if (route().name === 'artist' && route().param === artistId && !sheetRenderer) renderView();
}

/** Comments for 'post:<id>' or 'art:<id>'; null until they arrive. */
function commentsFor(key) {
  const entry = social.comments.get(key);
  if (!entry || (!entry.loading && Date.now() - entry.at > 30_000)) loadComments(key);
  return entry?.list ?? null;
}
async function loadComments(key) {
  const prev = social.comments.get(key);
  if (!cloud?.comments || prev?.loading) return;
  social.comments.set(key, { ...prev, loading: true, at: prev?.at || 0 });
  const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  let list = prev?.list || [];
  try { list = await cloud.comments(kind === 'post' ? { postId: id } : { artworkId: id }); } catch { /* keep */ }
  social.comments.set(key, { list, at: Date.now(), loading: false });
  redrawSocial(key);
}
const commentsSection = (key, opts = {}) => commentsHTML(key, commentsFor(key), { avatar: socialAvatar, signedIn: Boolean(me), canBlock: Boolean(me) && featureOn('account_safety'), ...opts });

/** Every copy of a post we hold (feed, home, its page, the artist's page) gets the same change. */
function patchPost(id, patch) {
  const lists = [social.list, social.home, ...[...social.artist.values()].map((e) => e.list)];
  for (const list of lists) for (const p of list || []) if (p.id === id) Object.assign(p, patch);
  const one = social.posts.get(id)?.post;
  if (one) Object.assign(one, patch);
}
function dropPost(id) {
  if (social.list) social.list = social.list.filter((p) => p.id !== id);
  if (social.home) social.home = social.home.filter((p) => p.id !== id);
  for (const e of social.artist.values()) if (e.list) e.list = e.list.filter((p) => p.id !== id);
  social.posts.delete(id);
  social.comments.delete(`post:${id}`);
}

function renderCommunity(root) {
  const scope = route().param === 'artists' ? 'discover' : social.scope;
  if (COMMUNITY && scope !== 'discover' && (social.list == null || Date.now() - social.at > 30_000)) setTimeout(() => loadFeed(), 0);
  const myWorks = world.artworks.filter(isMine).map((w) => ({ id: w.id, title: w.title }));
  keepFields(root, () => {
    root.innerHTML = feedPage({ scope, list: social.list, more: social.more, signedIn: Boolean(me), demo: !COMMUNITY,
      composer: composerHTML({ artist: state.user.role === 'artist', works: myWorks }) + (postArtOn() && state.user.role !== 'artist' ? postArtButtonHTML() : ''), card: (p) => postHTML(p),
      discover: scope === 'discover' ? discoverSection() : '' });
  });
  wireComposer(root);
  $('#find-country', root)?.addEventListener('change', (e) => { social.discover.country = e.target.value; social.discover.limit = 12; renderView(); });
}

/** Discover artists (step 2): relevance to you only, never popularity or plans. See src/core/discover.js. */
function discoverSection() {
  const f = social.discover;
  const filter = { category: f.category || null, country: f.country || null };
  const mineId = myArtistId();
  const memberArtists = world.artists.filter((a) => a.member && a.id !== mineId);
  const reasonText = (r) => (r.kind === 'category' ? t(CATEGORIES.find((c) => c.id === r.value)?.label || r.value)
    : r.kind === 'style' ? t(r.value) : t('In {country}', { country: countryName(r.value) }));
  const suggestions = suggestArtists({ artists: memberArtists, artworks: world.artworks, follows: state.follows, filter,
    interests: interestsOf({ mine: world.artworks.filter(isMine), taste: state.taste }), country: state.user.country, limit: 6 })
    .map((s) => ArtistCard(s.artist, { cover: s.cover, following: false,
      signals: s.reasons.map((r) => `<span class="tag">${esc(reasonText(r))}</span>`).join('') }));
  const fresh = freshWorks({ artworks: world.artworks, artists: memberArtists, follows: state.follows, filter, limit: f.limit + 1 });
  const countries = [...new Set(memberArtists.map((a) => a.country).filter(Boolean))].sort((a, b) => countryName(a).localeCompare(countryName(b)));
  return discoverHTML({
    filters: `<div class="discover-filters">${CategoryFilter(CATEGORIES, f.category, { act: 'find-cat', allLabel: t('All disciplines') })}
      ${Select('find-country', [{ value: '', label: t('All countries') }, ...countries.map((c) => ({ value: c, label: countryName(c) }))], f.country, t('Country'))}</div>`,
    suggestions, fresh: fresh.slice(0, f.limit).map((w) => card(w)), more: fresh.length > f.limit,
  });
}

function wireComposer(root) {
  const input = /** @type {HTMLInputElement | null} */ ($('#post-photo', root));
  if (!input) return;
  if (social.photo) {
    const preview = /** @type {HTMLImageElement} */ ($('#post-photo-preview', root));
    preview.src = social.photo.previewURL;
    preview.hidden = false;
    $('#post-photo-name', root).textContent = t('Change photo');
  }
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    const err = $('#post-error');
    try {
      social.photo = await prepareImage(file);
      if (err) err.hidden = true;
    } catch (e) {
      if (err) { err.textContent = e?.message || t('That photo couldn’t be read. Try another.'); err.hidden = false; }
      return;
    }
    renderView();
  });
}

// ——— Auctions (0023), TEST MODE ONLY: nobody is charged, a win creates no sale ———
const auctionsState = { tab: 'live', list: { live: null, ended: null }, at: { live: 0, ended: 0 }, loading: {}, one: new Map(), sheetWork: '', bidError: null };

async function loadAuctions(tab) {
  if (!cloud?.auctions || auctionsState.loading[tab]) return;
  auctionsState.loading[tab] = true;
  try { auctionsState.list[tab] = await cloud.auctions({ status: tab }); } catch { auctionsState.list[tab] ||= []; }
  auctionsState.at[tab] = Date.now();
  auctionsState.loading[tab] = false;
  if (tab === 'live') fillAuctionSlots();
  if (((currentView() === 'auctions' && auctionsState.tab === tab) || (currentView() === 'shop' && tab === 'live')) && !sheetRenderer) renderView();
}

async function loadAuction(id) {
  const prev = auctionsState.one.get(id);
  if (!cloud?.auction || prev?.loading) return;
  auctionsState.one.set(id, { ...prev, loading: true, at: prev?.at || 0 });
  let a = prev?.a;
  try { a = await cloud.auction(id); } catch { /* keep */ }
  auctionsState.one.set(id, { a: a ?? null, at: Date.now(), loading: false });
  if (route().name === 'auction' && route().param === id && !sheetRenderer) renderView();
}

/** On an artwork: "In a test auction" for visitors, "Start a test auction" for its artist. Filled without redrawing. */
function auctionSlotHTML(w) {
  if (!COMMUNITY || !w?.member) return '';
  if (auctionsState.list.live == null || Date.now() - auctionsState.at.live > 60_000) setTimeout(() => loadAuctions('live'), 0);
  const live = (auctionsState.list.live || []).find((a) => a.artwork_id === w.id);
  if (live) return `<a class="btn btn-secondary" href="#auction/${encodeURIComponent(live.id)}"><span>${t('In a test auction')} · ${esc(timeLeft(live.ends_at))}</span></a>`;
  return isMine(w) && forSale(w) ? PremiumButton('Start a test auction', { act: 'auction-new', variant: 'secondary', attrs: `data-id="${w.id}"` }) : '';
}
function fillAuctionSlots() {
  for (const el of $$('[data-auction-slot]')) el.innerHTML = auctionSlotHTML(world.artworkById[el.dataset.auctionSlot]);
}

// ——— Movements: founded movements (server, 0026) and the classic styles. Never part of rankings. ———
const moves = { list: null, at: 0, loading: false, tags: null, tagsAt: 0, tagsLoading: false, pages: new Map(), limit: 24, slug: '',
  admin: null, edit: null, error: '' };

async function loadMovements() {
  if (!cloud?.movements || moves.loading) return;
  moves.loading = true;
  try { moves.list = await cloud.movements(); } catch { moves.list ||= []; }
  moves.at = Date.now();
  moves.loading = false;
  fillMovementSlots();
  if (currentView() === 'movements' && !sheetRenderer) renderView();
}

async function loadMovementTags() {
  if (!cloud?.movementTags || moves.tagsLoading) return;
  moves.tagsLoading = true;
  try { moves.tags = new Map((await cloud.movementTags()).map((x) => [x.artwork_id, x])); } catch { moves.tags ||= new Map(); }
  moves.tagsAt = Date.now();
  moves.tagsLoading = false;
  fillMovementSlots();
}

async function loadMovementPage(slug) {
  const prev = moves.pages.get(slug);
  if (prev?.loading) return;
  if (!cloud?.movementPage) { moves.pages.set(slug, { m: null, at: Date.now() }); return; }
  moves.pages.set(slug, { ...prev, loading: true, at: prev?.at || 0 });
  let m = prev?.m;
  try { m = await cloud.movementPage(slug); } catch { m ??= null; }
  moves.pages.set(slug, { m: m ?? null, at: Date.now(), loading: false });
  if (currentView() === 'movement' && route().param.toLowerCase() === slug && !sheetRenderer) renderView();
}

/** On a member work: its founded movement (a link), and for its artist a menu to choose one. */
function movementSlotHTML(w) {
  if (!COMMUNITY || !w?.member) return '';
  if (moves.tags == null || Date.now() - moves.tagsAt > 60_000) setTimeout(loadMovementTags, 0);
  const tag = moves.tags?.get(w.id);
  const link = tag ? `<a class="tag tag-gold movement-tag" href="#movement/${encodeURIComponent(tag.movement)}">${Icon('compass', { size: 14 })} ${esc(t('Movement: {name}', { name: tag.name }))}</a>` : '';
  if (!isMine(w)) return link;
  if (moves.list == null || Date.now() - moves.at > 60_000) setTimeout(loadMovements, 0);
  if (!moves.list?.length) return link;
  const options = [{ value: '', label: t('No founded movement') }, ...moves.list.map((m) => ({ value: m.slug, label: m.name }))];
  return `${link}<label class="field movement-pick"><span>${t('Your work’s movement')}</span>
    <select data-movement-for="${esc(w.id)}">${options.map((o) => `<option value="${esc(o.value)}" ${o.value === (tag?.movement || '') ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>`;
}
function fillMovementSlots() {
  for (const el of $$('[data-movement-slot]')) {
    if (el.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') continue;
    const html = movementSlotHTML(world.artworkById[el.dataset.movementSlot]);
    if (el.innerHTML !== html) el.innerHTML = html;
  }
}
document.addEventListener('change', async (e) => {
  const sel = e.target.closest?.('select[data-movement-for]');
  if (!sel) return;
  const id = sel.dataset.movementFor;
  sel.disabled = true;
  try {
    await cloud.setArtworkMovement(id, sel.value || null);
    const m = moves.list?.find((x) => x.slug === sel.value);
    moves.tags ||= new Map();
    if (m) moves.tags.set(id, { artwork_id: id, movement: m.slug, name: m.name }); else moves.tags.delete(id);
    moves.pages.clear();
    moves.at = 0;
    sel.blur();
    fillMovementSlots();
    toast(m ? t('Tagged with {name}', { name: m.name }) : t('Movement removed'), { force: true });
  } catch (err) {
    sel.disabled = false;
    toast(err?.message || t('Couldn’t save. Try again.'), { force: true });
  }
});

/** Empty the admin form before it's redrawn, so keepFields doesn't bring old text back. */
function clearMovementForm() {
  for (const el of $$('#movement-form input[id], #movement-form textarea[id]')) el.value = '';
}

function renderMovements(root) {
  if (COMMUNITY && (moves.list == null || Date.now() - moves.at > 60_000)) setTimeout(loadMovements, 0);
  const classic = STYLES.map((s) => ({ slug: styleSlug(s), name: s, works: world.artworks.filter((w) => w.style === s).length }));
  root.innerHTML = movementsIndexPage({ founded: COMMUNITY ? moves.list : [], classic });
}

function renderMovement(root) {
  const slug = route().param.toLowerCase();
  if (moves.slug !== slug) { moves.slug = slug; moves.limit = 24; }
  const classic = STYLES.find((s) => styleSlug(s) === slug);
  const artistsOf = (works) => membersFirst([...new Set(works.map((w) => w.artistId))].map((id) => world.artistById[id]).filter(Boolean)).slice(0, 12)
    .map((a) => ArtistCard(a, { cover: works.find((w) => w.artistId === a.id), following: !!state.follows[a.id] }));
  if (classic) {
    // Member work first, then the starter catalogue; never ordered by score.
    const works = world.artworks.filter((w) => w.style === classic).sort((a, b) => Number(Boolean(b.member)) - Number(Boolean(a.member)));
    root.innerHTML = movementPage({ m: {}, classic, worksHTML: works.slice(0, moves.limit).map((w) => card(w)), more: works.length > moves.limit,
      artistsHTML: artistsOf(works) });
    return;
  }
  const entry = moves.pages.get(slug);
  if (!entry || (!entry.loading && Date.now() - entry.at > 30_000)) setTimeout(() => loadMovementPage(slug), 0);
  const m = entry?.m;
  if (!m) { root.innerHTML = movementPage({ m: entry && !entry.loading ? null : undefined }); return; }
  const works = (m.works || []).map((x) => world.artworkById[x.id]).filter(Boolean);
  const founder = m.founder_artist_id && world.artistById[m.founder_artist_id];
  const founderHTML = founder ? `${t('Founded by')} <button class="link" data-act="artist" data-id="${esc(founder.id)}">${esc(founder.name)}</button>`
    : m.founder_name ? esc(t('Founded by {name}', { name: m.founder_name })) : '';
  root.innerHTML = movementPage({ m, founderHTML, worksHTML: works.slice(0, moves.limit).map((w) => card(w)), more: works.length > moves.limit,
    artistsHTML: artistsOf(works) });
}

// ——— Privacy, Terms, Contact (real addresses) and "Page not found" ———
const salesOpen = () => COMMUNITY && Boolean(member.flags?.sales_enabled);
function renderPrivacy(root) { root.innerHTML = privacyPage({ salesOn: salesOpen(), safety: featureOn('account_safety') }); }
function renderTerms(root) { root.innerHTML = termsPage({ salesOn: salesOpen(), originals: originalsOn(), safety: featureOn('account_safety') }); }
const contact = { email: null, loaded: false, loading: false };
async function loadContact() {
  if (contact.loading || !cloud) return; // the page renders again once the backend is connected
  contact.loading = true;
  contact.email = cloud.contactEmail ? await cloud.contactEmail().catch(() => null) : null;
  contact.loaded = true;
  contact.loading = false;
  if (currentView() === 'contact') renderView();
}
function renderContact(root) {
  if (COMMUNITY && !contact.loaded) setTimeout(loadContact, 0);
  root.innerHTML = contactPage({ email: contact.email, loading: COMMUNITY && !contact.loaded, community: COMMUNITY });
}
function renderNotFound(root) { root.innerHTML = notFoundPage(); }

// ——— Museum mode (switch museum_mode, migration 0054) ———
// The Gallery Hall walks through member works one at a time on a dark wall; the Viewing Room
// shows one work full screen with the artist's own description. Looking only: nothing here
// counts as an admiration or a vote, and rankings are untouched.
const museumOn = () => featureOn('museum_mode');
const hall = { index: 0 };
const hallList = () => hallWorks(curated(world.artworks));
function renderHall(root) {
  if (!museumOn()) return renderNotFound(root);
  const works = hallList();
  const id = route().param;
  if (id) hall.index = hallIndexOf(works, id);
  hall.index = Math.min(hall.index, Math.max(0, works.length - 1));
  const work = works[hall.index];
  root.innerHTML = hallHTML({ work, artist: work && artistOf(work), index: hall.index, total: works.length });
  const wall = $('.hall-wall', root);
  if (!wall) return;
  let start = null;
  wall.addEventListener('touchstart', (e) => { const p = e.touches[0]; start = e.touches.length === 1 && p.clientX > 24 ? { x: p.clientX, y: p.clientY } : null; }, { passive: true });
  wall.addEventListener('touchend', (e) => {
    const p = e.changedTouches[0];
    if (start && Math.abs(p.clientX - start.x) > 50 && Math.abs(p.clientX - start.x) > Math.abs(p.clientY - start.y)) hallGo(p.clientX < start.x ? 1 : -1);
    start = null;
  }, { passive: true });
}
function hallGo(dir) {
  const works = hallList();
  if (works.length < 2) return;
  hall.index = hallStep(hall.index, works.length, dir);
  const target = `hall/${encodeURIComponent(works[hall.index].id)}`;
  history.replaceState(null, '', `#${target}`);
  renderView();
}
function renderViewing(root) {
  if (!museumOn()) return renderNotFound(root);
  const w = world.artworkById[route().param];
  if (!w || !w.member || w.sample || !w.image || !curated([w]).length) return renderNotFound(root);
  root.innerHTML = viewingHTML({ work: w, artist: artistOf(w), story: w.description || '' });
}

// ——— Swipe discovery (switch swipe_discovery, migration 0039) ———
// One work at a time, full screen: right admires, left passes, up treasures, tap opens it. The first
// card each visit is the Art of the Day. What follows comes from the personal feed (core/feed.js).
// A swipe is exactly the same admiration, treasure or pass as the buttons elsewhere: rankings,
// battles and the Index work as before, and paid plans play no part in what is shown.
const swipe = { cover: true, coverId: null, current: null, reason: '', next: null, seen: new Set(), history: [], leaving: false };
const swipeOn = () => featureOn('swipe_discovery');
function swipePool() { return curated(catalog()).filter((w) => !isMine(w)); }
function swipePick() {
  const seen = new Set([...swipe.seen, ...Object.keys(state.interactions)]);
  if (swipe.current) seen.add(swipe.current.id);
  return nextArtwork(swipePool(), state.taste, Math.random, { seen, popularity: (w) => Math.max(0, world.influence[w.id] || 0) });
}
function swipeFill() {
  if (!swipe.current) {
    const p = swipePick();
    swipe.current = p?.artwork || null;
    swipe.reason = p?.reason || '';
  }
  if (swipe.current && (!swipe.next || swipe.next.artwork.id === swipe.current.id)) swipe.next = swipePick();
}
function swipeCoverArt() {
  const top = curated(world.topArtworks().map((r) => r.item))[0] || null;
  const hung = originalsOn() ? heroOriginal(catalog(), Math.floor(Date.now() / 864e5)) : null;
  return artOfTheDay({ hung, masterpiece: todaysMasterpiece()?.artwork || null, top });
}
function renderSwipe(root) {
  if (!swipeOn()) return renderNotFound(root);
  const coverArt = swipe.cover ? swipeCoverArt() : null;
  if (swipe.cover && !coverArt) swipe.cover = false;
  if (!swipe.cover) swipeFill();
  const w = swipe.cover ? coverArt : swipe.current;
  if (!w) { root.innerHTML = swipePage({ done: true }); return; }
  const a = artistOf(w);
  const date = formatDate(new Date(), { month: 'long', day: 'numeric' });
  const top = swipeCardHTML(w, {
    top: true, cover: swipe.cover, artist: a, following: Boolean(a && state.follows[a.id]),
    eyebrow: swipe.cover ? `${t('Art of the Day')} · ${date}` : swipeReason(swipe.reason, w.style),
    story: swipe.cover && w.story ? t(w.story) : '',
    medium: [w.original ? t(w.medium) : w.medium, w.year].filter(Boolean).join(' · '),
  });
  const under = swipe.cover ? (swipeFill(), swipe.current) : swipe.next?.artwork;
  root.innerHTML = swipePage({ top, under: under ? swipeCardHTML(under) : '', reaction: reactionOf(w.id),
    canUndo: swipe.history.length > 0, count: swipe.seen.size });
  bindSwipeDrag($('.swipe-card.is-top', root));
}
/** Act on the card on top: store the reaction, send it off screen, bring up the next one. */
function swipeCommit(kind) {
  if (swipe.leaving || !swipeOn()) return;
  const w = swipe.cover ? swipeCoverArt() : swipe.current;
  if (!w) return;
  const prev = reactionOf(w.id) || null;
  const next = swipeReaction(kind, prev);
  if (next) setReaction(w, next);
  swipe.history.push({ id: w.id, prev, cover: swipe.cover });
  if (swipe.history.length > 30) swipe.history.shift();
  swipe.seen.add(w.id);
  const el = $('.swipe-card.is-top');
  const advance = () => {
    swipe.leaving = false;
    if (swipe.cover) swipe.cover = false;
    else { swipe.current = swipe.next?.artwork || null; swipe.reason = swipe.next?.reason || ''; swipe.next = null; }
    if (currentView() === 'swipe') renderView();
  };
  if (!el || reducedMotion.matches) return advance();
  swipe.leaving = true;
  el.style.transition = '';
  el.style.transform = '';
  el.classList.add('is-leaving', `is-${kind}`);
  setTimeout(advance, 260);
}
/** Put the last card back on top, with the reaction it had before. */
function swipeUndo() {
  const h = swipe.history.pop();
  if (!h || swipe.leaving) return;
  const w = world.artworkById[h.id];
  if (!w) return;
  if ((reactionOf(w.id) || null) !== h.prev) setReaction(w, h.prev);
  swipe.seen.delete(w.id);
  if (h.cover) swipe.cover = true;
  else { swipe.next = swipe.current ? { artwork: swipe.current, reason: swipe.reason } : null; swipe.current = w; swipe.reason = ''; }
  renderView();
}
function bindSwipeDrag(card) {
  if (!card) return;
  let start = null, last = null;
  const move = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 8) return;
    // Capture only once it is a drag, so a plain tap still reaches the picture (and opens the work).
    if (!start.moved) card.setPointerCapture?.(e.pointerId);
    start.moved = true;
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp, px: last?.x ?? start.x, py: last?.y ?? start.y, pt: last?.t ?? start.t };
    card.style.transform = `translate(${dx}px, ${Math.min(dy, 40)}px) rotate(${dx / 18}deg)`;
    card.dataset.lean = swipeLean(dx, dy) || '';
  };
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y, dt = Math.max(1, (last?.t ?? e.timeStamp) - (last?.pt ?? start.t));
    const vx = last ? (last.x - last.px) / dt : 0, vy = last ? (last.y - last.py) / dt : 0;
    const moved = start.moved;
    start = null; last = null;
    card.classList.remove('is-dragging');
    if (!moved) return;
    // A drag is not a tap: keep the click that follows from opening the work.
    card.addEventListener('click', (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true });
    const kind = swipeAction(dx, dy, { vx, vy });
    if (kind) return swipeCommit(kind);
    card.dataset.lean = '';
    card.style.transition = 'transform .25s ease';
    card.style.transform = '';
  };
  card.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.swipe-by button, .swipe-begin')) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
    card.style.transition = 'none';
    card.classList.add('is-dragging');
  });
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', (e) => { if (start?.id === e.pointerId) { start = null; card.style.transform = ''; card.dataset.lean = ''; card.classList.remove('is-dragging'); } });
}

// ——— Discovery loop and Taste Map (switches discovery_loop and taste_map, migration 0030) ———
// Picks are personal and never touch rankings, battles or the Index. Guests pick on this device; their
// picks move to their account when they sign in. With the switches off, these pages don't exist.
const featureOn = (key) => COMMUNITY && Boolean(member.features?.[key]);
const taste = { pair: null, recent: [], choices: null, share: null, loadedFor: null, busy: false, shared: new Map(), voiceClosed: new Set(), testing: 0 };
const tasteChoices = () => (me ? taste.choices || [] : loadGuestChoices());
const tastePool = () => curated(world.artworks).filter((w) => !isMine(w));
function tasteMapFor(choices) {
  const map = tasteMap(choices, (id) => world.artworkById[id]);
  // Medium is stored as an id (oil, photography…): show its name.
  return { ...map, dims: map.dims.map((d) => ({ ...d, rows: d.rows.map((r) => ({ ...r, value: d.key === 'category' ? categoryById[r.value]?.label || r.value : r.value })) })) };
}
/** "The Taste Map talks back" (switch taste_voice, 0047): after every 10th pick, one true sentence
 * from the last picks, or nothing. Medium and movement only. */
function tasteVoice(choices) {
  if (!featureOn('taste_voice') || !isVoiceTurn(choices.length) || taste.voiceClosed.has(choices.length)) return null;
  const obs = tasteObserve(choices, (id) => world.artworkById[id]);
  return obs && { ...obs, label: obs.key === 'category' ? categoryById[obs.value]?.label || obs.value : obs.value };
}
function nextTastePair({ allowTest = true } = {}) {
  const choices = tasteChoices();
  const voice = allowTest && tasteVoice(choices);
  const test = voice && tasteTestPair(voice, tastePool(), { recent: taste.recent });
  taste.testing = test ? choices.length : 0;
  taste.pair = test || pickPair(tastePool(), { recent: taste.recent });
  if (taste.pair) taste.recent = [...taste.pair.map((w) => w.id), ...taste.recent].slice(0, 24);
}
async function loadTaste() {
  if (!me || taste.loadedFor === me.id) return;
  taste.loadedFor = me.id;
  try {
    const guest = loadGuestChoices();
    if (guest.length) {
      await cloud.importTasteChoices(guest.map(({ winner, loser }) => ({ winner, loser })));
      clearGuestChoices();
    }
    const [choices, share] = await Promise.all([cloud.myTasteChoices(), cloud.myTasteShare().catch(() => null)]);
    Object.assign(taste, { choices, share });
  } catch (e) {
    taste.loadedFor = null;
    toast(e?.message || t('Your picks couldn’t be loaded. Try again.'), { force: true });
  }
  if (currentView() === 'taste') renderView();
}
const tasteShareURL = (id) => `${location.origin}${location.pathname}#tastemap/${id}`;
function renderTaste(root) {
  if (!featureOn('discovery_loop')) return renderNotFound(root);
  if (me && taste.loadedFor !== me.id) loadTaste();
  if (!taste.pair || taste.pair.some((w) => !world.artworkById[w.id])) nextTastePair();
  const choices = tasteChoices();
  const card = (w) => {
    const artist = world.artistById[w.artistId];
    return pickCardHTML(w, { artist, reaction: reactionOf(w.id), following: Boolean(state.follows[w.artistId]) });
  };
  const title = (id) => world.artworkById[id]?.title;
  root.innerHTML = tastePage({
    pair: taste.pair, cards: taste.pair ? taste.pair.map(card) : [], map: tasteMapFor(choices), showMap: featureOn('taste_map'),
    signedIn: Boolean(me), guestCount: me ? 0 : choices.length, busy: taste.busy,
    picks: choices.map((c) => ({ id: c.id, winnerTitle: title(c.winner), loserTitle: title(c.loser) })).filter((p) => p.winnerTitle && p.loserTitle),
    share: me && taste.share ? tasteShareURL(taste.share) : '',
    voice: tasteVoice(choices), testing: taste.testing > 0 && taste.testing === choices.length,
  });
}
async function renderSharedTaste(root) {
  if (!featureOn('taste_map')) return renderNotFound(root);
  const id = route().param;
  if (!/^[0-9a-f-]{36}$/i.test(id)) { root.innerHTML = sharedTasteMissing(); return; }
  if (!taste.shared.has(id)) {
    root.innerHTML = `<div class="shell taste"><p class="muted">${t('Loading…')}</p></div>`;
    const data = await cloud.publicTasteMap(id).catch(() => null);
    taste.shared.set(id, data);
    if (currentView() !== 'tastemap' || route().param !== id) return;
  }
  const data = taste.shared.get(id);
  root.innerHTML = data ? sharedTastePage({ name: data.name, map: tasteMapFor(data.choices || []) }) : sharedTasteMissing();
}
async function tastePick(winnerId) {
  if (taste.busy || !taste.pair) return;
  const loser = taste.pair.find((w) => w.id !== winnerId);
  if (!loser || !taste.pair.some((w) => w.id === winnerId)) return;
  taste.busy = true;
  $('.taste-pair')?.classList.add('is-leaving');
  try {
    if (me) {
      const id = await cloud.recordTasteChoice(winnerId, loser.id);
      taste.choices = [{ id, winner: winnerId, loser: loser.id, created_at: new Date().toISOString() }, ...(taste.choices || [])];
    } else {
      saveGuestChoices([{ id: `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, winner: winnerId, loser: loser.id, at: Date.now() }, ...loadGuestChoices()]);
    }
  } catch (e) {
    toast(e?.message || t('That pick wasn’t saved. Try again.'), { force: true });
  }
  // A deliberate pause between pairs (none when the visitor prefers less motion).
  await new Promise((ok) => setTimeout(ok, reducedMotion.matches ? 0 : 420));
  taste.busy = false;
  nextTastePair();
  if (currentView() === 'taste') renderView();
}
// ——— Contextual rankings (switch context_rankings, migration 0031) ———
// Alongside the Rankings, never replacing them: people counts from the server (totals only), real
// member works only. With the switch off, this page doesn't exist.
const ctx = { cache: new Map() };
const CTX_TTL = 5 * 60 * 1000;
async function loadContext(key, fetcher) {
  ctx.cache.set(key, { loading: true, at: Date.now() });
  let entry;
  try { entry = { data: await fetcher(), at: Date.now() }; } catch { entry = { failed: true, at: Date.now() }; }
  ctx.cache.set(key, entry);
  if (currentView() === 'context') renderView();
}
function renderContext(root) {
  if (!featureOn('context_rankings')) return renderNotFound(root);
  const [tabRaw, value = ''] = route().param.split('/');
  const tab = ['new', 'medium', 'movement'].includes(tabRaw) ? tabRaw : 'new';
  let choices = [], chosen = '', ids = null;
  if (tab === 'medium') {
    choices = CATEGORIES.map((c) => ({ href: `#context/medium/${c.id}`, label: t(c.label), on: c.id === value }));
    const c = categoryById[value];
    if (c) { chosen = t(c.label); ids = world.artworks.filter((w) => w.category === c.id).map((w) => w.id); }
  } else if (tab === 'movement') {
    choices = STYLES.map((s) => ({ href: `#context/movement/${styleSlug(s)}`, label: t(s), on: styleSlug(s) === value }));
    const s = STYLES.find((x) => styleSlug(x) === value);
    if (s) { chosen = t(s); ids = world.artworks.filter((w) => w.style === s).map((w) => w.id); }
  }
  const key = tab === 'new' ? 'new' : `${tab}/${value}`;
  let entry = ctx.cache.get(key);
  if ((tab === 'new' || ids) && (!entry || (!entry.loading && Date.now() - entry.at > CTX_TTL))) {
    entry = { loading: true };
    loadContext(key, tab === 'new' ? () => cloud.risingThisWeek() : () => (ids.length ? cloud.audienceRanking(ids.slice(0, 1000)) : Promise.resolve({ audience: 0, enough: false, works: [], from: new Date(Date.now() - 90 * 864e5).toISOString(), to: new Date().toISOString() })));
  }
  const data = entry?.data || null;
  const rows = (data?.works || []).map((r) => {
    const work = world.artworkById[r.id];
    return work && !work.sample ? { ...r, work, artistName: world.artistById[work.artistId]?.name } : null;
  }).filter(Boolean);
  root.innerHTML = contextPage({ tab, choices, chosen, data, rows, loading: Boolean(entry?.loading), failed: Boolean(entry?.failed), originals: originalsOn() });
}
// Foundations: the masters of Dominican art (editorial; never ranked, priced or counted as members).
function renderFoundations(root) { root.innerHTML = foundationsPage(); }
function renderMaster(root) { root.innerHTML = masterPage(route().param); }
function renderMuseum(root) { root.innerHTML = museumPage(); }
// Featured artists from the book: texts load on demand from src/data/featured/ (not part of the app download).
const featured = { index: null, bySlug: new Map(), artists: new Map(), loading: new Set() };
async function loadFeatured(key, url) {
  if (featured.loading.has(key)) return;
  featured.loading.add(key);
  let data;
  try { const res = await fetch(url); data = res.ok ? await res.json() : false; } catch { data = false; }
  featured.loading.delete(key);
  if (key === 'index') { featured.index = data; for (const e of data || []) featured.bySlug.set(e.slug, e); } else featured.artists.set(key, data);
  if (currentView() === 'featured') renderView();
}
function renderFeatured(root) {
  const slug = route().param;
  if (featured.index === null) setTimeout(() => loadFeatured('index', `${FEATURED_DIR}/index.json`), 0);
  if (!slug) { root.innerHTML = featuredPage(featured.index); return; }
  if (!isFeaturedSlug(slug)) { root.innerHTML = featuredArtistPage(false); return; }
  if (!featured.artists.has(slug)) setTimeout(() => loadFeatured(slug, `${FEATURED_DIR}/${slug}.json`), 0);
  const list = featured.index || [];
  const i = list.findIndex((e) => e.slug === slug);
  root.innerHTML = featuredArtistPage(featured.artists.has(slug) ? featured.artists.get(slug) : null, { prev: list[i - 1], next: i >= 0 ? list[i + 1] : undefined });
}

// ——— Shop: original work for sale, plus auctions ending soon ———
const shop = { category: '', sort: 'new', limit: 24, filters: emptyFilters(), draft: emptyFilters(), draftSort: 'new' };
/** Every work on sale in the Shop, before any filter. */
const shopBase = () => world.artworks.filter((w) => w.member && !isMine(w) && forSale(w) && listedPrice(w) != null);
const shopFiltersOn = () => featureOn('shop_filters');
const shopFilterSheet = () => filterSheetHTML({ draft: shop.draft, sort: shop.draftSort, sorts: Object.entries(shopSorts()).map(([k, v]) => [k, v.label]),
  count: filterWorks(shopBase(), shop.draft, listedPrice).length, categories: CATEGORIES, styles: STYLES });
const shopSorts = () => ({ new: SORTS.new, priceLow: SORTS.priceLow, priceHigh: SORTS.priceHigh });
const shopSwitch = (on) => `<div class="seg seg-gold shop-switch" role="tablist">${[['shop', 'Buy now'], ['auctions', 'Auctions']].map(([k, v]) =>
  `<a role="tab" href="#${k}" aria-selected="${on === k}" class="${on === k ? 'is-on' : ''}">${t(v)}</a>`).join('')}</div>`;

/** Quick ways in: the money pages first, then the rest. Shown on Home and Me. */
function quickLinksHTML(items) {
  return `<nav class="quick-links" aria-label="${esc(t('Quick links'))}">${items.map(([href, icon, label, money]) =>
    `<a class="quick-link${money ? ' is-money' : ''}" href="${href}">${Icon(icon, { size: 18 })}<span>${t(label)}</span></a>`).join('')}</nav>`;
}

function renderShop(root) {
  if (COMMUNITY && (auctionsState.list.live == null || Date.now() - auctionsState.at.live > 60_000)) setTimeout(() => loadAuctions('live'), 0);
  const panel = shopFiltersOn();
  const all = (panel ? filterWorks(shopBase(), shop.filters, listedPrice) : shopBase().filter((w) => !shop.category || w.category === shop.category))
    .sort(shopSorts()[shop.sort].fn);
  const shown = all.slice(0, shop.limit);
  const app = isNativeApp(); // the iPhone app hides auctions while they are in test mode
  const ending = app ? [] : (auctionsState.list.live || []).slice(0, 4);
  root.innerHTML = `<div class="shell shop">
    <header class="page-head page-head-row">
      <div><p class="eyebrow">${t('Shop')}</p><h1 class="display-lg">${t('Original art for sale')}</h1>
        <p class="muted">${app ? t('Buy directly from the artist or make an offer.') : t('Buy directly from the artist, make an offer, or bid in an auction.')}</p></div>
      ${panel ? filterButtonHTML(shop.filters) : Select('shop-sort', Object.entries(shopSorts()).map(([k, v]) => ({ value: k, label: t(v.label) })), shop.sort, t('Sort'))}
    </header>
    ${app ? '' : shopSwitch('shop')}
    ${ending.length ? `<section class="shop-ending">${SectionHeader({ eyebrow: 'Auctions', title: 'Ending soon', action: `<a class="link-arrow" href="#auctions">${t('See all')} ${Icon('arrow', { size: 16 })}</a>` })}
      <div class="auction-grid">${ending.map((a) => auctionCard(a, { image: storageImage })).join('')}</div></section>` : ''}
    ${panel ? filterChipsHTML(shop.filters, { categoryLabel: (id) => categoryById[id]?.label || id }) : CategoryFilter(CATEGORIES, shop.category, { act: 'shop-cat', allLabel: t('All mediums') })}
    <p class="muted">${tn(all.length, '{n} work for sale', '{n} works for sale')}</p>
    ${shown.length ? ArtworkGrid(shown.map((w) => card(w, { details: true, price: listedPrice(w) })))
      : EmptyState({ icon: 'collection', title: 'Nothing for sale yet', body: 'When artists list original work with a price, it appears here.', action: `<a class="btn btn-secondary" href="#join"><span>${t('Sell your art on Abremi')}</span></a>` })}
    ${all.length > shown.length ? `<div class="section-foot center">${PremiumButton(t('Show more · {n} remaining', { n: all.length - shown.length }), { act: 'shop-more', variant: 'secondary' })}</div>` : ''}
  </div>`;
  $('#shop-sort', root)?.addEventListener('change', (e) => { shop.sort = e.target.value; shop.limit = 24; renderView(); });
}

function renderAuctions(root) {
  const tab = auctionsState.tab;
  if (COMMUNITY && (auctionsState.list[tab] == null || Date.now() - auctionsState.at[tab] > 20_000)) setTimeout(() => loadAuctions(tab), 0);
  root.innerHTML = auctionsPage({ tab, list: auctionsState.list[tab], demo: !COMMUNITY, image: storageImage,
    artist: Boolean(me) && world.artworks.some(isMine), switchHTML: shopSwitch('auctions') });
}

function renderAuction(root) {
  const id = route().param;
  if (!COMMUNITY) { root.innerHTML = auctionsPage({ demo: true }); return; }
  const entry = auctionsState.one.get(id);
  if (!entry || (!entry.loading && Date.now() - entry.at > 15_000)) setTimeout(() => loadAuction(id), 0);
  const a = entry?.a;
  keepFields(root, () => {
    root.innerHTML = a === undefined ? `<div class="shell">${LoadingSkeleton({ cards: 2, variant: 'list' })}</div>`
      : a ? auctionPage(a, { image: storageImage, artistName: world.artistById[a.artist_id]?.name || '', signedIn: Boolean(me),
        bidError: auctionsState.bidError?.id === id ? auctionsState.bidError.msg : '' })
      : `<div class="shell">${EmptyState({ icon: 'clock', title: 'Auction not found', body: 'It may have been cancelled.', action: `<a class="btn btn-secondary" href="#auctions"><span>${t('Auctions')}</span></a>` })}</div>`;
  });
}

// Countdowns tick every second; when one reaches zero on its own page, fetch the result.
setInterval(() => {
  for (const el of $$('[data-ends]')) {
    const text = timeLeft(el.dataset.ends);
    if (el.textContent !== text) el.textContent = text;
  }
  if (route().name === 'auction') {
    const e = auctionsState.one.get(route().param);
    if (e?.a?.status === 'live' && Date.parse(e.a.ends_at) <= Date.now() && !e.loading && Date.now() - e.at > 2000) loadAuction(route().param);
  }
}, 1000);

function renderPost(root) {
  const id = route().param;
  if (!COMMUNITY) { root.innerHTML = feedPage({ demo: true }); return; }
  const entry = social.posts.get(id);
  if (!entry || (!entry.loading && Date.now() - entry.at > 30_000)) setTimeout(() => loadPost(id), 0);
  const p = entry?.post;
  keepFields(root, () => {
    root.innerHTML = `<div class="shell post-page">
      <a class="link-arrow back-link" href="#community">${Icon('back', { size: 14 })} ${t('Community')}</a>
      ${p === undefined ? LoadingSkeleton({ cards: 2, variant: 'list' }) : p
        ? `${postHTML(p, { full: true })}${commentsSection(`post:${id}`, { canComment: !p.hidden })}`
        : EmptyState({ icon: 'user', title: 'Post not found', body: 'It may have been deleted or hidden.', action: `<a class="btn btn-secondary" href="#community"><span>${t('Community')}</span></a>` })}
    </div>`;
  });
}

function artistPostsHTML(artistId) {
  const entry = social.artist.get(artistId);
  if (!entry || (!entry.loading && Date.now() - entry.at > 30_000)) setTimeout(() => loadArtistPosts(artistId), 0);
  if (!entry?.list) return LoadingSkeleton({ cards: 2, variant: 'list' });
  return entry.list.length ? `<div class="post-list">${entry.list.map((p) => postHTML(p)).join('')}</div>`
    : EmptyState({ icon: 'user', title: 'No posts yet', body: 'Studio updates from this artist appear here.' });
}

function homePostsHTML() {
  if (!COMMUNITY) return '';
  if (!social.home || Date.now() - social.homeAt > 60_000) setTimeout(loadHomePosts, 0);
  const list = (social.home || []).slice(0, 3);
  return `<section class="section home-community">
    ${SectionHeader({ eyebrow: 'Community', title: 'From the studios', action: `<a class="link-arrow" href="#community">${t('See all')} ${Icon('arrow', { size: 16 })}</a>` })}
    ${list.length ? `<div class="post-list post-list-home">${list.map((p) => postHTML(p)).join('')}</div>`
      : social.home ? `<p class="muted">${t('No posts yet.')} <a href="#community">${t('Be the first to share what you’re working on.')}</a></p>` : ''}
  </section>`;
}

// ——— Collector Radar and Drops (community mode) ———
const radar = { list: null, tab: 'received', drops: null, dropsAt: 0, scheduled: [], inquiryFor: null };
async function loadInbox() {
  if (!cloud?.inquiries || !me) return;
  try { radar.list = await cloud.inquiries(); } catch { return; }
  if (currentView() === 'inbox' && !sheetRenderer) renderView();
  else { const m = $('#menu-inbox'); const n = radar.list.filter((q) => q.unread).length; if (m) m.textContent = n ? `Inbox (${n})` : 'Inbox'; }
}
// ——— Founding artists (chosen by moderators; editorial, never ranked) ———
const founding = { ids: [], at: 0 };
async function loadFounding(force = false) {
  if (!cloud?.foundingArtists || (!force && Date.now() - founding.at < 60_000)) return;
  founding.at = Date.now();
  try { founding.ids = (await cloud.foundingArtists()).map((f) => f.artist_id); } catch { return; }
  if (['home', 'artist', 'artists', 'join', 'discover'].includes(currentView()) && !sheetRenderer && !document.activeElement?.matches('input, textarea, select')) renderView();
}
const isFounding = (id) => founding.ids.includes(id);

// ——— Apply to be featured (switch featured_applications, 0059) ———
const feat = { mine: null, at: 0, loading: false, form: null, error: '', sending: false, queue: null, queueError: '', queueAt: 0 };
const featOn = () => COMMUNITY && featureOn('featured_applications') && !!cloud?.myFeaturedApplication;
function loadFeat(force = false) {
  if (!featOn() || !me || feat.loading || (!force && Date.now() - feat.at < 60_000)) return;
  feat.loading = true;
  cloud.myFeaturedApplication().then((d) => { feat.mine = d; }).catch(() => {})
    .finally(() => { feat.loading = false; feat.at = Date.now(); if (currentView() === 'artist' && !sheetRenderer) renderView(); });
}
function loadFeatQueue(force = false) {
  if (!featOn() || !isAdmin || (!force && feat.queue && Date.now() - feat.queueAt < 15_000)) return;
  feat.queueAt = Date.now();
  cloud.adminFeaturedApplications().then((q) => { feat.queue = q || []; feat.queueError = ''; })
    .catch((e) => { feat.queue = feat.queue || []; feat.queueError = e?.message || 'Could not load applications.'; })
    .finally(() => { if (currentView() === 'admin' && !sheetRenderer) renderView(); });
}
function featForm() {
  const val = (id) => document.getElementById(id)?.value ?? '';
  return { statement: val('feat-statement'), links: [1, 2, 3].map((i) => val(`feat-link-${i}`)), honest: !!document.getElementById('feat-honest')?.checked };
}
const featSheet = () => featuredApplySheetHTML({ ...(feat.form || {}), error: feat.error, sending: feat.sending });
document.addEventListener('input', (e) => { // live character count in the apply sheet
  if (e.target?.id !== 'feat-statement') return;
  const out = document.querySelector('.feat-count');
  if (out) out.textContent = t('{n} of {max} characters (at least {min})', { n: e.target.value.trim().length, max: 1000, min: 40 });
});

// ——— Verified artists (identity confirmed by a moderator; never ranked) ———
const verified = { map: {}, at: 0 };
async function loadVerified(force = false) {
  if (!cloud?.verifiedArtists || (!force && Date.now() - verified.at < 60_000)) return;
  verified.at = Date.now();
  try { verified.map = Object.fromEntries((await cloud.verifiedArtists()).map((v) => [v.artist_id, v])); } catch { return; }
  if (['home', 'artist', 'artwork', 'discover'].includes(currentView()) && !document.activeElement?.matches('input, textarea, select')) {
    if (sheetRenderer) refreshSheet(); else renderView();
  }
}
// ——— When an artist's career began (member artists set it; display only) ———
const activeSince = { map: {}, at: 0 };
async function loadActiveSince(force = false) {
  if (!cloud?.artistsActiveSince || (!force && Date.now() - activeSince.at < 60_000)) return;
  activeSince.at = Date.now();
  try { activeSince.map = Object.fromEntries((await cloud.artistsActiveSince()).map((x) => [x.artist_id, x.year])); } catch { return; }
  if (currentView() === 'artist' && !sheetRenderer && !document.activeElement?.matches('input, textarea, select')) renderView();
}
/** "Active since 1994" when the artist gave it, "On Abremi since 2026" for other members, "since 2014" for samples. */
function sinceLabel(a) {
  if (!a.member) return a.debutYear ? t('since {year}', { year: a.debutYear }) : '';
  if (COMMUNITY) loadActiveSince();
  const y = activeSince.map[a.id];
  return y ? t('Active since {year}', { year: y }) : t('On Abremi since {year}', { year: a.debutYear });
}

const isVerified = (id) => Boolean(COMMUNITY && (loadVerified(), verified.map[id]));
const verifiedBadge = (id) => (isVerified(id)
  ? ` <span class="verified-badge" title="Identity confirmed by Abremi${verified.map[id].managed ? '. Studio managed by the artist’s family' : ''}">${Icon('check', { size: 12 })}<span>Verified</span></span>` : '');

// ——— Artist trust (switch artist_insights, migration 0032) ———
// What the artist states, what Abremi verified and what the community did, kept apart; plus the
// artist's own wish for how images of their work may be reused. With the switch off, none of it shows.
const imageUse = new Map(); // artistId → { policy, loading, at }
function imageUseOf(artistId) {
  let e = imageUse.get(artistId);
  if (!e || (!e.loading && Date.now() - e.at > 5 * 60_000)) {
    e = { policy: e?.policy ?? null, loading: !e };
    imageUse.set(artistId, e);
    cloud.imageUse(artistId)
      .then((policy) => imageUse.set(artistId, { policy, loading: false, at: Date.now() }))
      .catch(() => imageUse.set(artistId, { policy: null, loading: false, at: Date.now() }))
      .finally(() => { if (sheetRenderer) refreshSheet(); else if (['artist', 'art'].includes(route().name)) renderView(); });
  }
  return e;
}
function artistTrustHTML(a, works) {
  const followers = Object.values(world.followersOf(a)).reduce((x, y) => x + y, 0);
  let admirations = 0, treasures = 0;
  for (const r of works) {
    const c = world.countsOf(r.item);
    admirations += Object.values(c.likes || {}).reduce((x, y) => x + y, 0);
    treasures += Object.values(c.saves || {}).reduce((x, y) => x + y, 0);
  }
  const u = imageUseOf(a.id);
  return trustPanelHTML({
    stated: { place: Boolean(a.city || a.country), bio: Boolean(a.bio), statement: Boolean(a.statement), links: Boolean(a.website || a.instagram) },
    verified: isVerified(a.id), managed: Boolean(isVerified(a.id) && verified.map[a.id].managed),
    community: { followers, admirations, treasures }, policy: u.policy, loading: u.loading, isMe: Boolean(a.isMe),
  });
}

// ——— Certificates of authenticity (#certificate/CODE) ———
const certs = new Map(); // code → { data, error, loading }
function renderCertificate(root) {
  const v = lazyPage(root, 'certificate');
  if (!v) return;
  const code = decodeURIComponent(route().param || '').trim().toUpperCase();
  if (!code) { root.innerHTML = v.certificateCheckHTML({ code: $('#cert-code', root)?.value || '' }); return; } // keep a half-typed code across redraws
  if (!v.CODE_RE.test(code)) { root.innerHTML = v.certificateCheckHTML({ code, error: 'That doesn’t look like an Abremi certificate code (ABR-XXXX-XXXX-XXXX).' }); return; }
  if (!COMMUNITY || !cloud?.verifyCertificate) { root.innerHTML = v.certificateCheckHTML({ code, error: 'Certificates can be checked once accounts are live.' }); return; }
  const entry = certs.get(code);
  if (!entry) {
    certs.set(code, { loading: true });
    cloud.verifyCertificate(code)
      .then((data) => certs.set(code, { data, error: data ? '' : 'No certificate has this code. Check it for typos, or contact the seller and Abremi.' }))
      .catch((e) => certs.set(code, { error: e?.message || 'Could not check the certificate right now.' }))
      .finally(() => { if (currentView() === 'certificate') renderView(); });
  }
  if (!entry || entry.loading) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 2, variant: 'list' })}</div>`; return; }
  if (!entry.data) { certs.delete(code); root.innerHTML = v.certificateCheckHTML({ code, error: entry.error }); return; }
  const w = world.artworkById[entry.data.artwork_id];
  root.innerHTML = v.certificateHTML(entry.data, { image: w ? ArtImage(w, { eager: true }) : '', medium: w?.medium || '', origin: location.origin });
}
function foundingHTML({ fallback = false } = {}) {
  if (!COMMUNITY) return '';
  loadFounding();
  let artists = founding.ids.map((id) => world.artistById[id]).filter(Boolean);
  const chosen = artists.length > 0;
  // Until the team picks founding artists, the Artists page shows the real members who joined first.
  if (!chosen && fallback) artists = world.artists.filter((a) => a.member && !a.isMe).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0)).slice(0, 8);
  if (!artists.length) return '';
  return `<section class="section founding">
    ${SectionHeader({ eyebrow: chosen ? 'Chosen by Abremi' : 'Members', title: 'Founding artists', action: `<a class="link-arrow" href="${featOn() && me ? `#artist/${myArtistId()}` : '#join'}">${t('Become one')} ${Icon('arrow', { size: 16 })}</a>` })}
    <p class="muted founding-note">${chosen ? t('The first artists to show their work on Abremi. Chosen by our team, not ranked: their place in the rankings comes from admirations and treasures, like everyone’s.') : t('The first real artists to show their work on Abremi. Not ranked: their place in the rankings comes from admirations and treasures, like everyone’s.')}</p>
    <div class="artist-grid">${artists.map((a) => ArtistCard(a, { cover: coverOf(a.id), following: !!state.follows[a.id], rank: world.globalArtistRanks[a.id], signals: signalChips(a.id) })).join('')}</div>
  </section>`;
}

async function loadDrops(force = false) {
  if (!cloud?.drops || (!force && Date.now() - radar.dropsAt < 30_000)) return;
  radar.dropsAt = Date.now();
  try {
    const [list, scheduled] = await Promise.all([cloud.drops(), me && cloud.scheduledWorks ? cloud.scheduledWorks() : []]);
    radar.drops = list; radar.scheduled = scheduled || [];
  } catch { radar.drops ||= []; }
  if (currentView() === 'home' && !sheetRenderer && !document.activeElement?.matches('input, textarea, select')) renderView();
}
const storageImage = (path) => imageURL(path, cloud?.storageBase || '');
/** A card for a drop's work: from the catalog once released, or the artist's own scheduled copy. */
function dropWorkCard(id) {
  const w = world.artworkById[id];
  if (w) return card(w);
  const x = radar.scheduled.find((s) => s.id === id);
  return x ? `<article class="art-card is-scheduled"><div class="art-frame"><img src="${esc(storageImage(x.thumb_path))}" alt="" loading="lazy"></div>
    <div class="art-caption"><div class="art-caption-main"><h3 class="art-title">${esc(x.title)}</h3><p class="art-meta">Scheduled · only you can see it</p></div></div></article>` : '';
}

/** Open the inquiry form for a work or an artist (community mode). */
function openInquiry({ artworkId = null, artistId = null, kind }) {
  if (!me) return openSignIn();
  const w = artworkId ? world.artworkById[artworkId] : null;
  const a = w ? artistOf(w) : world.artistById[artistId];
  if (a?.original || w?.original) return openSheet(() => originalInquirySheet(w?.original ? w : null));
  if (!a || a.sample || w?.sample) return toast('Sample works and artists can’t be contacted.');
  if (a.isMe) return toast('That’s your own work.');
  radar.inquiryFor = { artworkId: w?.id || null, artistId: a.id };
  openSheet(() => inquirySheet({ artwork: w ? { id: w.id, title: w.title, available: forSale(w) } : null, artist: { id: a.id, name: a.name },
    asArtist: !w && a.member && state.user.role === 'artist',
    kind: kind || (w && forSale(w) ? 'purchase' : w ? 'question' : 'commission'), thumb: w ? `<span class="rank-thumb">${ArtImage(w)}</span>` : '' }));
}

function renderInbox(root) {
  if (!COMMUNITY || !me) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'mail', title: COMMUNITY ? 'Sign in to see your inbox' : 'Inquiries run with accounts', action: COMMUNITY ? PremiumButton('Sign in', { act: 'sign-in' }) : '' })}</div>`; return; }
  if (radar.list == null) loadInbox();
  root.innerHTML = inboxPage(radar.list, { tab: radar.tab, thumb: (id) => (world.artworkById[id] ? ArtImage(world.artworkById[id]) : ''), title: (id) => world.artworkById[id]?.title || 'A work' });
}

const threads = new Map();
function renderInquiry(root) {
  const id = route().param;
  if (!COMMUNITY || !me) { renderInbox(root); return; }
  const entry = threads.get(id);
  if (cloud && (!entry || (!entry.loading && Date.now() - entry.at > 10_000))) {
    threads.set(id, { loading: true, data: entry?.data });
    Promise.all([cloud.inquiryThread(id), cloud.inquiryOffer ? cloud.inquiryOffer(id).catch(() => null) : null])
      .then(([data, offer]) => { if (data && offer) data.offer = offer; threads.set(id, { data, at: Date.now() }); if (data) cloud.markInquiryRead(id).then(loadInbox).catch(() => {}); })
      .catch(() => threads.set(id, { data: entry?.data || null, at: Date.now() }))
      .finally(() => { if (route().name === 'inquiry' && route().param === id && !sheetRenderer && !document.activeElement?.matches('textarea')) renderView(); });
  }
  const d = threads.get(id)?.data;
  if (d === undefined) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`; return; }
  if (!d) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'mail', title: 'Conversation not found', action: '<a class="btn btn-secondary" href="#inbox"><span>Inbox</span></a>' })}</div>`; return; }
  root.innerHTML = threadPage(d, { thumb: (aid) => (world.artworkById[aid] ? ArtImage(world.artworkById[aid]) : ''), title: (aid) => world.artworkById[aid]?.title || 'A work',
    extra: featureOn('purchase_interest') && d.kind === 'purchase' && d.status === 'open' ? nextStepHTML(d.side) : '' });
}

const dropDetails = new Map();
function renderDrop(root) {
  const id = route().param;
  if (!COMMUNITY) { root.innerHTML = `<div class="shell">${EmptyState({ title: 'Drops run with accounts' })}</div>`; return; }
  const entry = dropDetails.get(id);
  if (cloud && (!entry || (!entry.loading && Date.now() - entry.at > 15_000))) {
    dropDetails.set(id, { loading: true, data: entry?.data });
    Promise.all([cloud.drop(id), me && cloud.scheduledWorks ? cloud.scheduledWorks() : radar.scheduled])
      .then(([data, scheduled]) => { radar.scheduled = scheduled || []; dropDetails.set(id, { data, at: Date.now() }); })
      .catch(() => dropDetails.set(id, { data: entry?.data || null, at: Date.now() }))
      .finally(() => { if (route().name === 'drop' && route().param === id && !sheetRenderer) renderView(); });
  }
  const d = dropDetails.get(id)?.data;
  if (d === undefined) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3 })}</div>`; return; }
  if (!d) { root.innerHTML = `<div class="shell">${EmptyState({ title: 'Drop not found', action: '<a class="btn btn-secondary" href="#home"><span>Home</span></a>' })}</div>`; return; }
  root.innerHTML = dropPage(d, { image: storageImage, card: dropWorkCard, signedIn: Boolean(me), early: featureOn('paid_tiers') });
}

// ——— Career Coach, Artist Passport and Opportunities (community mode) ———
const careers = { coach: { tool: 'bio', artworkId: null, opportunityId: null, busy: false, result: null, error: '' }, usage: null,
  opps: null, oppsAt: 0, oppKind: '', passports: new Map(), exhibitions: null };
async function loadOpportunities(force = false) {
  if (!cloud?.opportunities || (!force && careers.opps && Date.now() - careers.oppsAt < 60_000)) return;
  careers.oppsAt = Date.now();
  try { careers.opps = await cloud.opportunities(); } catch { careers.opps ||= []; }
  if (['opportunities', 'coach'].includes(currentView()) && !sheetRenderer) renderView();
}
const myMemberWorks = () => (world.worksByArtist[myArtistId()] || []).filter((w) => w.member);

function renderCoach(root) {
  if (!COMMUNITY || !me) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'pen', title: COMMUNITY ? 'Sign in to use the Coach' : 'The Coach runs with accounts', action: COMMUNITY ? PremiumButton('Sign in', { act: 'sign-in' }) : '' })}</div>`; return; }
  if (!world.artistById[myArtistId()]) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'pen', title: 'The Coach is for artists', body: 'Publish a work from Profile → Studio first.', action: '<a class="btn btn-secondary" href="#profile"><span>Studio</span></a>' })}</div>`; return; }
  if (!careers.usage && cloud?.coachUsage) cloud.coachUsage().then((u) => { careers.usage = u; if (currentView() === 'coach') renderView(); }).catch(() => {});
  if (!careers.opps) loadOpportunities();
  const works = myMemberWorks().map((w) => ({ id: w.id, title: w.title }));
  const c = careers.coach;
  c.artworkId ||= works[0]?.id || null;
  c.opportunityId ||= careers.opps?.[0]?.id || null;
  const v = lazyPage(root, 'careers');
  if (!v) return;
  root.innerHTML = v.coachPage({ state: c, usage: careers.usage, works, opportunities: (careers.opps || []).map((o) => ({ id: o.id, title: o.title })) });
}

function renderOpportunities(root) {
  if (!COMMUNITY) { root.innerHTML = `<div class="shell">${EmptyState({ title: 'Opportunities run with accounts' })}</div>`; return; }
  loadOpportunities();
  const v = lazyPage(root, 'careers');
  if (!v) return;
  root.innerHTML = v.opportunitiesPage(careers.opps, { kind: careers.oppKind, signedIn: Boolean(me), artist: Boolean(me && world.artistById[myArtistId()]) });
}

/** The Passport tab on a member artist's page (fetched when opened). */
function passportTabHTML(id) {
  const entry = careers.passports.get(id);
  if (cloud?.passport && (!entry || (!entry.loading && Date.now() - entry.at > 60_000))) {
    careers.passports.set(id, { loading: true, data: entry?.data });
    cloud.passport(id).then((data) => careers.passports.set(id, { data, at: Date.now() }))
      .catch(() => careers.passports.set(id, { data: entry?.data ?? null, at: Date.now() }))
      .finally(() => { if (route().name === 'artist' && route().param === id && artistTab === 'passport' && !sheetRenderer) renderView(); });
  }
  const data = careers.passports.get(id)?.data;
  const v = lazyView('careers');
  return data === undefined || !v ? LoadingSkeleton({ cards: 3, variant: 'list' }) : v.passportHTML(data, { artworkTitle: (aid) => world.artworkById[aid]?.title || 'A work' });
}

/**
 * Nine colours sampled from a drop's teaser image (a 3×3 grid). Until release, the drop page paints a
 * soft veil from these instead of the image, so the work itself can't be seen early.
 */
async function teaserPalette(src) {
  if (!src) return null;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
  const c = document.createElement('canvas');
  c.width = 3; c.height = 3;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, 3, 3);
  const d = g.getImageData(0, 0, 3, 3).data;
  return Array.from({ length: 9 }, (_, i) => `#${[d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map((x) => x.toString(16).padStart(2, '0')).join('')}`).join(',');
}

// ——— Phase 6: plans, gallery accounts, beta tools ———
// What a member's plan includes is decided by the database; this only shows it.
const member = { flags: null, features: {}, mine: undefined, gallery: undefined, badges: {}, busy: '', tier: null, rates: null, planSearch: { query: '', results: null }, feedbackKind: 'bug', galleries: new Map() };
async function loadMembership() {
  if (!cloud?.appFlags) return;
  const [flags, mine, gallery, badges, features] = await Promise.all([
    cloud.appFlags().catch(() => member.flags),
    me ? cloud.myPlan().catch(() => member.mine ?? null) : null,
    me ? cloud.myGallery().catch(() => member.gallery ?? null) : null,
    cloud.planBadges().catch(() => member.badges),
    cloud.featureFlags ? cloud.featureFlags().catch(() => member.features) : {},
  ]);
  Object.assign(member, { flags, mine, gallery, badges: badges || {}, features: features || {} });
  featuresKnown = true;
  try { localStorage.setItem(FEATURES_KEY, JSON.stringify({ studio_originals: !!member.features.studio_originals })); } catch { /* private mode */ }
  if (member.features.paid_tiers && cloud.myTier) {
    const [tier, rates] = await Promise.all([me ? cloud.myTier().catch(() => member.tier) : null, cloud.commissionRates().catch(() => member.rates)]);
    Object.assign(member, { tier, rates });
  }
  syncCatalog();
  maybeRankNews();
  claimFriendLink();
  if (currentView() === 'invite') renderView();
}

// ——— Invite friends (0052; switch invite_friends) ———
// Opening #invite/<code> keeps the code for 30 days; once the newcomer signs in it is counted once
// for the friend who shared it (the server checks it's a new account and not a blocked pair).
const INVITE_KEY = 'abremi:invite';
const friendLink = { code: '', joined: 0, error: '', loading: false };
function keepInvite(code) {
  if (!INVITE_CODE_RE.test(code)) return;
  try { localStorage.setItem(INVITE_KEY, JSON.stringify({ code, at: Date.now() })); } catch { /* private mode */ }
}
async function claimFriendLink() {
  if (!me || !featureOn('invite_friends') || !cloud?.claimFriendLink) return;
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(INVITE_KEY) || 'null'); } catch { /* private mode */ }
  if (!kept?.code) return;
  try { localStorage.removeItem(INVITE_KEY); } catch { /* private mode */ }
  if (Date.now() - kept.at > 30 * 864e5) return;
  try { await cloud.claimFriendLink(kept.code); } catch { /* not counted: nothing to tell the newcomer */ }
}
async function loadInvite() {
  if (!me || !featureOn('invite_friends') || !cloud?.myFriendLink || friendLink.loading) return;
  friendLink.loading = true;
  try { Object.assign(friendLink, await cloud.myFriendLink(), { error: '' }); }
  catch (e) { friendLink.error = e?.message || t('That didn’t work. Try again.'); }
  friendLink.loading = false;
  if (currentView() === 'profile') renderView();
}
function inviteCard() {
  if (!me || !featureOn('invite_friends')) return '';
  if (!friendLink.code && !friendLink.error) loadInvite();
  return inviteCardHTML({ link: friendLink.code ? inviteLink(friendLink.code, location.origin) : '', joined: friendLink.joined, error: friendLink.error, canShare: Boolean(navigator.share) });
}
function renderInvite(root) {
  keepInvite(route().param.toLowerCase());
  if (!featuresKnown) { root.innerHTML = '<div class="shell"></div>'; return; }
  if (!featureOn('invite_friends')) return renderHome(root);
  root.innerHTML = inviteLandingHTML({ signedIn: Boolean(me) });
}

// ——— Paid tiers (0036): when the database refuses a paid feature, show what it is and which tier unlocks it ———
let lastActAt = 0; // walls open as sheets only right after the member pressed something, never on a page load
const INLINE_WALLS = new Set(['studio']); // pages that show their wall in place
function showPlanWall({ tier = 'pro', feature }) {
  setTimeout(() => openSheet(() => planWallHTML({ tier, feature })), 0); // after the action's own error handling
}
/** Wraps the backend so any paid-tier refusal (e.planRequired) right after a press opens the wall. */
function withPlanWalls(c) {
  return new Proxy(c, {
    get(target, prop) {
      const v = target[prop];
      if (typeof v !== 'function' || INLINE_WALLS.has(String(prop))) return v;
      return (...args) => {
        const r = v.apply(target, args);
        return r && typeof r.then === 'function'
          ? r.catch((e) => { if (e?.planRequired && Date.now() - lastActAt < 5000) showPlanWall(e.planRequired); throw e; })
          : r;
      };
    },
  });
}

function renderPlans(root) {
  if (COMMUNITY && member.mine === undefined && cloud) {
    member.mine = null;
    loadMembership().finally(() => { if (currentView() === 'plans' && !sheetRenderer) renderView(); });
  }
  const o = { community: COMMUNITY, signedIn: Boolean(me), mine: member.mine, payments: Boolean(member.flags?.payments_enabled), gallery: member.gallery, busy: member.busy };
  root.innerHTML = featureOn('paid_tiers') ? tiersPage({ ...o, tier: member.tier, rates: member.rates, native: isNativeApp() }) : plansPage({ ...o, native: isNativeApp() });
}

function renderGallery(root) {
  const id = route().param;
  const entry = member.galleries.get(id);
  if (!COMMUNITY) { root.innerHTML = `<div class="shell">${EmptyState({ title: 'Galleries run with accounts' })}</div>`; return; }
  if (cloud && (!entry || (!entry.loading && Date.now() - entry.at > 60_000))) {
    member.galleries.set(id, { loading: true, data: entry?.data });
    cloud.galleryPage(id).then((data) => member.galleries.set(id, { data, at: Date.now() }))
      .catch(() => member.galleries.set(id, { data: entry?.data ?? null, at: Date.now() }))
      .finally(() => { if (route().name === 'gallery' && route().param === id && !sheetRenderer) renderView(); });
  }
  const data = member.galleries.get(id)?.data;
  root.innerHTML = data === undefined ? `<div class="shell">${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`
    : galleryPageHTML(data, { signedIn: Boolean(me), artist: Boolean(me && world.artistById[myArtistId()]) });
}

/** App errors go to the moderators' error log (no account or personal data), at most 5 per visit. */
let errorsSent = 0;
const errorsSeen = new Set();
function reportError(message, source) {
  if (!cloud?.logError || errorsSent >= 5) return;
  const key = `${message}|${source}`;
  if (!message || errorsSeen.has(key)) return;
  errorsSeen.add(key);
  errorsSent++;
  cloud.logError({ message: String(message).slice(0, 500), source: source ? String(source).replace(location.origin, '').slice(0, 300) : null, page: `#${location.hash.slice(1).split('?')[0]}`, release: pageBuild() || null }).catch(() => {});
}
/**
 * Errors that mean this page is running files from two versions of Abremi (an old copy of one file
 * next to newer ones): a function a newer file expects is missing, or a module failed to load.
 */
const STALE_CODE = /is not a function|does not provide an export|Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module/i;
const isStaleCode = (e) => STALE_CODE.test(String(e?.message || e || ''));
/** Reloads from the network when the app's files don't match. Returns true when a reload is on its way. */
async function repairIfStale(e) {
  if (!isStaleCode(e) || !pwa?.repair) return false;
  reportError(`Mismatched app files: ${e?.message || e}`, e?.stack?.split('\n')[1]?.trim());
  toast('Updating Abremi…', { force: true });
  return pwa.repair(String(e?.message || e)).catch(() => false);
}
window.addEventListener('error', (e) => { reportError(e.message, e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : null); repairIfStale(e.error || e.message); });
window.addEventListener('unhandledrejection', (e) => { reportError(e.reason?.message || String(e.reason), e.reason?.stack?.split('\n')[1]?.trim()); repairIfStale(e.reason); });

// ——— Beta launch kit: welcome, tour, #join, share cards ———
const welcomed = () => { try { return Boolean(localStorage.getItem(WELCOME_KEY)); } catch { return true; } };
const markWelcomed = () => { try { localStorage.setItem(WELCOME_KEY, '1'); } catch { /* private mode */ } };
let tourStep = 0;

/** A link to an artwork or artist that previews well (picture and title) when shared: the server
 * share page (/art/ID, /artist/ID, see api/share.js) in community mode, which then opens the app. */
function shareURL(kind, id) {
  return COMMUNITY ? `${location.origin}/${kind}/${encodeURIComponent(id)}` : `${location.origin}${location.pathname}#${kind}/${encodeURIComponent(id)}`;
}

function renderJoin(root) {
  const invite = inviteFromLink(route().param);
  if (invite && !me) auth.invite = invite; // filled in on the sign-in form; the database still checks it
  root.innerHTML = joinPage({ community: COMMUNITY, signedIn: Boolean(me), isArtist: state.user.role === 'artist' || Boolean(world.artistById[myArtistId()]),
    salesOn: Boolean(member.flags?.sales_enabled), invite });
}

// ——— New-artist setup ———
// Someone who starts from "Join as an artist" is set up as an artist once they've signed in, then
// shown the checklist. The intent is a per-device convenience; the role itself is saved on the account.
const JOIN_INTENT_KEY = 'abremi:join-artist';
const POST_INTENT_KEY = 'abremi:post-art';
const joinIntent = {
  set() { try { localStorage.setItem(JOIN_INTENT_KEY, String(Date.now())); } catch { /* private mode */ } },
  take() {
    try {
      const at = Number(localStorage.getItem(JOIN_INTENT_KEY));
      localStorage.removeItem(JOIN_INTENT_KEY);
      return at > Date.now() - 864e5; // only for a sign-in started in the last day
    } catch { return false; }
  },
};
const CHECKLIST_HIDDEN_KEY = 'abremi:checklist-hidden';

function myChecklist() {
  const works = world.artworks.filter(isMine).length;
  const follows = Object.keys(state.follows).filter((id) => world.artistById[id] && id !== myArtistId()).length;
  return artistChecklist({ role: state.user.role, artist: world.artistById[myArtistId()] || null, works, follows });
}

function checklistCardHTML() {
  if (!COMMUNITY || !me || state.user.role !== 'artist') return '';
  const c = myChecklist();
  if (c.complete) return '';
  try { if (localStorage.getItem(CHECKLIST_HIDDEN_KEY)) return ''; } catch { /* show it */ }
  return checklistHTML(c, { compact: true });
}

function renderWelcome(root) {
  if (!COMMUNITY) { location.replace('#join'); return; }
  if (!me) {
    root.innerHTML = `<div class="shell">${EmptyState({ icon: 'lock', title: 'Sign in to set up your artist page', action: PremiumButton('Sign in', { act: 'join-artist' }) })}</div>`;
    return;
  }
  root.innerHTML = checklistHTML(myChecklist());
}

// ——— Profile at sign-up (feature switch signup_profile, 0029) ———
const SETUP_SKIP_KEY = (id) => `abremi:profile-setup-skipped:${id}`;
const setup = { name: '', country: 'US', role: 'fan', error: '', busy: false };
function setupSkipped() { try { return Boolean(me && localStorage.getItem(SETUP_SKIP_KEY(me.id))); } catch { return false; } }
/** Asks a brand-new member to make their profile, once, if the switch is on. */
function maybeProfileSetup() {
  if (!COMMUNITY || sheetRenderer) return;
  if (!needsProfileSetup({ enabled: member.features?.signup_profile, signedIn: Boolean(me), name: state.user.name, skipped: setupSkipped() })) return;
  Object.assign(setup, { name: '', country: suggestedCountry(state.user.country, navigator.languages || [navigator.language], ALL_COUNTRY_CODES),
    role: state.user.role === 'artist' ? 'artist' : 'fan', error: '', busy: false });
  openSheet(() => profileSetupSheet(setup));
}

// ——— Welcome screen (switch welcome_screen, 0057): once, after a new member's first sign-in ———
function welcomeSheet() {
  const liked = Object.values(state.interactions).some((k) => k === 'like' || k === 'super');
  const name = state.user.name && !/^(Member|Collector)\b/.test(state.user.name) ? state.user.name : '';
  return welcomeScreenHTML({ name, done: { admire: liked, vote: state.battles.voted > 0, follow: Object.values(state.follows).some(Boolean) } });
}
/** Shows the welcome screen if the server says it's due (asked once per sign-in). Waits for any open panel to close. */
async function maybeWelcome() {
  if (!COMMUNITY || !me || !featureOn('welcome_screen') || !cloud?.welcomeDue || welcome.checking) return;
  if (sheetRenderer) { welcome.pending = true; return; }
  welcome.checking = true;
  welcome.pending = false;
  const due = await cloud.welcomeDue().catch(() => false);
  welcome.checking = false;
  if (!due || !me || sheetRenderer) return;
  openSheet(welcomeSheet);
  cloud.markWelcomeSeen().catch(() => {}); // seen once it's on screen, however it's closed
}

/** Makes the signed-in member an artist (saved on the account), then opens the checklist, or with
 * { upload: true } ("Post your art") the upload form. Returns false if the role couldn't change. */
async function becomeArtist({ upload = false } = {}) {
  if (state.user.role !== 'artist') {
    const before = state.user.role;
    state.user.role = 'artist';
    commit();
    try { await cloud.updateProfile({ role: 'artist' }); }
    catch (e) { state.user.role = before; commit(); toast(e?.message || 'Could not change your role.'); renderView(); return false; }
    toast(upload ? t('You’re an artist now. Add your first work.') : 'Welcome, artist. Here’s how to set up your page.', { force: true });
  }
  const to = upload ? 'profile/upload' : 'welcome';
  if (location.hash === `#${to}`) { renderView(); return true; }
  const shown = new Promise((done) => window.addEventListener('hashchange', () => setTimeout(done, 0), { once: true }));
  location.hash = to;
  await shown;
  return true;
}

// ——— Post your art (switch post_your_art, 0049) ———
// A button for every member. Posting uses the Artist role, so a Fan is asked once and a Collector or
// Critic is first told what switching changes (see src/ui/views/post-art.js). Guests sign in first;
// the question is then asked again with their real role.
const postArtOn = () => featureOn('post_your_art');
const postIntent = {
  set() { try { localStorage.setItem(POST_INTENT_KEY, String(Date.now())); } catch { /* private mode */ } },
  take() {
    try {
      const at = Number(localStorage.getItem(POST_INTENT_KEY));
      localStorage.removeItem(POST_INTENT_KEY);
      return at > Date.now() - 864e5;
    } catch { return false; }
  },
};
const postArt = { busy: false };
function openPostArt() {
  if (me && state.user.role === 'artist') { location.hash = 'profile/upload'; return; }
  postArt.busy = false;
  openSheet(() => postArtSheetHTML({ role: me ? state.user.role : 'fan', signedIn: Boolean(me), busy: postArt.busy }));
}
async function confirmPostArt() {
  if (postArt.busy) return;
  if (!me) { postIntent.set(); closeSheet(); openSignIn(); return; }
  postArt.busy = true;
  closeSheet();
  await becomeArtist({ upload: true });
  postArt.busy = false;
}

/** Finishes "Join as an artist" after sign-in; resolves once the welcome page is showing, so the
 * profile step that may follow isn't closed by the page change. */
async function afterSignInIntent() {
  if (me && joinIntent.take()) await becomeArtist();
  else if (me && postIntent.take() && postArtOn()) {
    // A fan already said yes before signing in; anyone else sees the question with their real role.
    if (state.user.role === 'fan') await becomeArtist({ upload: true }); else openPostArt();
  }
}

/** A 1080×1350 card (Instagram portrait) of a member's work with its title, artist and the Abremi mark. */
async function shareCard(w) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = w.image; });
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, c.width, c.height);
  const box = { x: 90, y: 90, w: 900, h: 930 };
  const scale = Math.min(box.w / img.naturalWidth, box.h / img.naturalHeight);
  const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
  g.drawImage(img, box.x + (box.w - iw) / 2, box.y + (box.h - ih) / 2, iw, ih);
  g.strokeStyle = 'rgba(214,173,104,.55)'; g.lineWidth = 2; g.strokeRect(60, 60, 960, 1230);
  g.fillStyle = '#f3efe7'; g.font = '400 54px Fraunces, Georgia, serif';
  g.fillText(w.title.length > 30 ? `${w.title.slice(0, 29)}…` : w.title, 90, 1110, 900);
  g.fillStyle = '#b9b3a8'; g.font = '400 32px Inter, Helvetica, Arial, sans-serif';
  g.fillText(artistOf(w)?.name || '', 90, 1162, 900);
  g.fillStyle = '#c6a15b'; g.font = '500 24px Inter, Helvetica, Arial, sans-serif';
  g.fillText(`ON ABREMI  ·  ${location.host}`.toUpperCase(), 90, 1236, 900);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

// ——— Checkout and orders (#orders) ———
// Buying is shown only when sales are switched on and the artist can be paid (both checked again
// by the database). Payment happens on Stripe; Abremi never holds artists' money.
const sales = { accepting: new Set(), editions: new Map(), payout: null, orders: null, busy: '' };
async function loadSales() {
  if (!cloud?.salesCatalog || !member.flags?.sales_enabled) return;
  const c = await cloud.salesCatalog().catch(() => null);
  if (!c) return;
  sales.accepting = new Set(c.accepting);
  sales.editions = new Map(c.editions.map((e) => [e.id, e]));
  for (const [id, e] of sales.editions) if (world.artworkById[id]) Object.assign(world.artworkById[id], { editionSize: e.edition_size, editionsSold: e.editions_sold });
}
function canBuy(w) {
  return COMMUNITY && Boolean(member.flags?.sales_enabled) && w.member && !isMine(w) && sales.accepting.has(w.artistId)
    && (w.availability || 'available') === 'available' && w.price > 0;
}
// ——— "Contains nudity" (switch nudity_filter, migration 0044) ———
// Artists mark fine-art nudity on their works. Marked works are blurred until a signed-in member taps
// Show (their own works never are), and are left out of the places Abremi picks for you: the Home
// picture and feed, Art of the Day, Art Battles, Swipe and Find your taste. Rankings are unchanged.
// The marked ids are kept on this device too: the first page is drawn from the saved catalog,
// before the server answers, and must already blur them.
const NUDITY_KEY = 'abremi:nudity';
const nudity = { ids: (() => { try { return new Set(JSON.parse(localStorage.getItem(NUDITY_KEY) || '[]')); } catch { return new Set(); } })(), shown: new Set() };
function setNudityIds(ids) {
  nudity.ids = new Set(ids);
  try { localStorage.setItem(NUDITY_KEY, JSON.stringify([...nudity.ids])); } catch { /* private mode */ }
}
const nudityOn = () => featureOn('nudity_filter');
// Until the server says whether the switch is on, marked works are treated as marked (they can only
// have been marked while it was on), so nothing flashes unblurred on the first page.
const nudityActive = () => (featuresKnown ? nudityOn() : nudity.ids.size > 0);
const hasNudity = (w) => Boolean(w) && nudityActive() && nudity.ids.has(w.id);
/** The works Abremi may pick for you: everything except works marked as containing nudity. */
const curated = (list) => (nudityActive() && nudity.ids.size ? list.filter((w) => !nudity.ids.has(w.id)) : list);
async function loadNudity() {
  if (!cloud?.nudityIds) return;
  if (!nudityOn()) { setNudityIds([]); return; }
  const ids = await cloud.nudityIds().catch(() => null);
  if (ids) setNudityIds(ids);
}
setArtVeil((w) => (hasNudity(w) && !isMine(w) && !(me && nudity.shown.has(w.id)) ? t('Contains nudity') : ''));
function nudityNoteHTML(w) {
  if (!hasNudity(w)) return '';
  if (isMine(w)) return `<p class="veil-note">${Icon('eye-off', { size: 14 })} ${t('You marked this work as containing nudity. It is blurred for others until they tap Show artwork.')}</p>`;
  if (!me) return `<p class="veil-note">${Icon('eye-off', { size: 14 })} ${t('The artist marked this work as containing nudity. Sign in to see it.')} ${PremiumButton('Sign in', { act: 'sign-in', variant: 'secondary', size: 'sm' })}</p>`;
  if (nudity.shown.has(w.id)) return '';
  return `<p class="veil-note">${Icon('eye-off', { size: 14 })} ${t('The artist marked this work as containing nudity.')} ${PremiumButton(t('Show artwork'), { act: 'nudity-show', variant: 'secondary', size: 'sm', attrs: `data-id="${esc(w.id)}"` })}</p>`;
}
function renderOrders(root) {
  if (!COMMUNITY || !me) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'lock', title: 'Sign in to see your orders', action: COMMUNITY ? PremiumButton('Sign in', { act: 'sign-in' }) : '' })}</div>`; return; }
  if (/paid=1/.test(location.hash) && !sales.thanked) { sales.thanked = true; toast('Payment received. The artist will ship your work and add tracking here.', { force: true, duration: 5000 }); }
  if (sales.orders === null && cloud?.myOrders) {
    sales.orders = undefined;
    Promise.all([cloud.myOrders(), cloud.myPayoutStatus().catch(() => null)])
      .then(([orders, payout]) => Object.assign(sales, { orders, payout }))
      .catch(() => Object.assign(sales, { orders: { sales: [], purchases: [] } }))
      .finally(() => { if (currentView() === 'orders' && !sheetRenderer) renderView(); });
  }
  if (!sales.orders) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`; return; }
  const v = lazyPage(root, 'orders');
  if (!v) return;
  // Background refreshes redraw this page: keep what the artist was typing (carrier, tracking).
  const typed = [...root.querySelectorAll('.orders-page input[id]')].filter((i) => i.value).map((i) => [i.id, i.value]);
  root.innerHTML = v.ordersPage(sales.orders, { payout: sales.payout, isArtist: Boolean(world.artistById[myArtistId()]), salesOn: Boolean(member.flags?.sales_enabled), busy: sales.busy, country: sales.payoutCountry || state.user.country || 'US' });
  for (const [id, value] of typed) { const el = root.querySelector(`#${CSS.escape(id)}`); if (el && !el.value) el.value = value; }
}

// ——— The Abremi Index (#index) ———
const idx = { week: null, chart: 'overall', cache: new Map(), badge: undefined };
function renderIndex(root) {
  if (!COMMUNITY) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'chart', title: 'The Abremi Index runs with accounts', body: 'It charts real members’ appreciation, week by week.' })}</div>`; return; }
  const key = `${idx.week || 'latest'}|${idx.chart}`;
  const entry = idx.cache.get(key);
  if (cloud?.indexWeek && (!entry || (!entry.loading && Date.now() - entry.at > 300_000))) {
    idx.cache.set(key, { loading: true, data: entry?.data });
    cloud.indexWeek(idx.week, idx.chart).then((data) => idx.cache.set(key, { data, at: Date.now() }))
      .catch(() => idx.cache.set(key, { data: entry?.data ?? null, at: Date.now() }))
      .finally(() => { if (currentView() === 'index' && !sheetRenderer) renderView(); });
  }
  const d = idx.cache.get(key)?.data;
  if (d === undefined) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 6, variant: 'list' })}</div>`; return; }
  const v = lazyPage(root, 'index');
  if (!v) return;
  root.innerHTML = v.indexPage(d, { originals: originalsOn(), thumb: (id) => (world.artworkById[id] ? ArtImage(world.artworkById[id]) : '') });
  $('#index-week', root)?.addEventListener('change', (e) => { idx.week = e.target.value; renderView(); });
  $('#index-chart', root)?.addEventListener('change', (e) => { idx.chart = e.target.value; renderView(); });
}

// ——— Phase 8: the discovery-to-ownership loop ———
const loop = { watches: new Set(), interests: null, swipes: 0, loaded: false, buying: new Set() };
const INTEREST_PROMPT_KEY = 'abremi:interests-prompted';

async function loadLoop() {
  if (!cloud?.myWatches || !me) return;
  const [watches, mine] = await Promise.all([cloud.myWatches().catch(() => []), cloud.myInterests().catch(() => null)]);
  Object.assign(loop, { watches: new Set(watches || []), interests: mine?.interests || {}, loaded: true });
  if (cloud.myInterest) loop.buying = new Set(await cloud.myInterest().catch(() => [])); // 0033; empty until the migration runs
}

/** A price you can act on: in community mode, only members' works that are available (sample prices aren't real). */
function listedPrice(w) {
  if (!COMMUNITY) return w.price;
  return w.member && w.price > 0 && (!w.availability || w.availability === 'available') ? w.price : null;
}

/** After a few admirations in Discover, offer (once) to tailor Discover. Optional, and easy to skip. */
function maybeAskInterests() {
  if (!COMMUNITY || !me || !loop.loaded || sheetRenderer || ++loop.swipes < 5) return;
  const i = loop.interests || {};
  if ((i.mediums || []).length || (i.regions || []).length || i.price_max) return;
  try { if (localStorage.getItem(INTEREST_PROMPT_KEY)) return; localStorage.setItem(INTEREST_PROMPT_KEY, '1'); } catch { return; }
  openSheet(interestsSheet);
}

function interestsSheet() {
  const i = loop.interests || {};
  const mediums = new Set(i.mediums || []);
  const regions = new Set(i.regions || []);
  const counts = {};
  for (const w of catalog()) { const c = artistOf(w)?.country; if (c) counts[c] = (counts[c] || 0) + 1; }
  const topRegions = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([c]) => c);
  if (state.user.country && !topRegions.includes(state.user.country)) topRegions.unshift(state.user.country);
  const chip = (act, v, label, on) => `<button type="button" class="chip${on ? ' is-on' : ''}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<form class="sheet-form" id="interests-form">
    <p class="eyebrow">Your taste</p><h2 class="display-md" id="modal-title">What would you like to see more of?</h2>
    <p class="muted">Optional. It shapes your own Discover and the Guide’s suggestions, never the rankings, and you can change it any time from Profile.</p>
    <h3 class="sub-head">Mediums</h3>
    <div class="chip-row chip-row-wrap">${Object.entries(DISCOVER_LABELS).map(([k, v]) => chip('interest-toggle', k, v, mediums.has(k))).join('')}</div>
    <h3 class="sub-head">Where artists are from</h3>
    <div class="chip-row chip-row-wrap">${topRegions.map((c) => chip('interest-toggle', c, `${flag(c)} ${countryName(c) || c}`, regions.has(c))).join('')}</div>
    <label class="field"><span>Price limit for works for sale</span><select id="interest-price">
      ${[['', 'Any price'], ['250', 'Up to $250'], ['500', 'Up to $500'], ['1000', 'Up to $1,000'], ['2500', 'Up to $2,500'], ['5000', 'Up to $5,000'], ['10000', 'Up to $10,000']]
        .map(([v, l]) => `<option value="${v}"${String(i.price_max || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="detail-actions">${PremiumButton('Save', { act: 'interests-save' })}${PremiumButton('Not now', { act: 'close-sheet', variant: 'ghost' })}</div>
  </form>`;
}

/** New on Abremi: artists who joined in the last 60 days, one recent work each, in a fair daily rotation. */
function emergingHTML() {
  if (!COMMUNITY) return '';
  const cutoff = Date.now() - 60 * 864e5;
  const day = dayKey();
  const picks = world.artists.filter((a) => a.member && a.joinedAt > cutoff && !a.isMe)
    .map((a) => ({ a, w: curated(catalog()).filter((x) => x.artistId === a.id).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0))[0] }))
    .filter((x) => x.w)
    .sort((x, y) => hashString(`${day}:${x.a.id}`) - hashString(`${day}:${y.a.id}`))
    .slice(0, 8);
  if (!picks.length) return '';
  return `<section class="section" id="emerging">
    ${SectionHeader({ eyebrow: 'New on Abremi', title: 'Emerging artists' })}
    <p class="muted emerging-note">${t('Artists who joined in the last 60 days, one work each, in a fair daily rotation, not ordered by popularity.')}</p>
    ${ArtworkGrid(picks.map(({ w }) => card(w)))}
  </section>`;
}

// ——— Phase 7: the Abremi Guide ———
// One assistant, three modes. Conversations live only in this tab's memory (never saved); the
// server decides what the Guide may see and counts only that a request happened.
let sheetArtworkId = null;
const guide = {
  open: false, mode: 'visitor', view: 'chat', threads: { visitor: [], artist: [], collector: [] },
  busy: false, error: null, input: '', usage: null, prefs: null, prefsBusy: false, pendingAdd: null, loaded: false,
};

/** What the member is looking at, for the Guide (the server looks up the details itself). */
function guidePage() {
  if (sheetArtworkId) return { type: 'artwork', id: sheetArtworkId };
  const r = route();
  if (r.name === 'art' && r.param) return { type: 'artwork', id: r.param };
  if (r.name === 'artist' && r.param) return { type: 'artist', id: r.param };
  if (r.name === 'collection' && r.param) return { type: 'collection', id: r.param };
  if (r.name === 'competition' && r.param) return { type: 'competition', id: r.param };
  if (r.name === 'charts') return { type: 'ranking', id: charts.tab || 'artworks' };
  if (r.name === 'battle' && battlePair) return { type: 'battle', id: battlePair.map((w) => w.id).join(',') };
  return null;
}

function guideEvent(kind, target) {
  if (cloud?.guideEvent && me) cloud.guideEvent(kind, target).catch(() => {});
}

function guideRef(ref, reason) {
  const why = reason ? `<p class="guide-why">${esc(reason)}</p>` : '';
  if (ref.type === 'artwork') {
    const w = world.artworkById[ref.id];
    if (!w) return '';
    const a = artistOf(w);
    return `<article class="guide-card" data-guide-ref="artwork" data-id="${esc(w.id)}">
      <button class="guide-card-art" data-act="artwork" data-id="${esc(w.id)}" aria-label="View ${esc(w.title)}">${ArtImage(w)}</button>
      <div class="guide-card-body"><b>${esc(w.title)}</b><small>${esc(a?.name || '')}${w.style ? ` · ${esc(w.style)}` : ''}</small>${why}
        <div class="guide-card-actions"><button class="link" data-act="artwork" data-id="${esc(w.id)}">${esc(GUIDE_COPY.view)}</button>
        ${me ? `<button class="link" data-act="add-to-collection" data-id="${esc(w.id)}">${esc(GUIDE_COPY.save)}</button>` : ''}</div></div></article>`;
  }
  if (ref.type === 'artist') {
    const a = world.artistById[ref.id];
    if (!a) return '';
    const following = Boolean(state.follows[a.id]);
    return `<article class="guide-card" data-guide-ref="artist" data-id="${esc(a.id)}">
      <button class="guide-card-avatar" data-act="artist" data-id="${esc(a.id)}" aria-label="Open ${esc(a.name)}">${Avatar(a, 'md')}</button>
      <div class="guide-card-body"><b>${esc(a.name)}</b><small>${esc(countryName(a.country))}${a.original ? ` · ${esc(t('Abremi’s own studio'))}` : a.sample ? ' · sample artist' : ''}</small>${why}
        <div class="guide-card-actions"><button class="link" data-act="artist" data-id="${esc(a.id)}">${esc(GUIDE_COPY.view)}</button>
        ${a.isMe ? '' : `<button class="link" data-act="follow" data-id="${esc(a.id)}" aria-pressed="${following}">${esc(following ? GUIDE_COPY.following : GUIDE_COPY.follow)}</button>`}</div></div></article>`;
  }
  return `<div class="guide-search-row"><button class="chip" data-act="guide-search" data-v="${esc(ref.id)}">${Icon('search', { size: 14 })} ${esc(ref.id)}</button>${reason ? `<small>${esc(reason)}</small>` : ''}</div>`;
}

function guideInlineRef(ref) {
  if (ref.type === 'artwork' && world.artworkById[ref.id]) return `<button class="link" data-act="artwork" data-id="${esc(ref.id)}">${esc(world.artworkById[ref.id].title)}</button>`;
  if (ref.type === 'artist' && world.artistById[ref.id]) return `<button class="link" data-act="artist" data-id="${esc(ref.id)}">${esc(world.artistById[ref.id].name)}</button>`;
  if (ref.type === 'search') return `<button class="link" data-act="guide-search" data-v="${esc(ref.id)}">${esc(ref.id)}</button>`;
  return '';
}

// Phones: the Ask Abremi button steps aside while a text box is in use, so it never covers what
// you're typing or the Send button. See .guide-launcher.
const TYPING_FIELDS = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]), textarea, select, [contenteditable="true"]';
function syncTyping() {
  const el = document.activeElement;
  document.body.classList.toggle('is-typing', Boolean(el?.matches?.(TYPING_FIELDS) && !el.closest('#guide')));
}
document.addEventListener('focusin', syncTyping);
document.addEventListener('focusout', () => setTimeout(syncTyping, 0));

function renderGuide() {
  const panel = $('#guide');
  const launcher = $('#guide-launcher');
  if (!panel || !launcher) return;
  if (!launcher.dataset.ready) { launcher.innerHTML = `${Icon('spark', { size: 18 })}<span>${esc(GUIDE_COPY.launcher)}</span>`; launcher.dataset.ready = '1'; }
  launcher.hidden = !COMMUNITY || guide.open || currentView() === 'swipe'; // the swipe page keeps the screen for the art
  if (!guide.open) { panel.hidden = true; return; }
  const input = $('#guide-input');
  const hadFocus = input && document.activeElement === input;
  if (input) guide.input = input.value;
  const log = $('.guide-log', panel);
  const nearBottom = !log || log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  panel.hidden = false;
  panel.innerHTML = guidePanelHTML({ ...guide, thread: guide.threads[guide.mode] }, {
    signedIn: Boolean(me), isArtist: Boolean(me && world.artistById[myArtistId()]), page: guidePage(), renderRef: guideRef, inlineRef: guideInlineRef,
  });
  const newLog = $('.guide-log', panel);
  if (newLog && nearBottom) newLog.scrollTop = newLog.scrollHeight;
  if (hadFocus) { const i = $('#guide-input'); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }
}

/** Updates only the reply being written (fast while it streams). */
function updateGuideStream() {
  const el = $('#guide .guide-msg.is-streaming .guide-text');
  const thread = guide.threads[guide.mode];
  if (!el) return renderGuide();
  el.innerHTML = replyHTML(thread.at(-1).content, { renderRef: guideRef, inlineRef: guideInlineRef });
  const log = $('#guide .guide-log');
  if (log && log.scrollHeight - log.scrollTop - log.clientHeight < 160) log.scrollTop = log.scrollHeight;
}

/** A plain message for anything that went wrong, never code or provider details. */
function guideFailure(e) {
  if (e?.stale) return { message: 'Abremi was just updated. Refresh to use the Guide.', refresh: true };
  if (e instanceof TypeError && /fetch|load failed|network/i.test(e.message || '')) return { message: 'Couldn’t reach Abremi. Check your connection and try again.', retry: true };
  if (!(e instanceof Error) || e instanceof TypeError || e instanceof ReferenceError || e instanceof SyntaxError) {
    reportError(e?.message || String(e), 'guide');
    return { message: 'Something went wrong on this page. Refresh and try again.', refresh: true };
  }
  const msg = e.message || 'The Guide is unavailable right now.';
  return { message: msg, retry: !/sign in|today’s|for artists|switched on|Choose a mode|comes with/i.test(msg) };
}

function openGuide() {
  guide.open = true;
  guide.error = null;
  guideEvent('open', null);
  if (me && cloud?.guideUsage && !guide.loaded) {
    guide.loaded = true;
    Promise.all([cloud.guideUsage().catch(() => null), cloud.guidePrefs().catch(() => null)])
      .then(([usage, prefs]) => { Object.assign(guide, { usage, prefs }); if (guide.open && !guide.busy) renderGuide(); });
  }
  renderGuide();
  setTimeout(() => ($('#guide-input') || $('#guide [data-act=guide-close]'))?.focus(), 30);
}

function closeGuide() {
  guide.open = false;
  renderGuide();
  $('#guide-launcher')?.focus();
}

async function guideSend(text) {
  text = String(text || '').trim();
  if (!text || guide.busy) return;
  if (!me) return openSignIn();
  const thread = guide.threads[guide.mode];
  if (thread.at(-1)?.role === 'user') thread.pop(); // an unanswered question is replaced
  thread.push({ role: 'user', content: text });
  guide.input = '';
  const input = $('#guide-input');
  if (input) input.value = '';
  await guideAsk();
}

async function guideAsk() {
  const mode = guide.mode;
  const thread = guide.threads[mode];
  const messages = thread.filter((m) => m.content).slice(-12);
  const reply = { role: 'assistant', content: '' };
  thread.push(reply);
  Object.assign(guide, { busy: true, error: null });
  renderGuide();
  let failed = null;
  try {
    // A page that is half-updated (some files from the previous version) can lack the Guide's call.
    if (typeof cloud?.guide !== 'function') throw Object.assign(new Error('stale'), { stale: true });
    await cloud.guide({ mode, messages, page: guidePage() }, (ev) => {
      if (ev.type === 'text') { reply.content += ev.text; if (guide.open && guide.mode === mode) updateGuideStream(); }
      else if (ev.type === 'done') guide.usage = ev.usage || guide.usage;
      else if (ev.type === 'error') failed = { message: ev.error, retry: ev.retry !== false };
    });
  } catch (e) {
    failed = guideFailure(e);
  }
  if (failed) {
    thread.splice(thread.indexOf(reply), 1);
    guide.error = failed;
  }
  guide.busy = false;
  renderGuide();
}

// ——— Artist Studio analytics (#studio) ———
/** @type {{ days: number, data: any, reports: any, at: number, loading: boolean, interest?: any[], interestAt: number, interestLoading: boolean, writeTo: { artworkId: string, userId: string } | null, wall: { tier: string, feature: string } | null }} */
const studio = { days: 30, data: undefined, reports: null, at: 0, loading: false, interest: undefined, interestAt: 0, interestLoading: false, writeTo: null, wall: null };
function renderStudio(root) {
  if (!COMMUNITY) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'grid', title: 'Studio analytics run with accounts', body: 'They count real views, visits, admirations, treasures and follows from members, so they need the shared database.' })}</div>`; return; }
  if (!me) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'lock', title: 'Sign in to see your Studio', action: PremiumButton('Sign in', { act: 'sign-in' }) })}</div>`; return; }
  if (cloud && !studio.loading && (studio.data === undefined || Date.now() - studio.at > 60_000)) {
    studio.loading = true;
    Promise.all([cloud.studio(studio.days), cloud.weeklyReports().catch(() => []), cloud.collectorInterest ? cloud.collectorInterest().catch(() => []) : []])
      .then(([data, reports, interest]) => {
        if (data?.works) for (const w of data.works) Object.assign(w, interest.find((x) => x.artwork === w.id) || {});
        Object.assign(studio, { data, reports, at: Date.now(), wall: null });
      })
      .catch((e) => Object.assign(studio, { data: studio.data ?? null, at: Date.now(), wall: e?.planRequired || null }))
      .finally(() => { studio.loading = false; if (currentView() === 'studio' && !sheetRenderer) renderView(); });
  }
  if (studio.data === undefined) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 6 })}</div>`; return; }
  if (idx.badge === undefined && cloud?.artistIndexBadge && myArtistId()) {
    idx.badge = null;
    cloud.artistIndexBadge(myArtistId()).then((b) => { idx.badge = b; if (currentView() === 'studio' && b) renderView(); }).catch(() => {});
  }
  const v = lazyPage(root, 'studio');
  const badgeView = idx.badge?.rank ? lazyView('index') : null;
  if (!v) return;
  root.innerHTML = studio.wall
    ? `<div class="shell"><header class="page-head"><p class="eyebrow">${t('Studio')}</p><h1 class="display-lg">${t('Studio analytics')}</h1></header>${planWallHTML({ ...studio.wall, feature: 'analytics', inline: true })}</div>`
    : v.studioPage(studio.data, studio.reports, { days: studio.days, maxDays: studio.data?.max_days || 90, thumb: (id) => (world.artworkById[id] ? `<span class="rank-thumb">${ArtImage(world.artworkById[id])}</span>` : '') });
  if (badgeView && !studio.wall) root.querySelector('.shell')?.insertAdjacentHTML('beforeend', badgeView.badgeEmbedHTML(idx.badge, { artistId: myArtistId(), origin: location.origin }));
  if (featureOn('purchase_interest') && cloud?.artistInterest) {
    if (!studio.interestLoading && (studio.interest === undefined || Date.now() - studio.interestAt > 60_000)) {
      studio.interestLoading = true;
      cloud.artistInterest().then((x) => { studio.interest = x || []; }).catch(() => { studio.interest = studio.interest ?? []; })
        .finally(() => { studio.interestLoading = false; studio.interestAt = Date.now(); if (currentView() === 'studio' && !sheetRenderer) renderView(); });
    }
    root.querySelector('.shell')?.insertAdjacentHTML('beforeend', interestStudioHTML(studio.interest ?? null,
      { thumb: (aid) => (world.artworkById[aid] ? `<span class="rank-thumb">${ArtImage(world.artworkById[aid])}</span>` : '') }));
  }
}

/** #competition/<id>: the brief, entries, voting or results, and the rules. */
function renderCompetition(root) {
  const id = route().param;
  if (!COMMUNITY) { root.innerHTML = `<div class="shell">${competitionsHTML([], { demo: true })}</div>`; return; }
  const entry = arena.details.get(id);
  if (!cloud || !entry || (!entry.loading && Date.now() - entry.at > 15_000)) {
    if (cloud) {
      arena.details.set(id, { loading: true, data: entry?.data });
      cloud.competition(id)
        .then((data) => arena.details.set(id, { data, at: Date.now() }))
        .catch(() => arena.details.set(id, { data: entry?.data || null, error: true, at: Date.now() }))
        .finally(() => { if (route().name === 'competition' && route().param === id && !sheetRenderer) renderView(); });
    }
    if (!entry?.data) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 4 })}</div>`; return; }
  }
  const d = (arena.details.get(id) || entry).data;
  if (!d) {
    root.innerHTML = `<div class="shell">${EmptyState({ icon: 'trophy', title: 'Competition not found', action: '<a class="btn btn-secondary" href="#battle"><span>Arena</span></a>' })}</div>`;
    return;
  }
  root.innerHTML = competitionPage(d, {
    card: (w) => card(w), artwork: (aid) => world.artworkById[aid], signedIn: Boolean(me),
    canEnter: eligibleWorks(d).length > 0, now: Date.now(),
  });
}
/** Your published works that fit a competition (the server checks again). */
function eligibleWorks(d) {
  const mine = (world.worksByArtist[myArtistId()] || []).filter((w) => w.member);
  return d.kind === 'category' ? mine.filter((w) => w.category === d.category) : mine;
}
async function refreshCompetition(id) {
  arena.details.delete(id);
  arena.at = 0;
  renderView();
}

function vote(i) {
  if (battleOutcome || !battlePair) return;
  const winner = battlePair[i], loser = battlePair[1 - i];
  if (COMMUNITY && me && isMine(winner)) return toast('You can’t vote for your own work. Pick the other one, or skip.', { force: true });
  // Lightning (on the Battle page only): too quick a pick is not taken; take a real look first.
  const round = currentView() === 'battle' && gameMode() === 'lightning' ? game.round : null;
  if (round && (round.done || Date.now() < round.readyAt)) return;
  const wr = world.eloOf(winner), lr = world.eloOf(loser);
  const res = battleResult(wr, lr, state.user.role);
  const crowd = Math.round(expectedScore(wr, lr) * 100);
  if (round) lightningPick(round, { favourite: crowd >= 50 });
  const ratings = !COMMUNITY ? state.elo : me ? state.community.elo : null; // guests' votes are not recorded
  if (ratings) {
    ratings[winner.id] = res.winner;
    ratings[loser.id] = res.loser;
  }
  state.battles.voted++;
  state.battles.streak = crowd >= 50 ? state.battles.streak + 1 : 0;
  state.battles.history = [{ w: winner.id, l: loser.id, gain: res.gain, loss: res.loss, t: Date.now() }, ...(state.battles.history || [])].slice(0, 30);
  commit();
  if (COMMUNITY && me) {
    // The server is the referee: it applies the same maths and returns the official ratings.
    pendingWrites++;
    cloud.vote(winner.id, loser.id)
      .then((r) => {
        state.community.elo[winner.id] = r.winner_rating;
        state.community.elo[loser.id] = r.loser_rating;
        commit();
        battleSettled?.(r, true);
        if (!myStreak?.today) loadStreak();
      })
      .catch((e) => {
        state.community.elo[winner.id] = wr;
        state.community.elo[loser.id] = lr;
        state.battles.voted--;
        state.battles.history = state.battles.history.filter((h) => !(h.w === winner.id && h.l === loser.id));
        commit();
        battleSettled?.(null, false);
        toast(e?.message || 'Your vote was not counted. Try again.');
      })
      .finally(() => { pendingWrites--; });
  } else if (COMMUNITY) nudgeSignIn('votes');
  battleOutcome = { winner: i, res, crowd };
  // What this vote did, shown under the pair until the next vote. Signed-in votes show the server's
  // official numbers once it answers; a guest's vote isn't recorded, and says so.
  lastBattle = { w: winner.id, l: loser.id, status: !COMMUNITY ? 'demo' : me ? 'pending' : 'guest',
    wr: Math.round(wr), lr: Math.round(lr), gain: res.gain, loss: res.loss, chance: crowd };
  const mine = lastBattle;
  if (COMMUNITY && me) battleSettled = (r, ok) => {
    if (lastBattle !== mine) return;
    if (ok) Object.assign(mine, { status: 'counted', gain: r.gain ?? mine.gain, loss: r.loss ?? mine.loss, chance: r.crowd ?? mine.chance,
      wr: r.winner_rating - (r.gain ?? mine.gain), lr: r.loser_rating + (r.loss ?? mine.loss) });
    else mine.status = 'failed';
    const box = $('.battle-result');
    if (box) box.innerHTML = battleResultHTML(mine);
  };
  const box = $('.battle-result');
  if (box) box.innerHTML = battleResultHTML(lastBattle);
  const arena = $('.arena');
  if (arena) arena.outerHTML = battleArenaHTML(arena.classList.contains('arena-compact'));
  if (res.upset && !$('.battle-result')) toast('An upset. The underdog won.');
  const pair = battlePair;
  setTimeout(() => {
    if (battlePair !== pair) return;
    newBattle();
    const a = $('.arena');
    if (a) {
      a.outerHTML = battleArenaHTML(a.classList.contains('arena-compact'));
      if (currentView() === 'battle') renderView();
    }
  }, round ? 700 : 1500);
}

// ——— Rankings ———
// Community mode: everyone compares with the same server-kept hourly chart (chart_baseline()).
let chartBase = null; // { key: hour fetched for, at: when that chart was kept, community, ranks, from }
let live = false;     // true while the Realtime subscription is connected

async function loadChartBaseline() {
  if (!cloud?.chartBaseline) return;
  const key = hourKey();
  if (chartBase?.key === key) return;
  try {
    const b = await cloud.chartBaseline();
    chartBase = { key, at: b ? Date.parse(b.taken_at || b.hour) : null, community: b ? snapshotToCommunity(b.snapshot) : null, ranks: null, from: null };
    insightCache = null;
  } catch { /* keep the previous chart; try again on the next refresh */ }
}

/** Ranks in the earlier chart, scored exactly like the current one. null when there is no earlier chart. */
function baselineRanks() {
  if (!chartBase?.community || !state.community) return null;
  if (chartBase.ranks && chartBase.from === state.community) return chartBase.ranks;
  const c = state.community, b = chartBase.community;
  const works = (c.artworks || []).filter((w) => w.createdAt && w.createdAt <= chartBase.at);
  const artistIds = new Set(works.map((w) => w.artistId));
  const then = createWorld(seed, {
    ...viewState(), deltas: b.deltas, elo: b.elo, followerDeltas: b.followerDeltas, scores: b.scores || null,
    memberArtists: (c.artists || []).filter((a) => artistIds.has(a.id)), memberArtworks: works,
  });
  chartBase.ranks = { art: rankMap(then.topArtworks()), artist: rankMap(then.topArtists()) };
  chartBase.from = state.community;
  return chartBase.ranks;
}

/** Rank movement compares with the chart from the start of the previous hour. No previous chart, no movement. */
function chartSnapshot() {
  if (COMMUNITY) return baselineRanks();
  const current = { art: rankMap(world.topArtworks()), artist: rankMap(world.topArtists()) };
  const stored = state.snapshot || { hour: hourKey(), ranks: current, prev: null };
  const { snapshot, previous } = rollSnapshot(stored, current);
  if (snapshot !== state.snapshot) { state.snapshot = snapshot; insightCache = null; saveState(state); }
  return previous;
}

function rankRow(r, kind, previous, { elo = false } = {}) {
  const move = previous === undefined ? '' : Movement(previous ? movement(r.item.id, r.rank, previous[kind]) : null);
  const crown = r.rank === 1 ? `<span class="crown" aria-label="${t('Number one')}">${Icon('crown', { size: 14 })}</span>` : '';
  if (kind === 'artist') {
    const a = r.item;
    return `<li class="${r.rank <= 3 ? 'is-podium' : ''}"><button class="rank-row" data-act="artist" data-id="${a.id}">
      <span class="rank-num">${crown}${lotNumber(r.rank)}</span>${previous !== undefined ? move : ''}
      ${Avatar(a, 'md')}<span class="rank-text"><b>${esc(a.name)} <span class="flag">${flag(a.country)}</span>${a.isMe ? ` <em>${t('you')}</em>` : ''}</b><small>${esc(t(categoryById[a.category]?.label || ''))} ${signalChips(a.id, { compact: true })}</small></span>
      <span class="rank-score">${fmt(r.score)}</span></button></li>`;
  }
  const w = r.item, a = artistOf(w);
  const cred = elo ? '' : `<small>${t('{pct}% credible', { pct: Math.round(credOf(w) * 100) })}</small>`;
  return `<li class="${r.rank <= 3 ? 'is-podium' : ''}"><button class="rank-row" data-act="artwork" data-id="${w.id}">
    <span class="rank-num">${crown}${lotNumber(r.rank)}</span>${previous !== undefined ? move : ''}
    <span class="rank-thumb">${ArtImage(w)}</span><span class="rank-text"><b class="serif-title">${esc(w.title)}</b><small>${esc(a.name)} · ${esc(t(categoryById[w.category].label))}</small></span>
    <span class="rank-score">${elo ? Math.round(r.score) : fmt(r.score)}${cred}</span></button></li>`;
}

// ——— Member leaderboards (computed by the server; display names and scores only) ———
const memberCache = new Map(); // "country|season|medium" → { at, data, loading, error }
const monthStart = (offset = 0) => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1)).toISOString().slice(0, 10); };
const memberKey = () => `${charts.memberCountry || 'world'}|${charts.memberSeason || ''}|${charts.memberMedium || ''}`;

async function loadMembers(key) {
  const prev = memberCache.get(key);
  if (prev?.loading || !cloud) return;
  memberCache.set(key, { ...prev, loading: true });
  const [scope, season, medium] = key.split('|');
  try {
    const data = await cloud.leaderboards(scope === 'world' ? null : scope, { season: season || null, medium: medium || null });
    memberCache.set(key, { at: Date.now(), data, loading: false });
  } catch (e) {
    memberCache.set(key, { ...prev, at: Date.now(), loading: false, error: e?.message || t('Leaderboards are unavailable right now.') });
  }
  if (currentView() === 'charts' && charts.tab === 'members' && !sheetRenderer) renderView();
}

const MEMBER_BOARDS = {
  collectors: { title: () => t('Top Collectors'), short: () => t('Collectors'), detail: (n) => t('{n} influence added as a collector', { n: fmt(n) }), qualify: () => t('Collector status is granted after verification.') },
  critics: { title: () => t('Top Critics'), short: () => t('Critics'), detail: (n) => tn(n, '{n} review', '{n} reviews'), qualify: () => t('Critic status is granted after verification.') },
  discoverers: { title: () => t('Top Discoverers'), short: () => t('Discoverers'), detail: (n) => tn(n, '{n} discovery', '{n} discoveries'), qualify: () => t('Admire works before others do: three discoveries put you on the board.') },
};

function memberRow(row) {
  const crown = row.rank === 1 ? `<span class="crown">${Icon('crown', { size: 14 })}</span>` : '';
  const person = { name: row.name, palette: hashString(row.name) % PALETTES.length };
  return `<li class="${row.rank <= 3 ? 'is-podium' : ''}${row.me ? ' is-me' : ''}"><div class="rank-row">
    <span class="rank-num">${crown}${lotNumber(row.rank)}</span>${Avatar(person, 'md')}
    <span class="rank-text"><b>${esc(row.name)} <span class="flag">${flag(row.country)}</span>${row.me ? ` <em>${t('you')}</em>` : ''}</b><small>${esc(MEMBER_BOARDS[row.board].detail(row.detail))}</small></span>
    <span class="rank-score">${row.board === 'discoverers' ? `${row.score}<small>/ 100</small>` : fmt(row.score)}</span></div></li>`;
}

function membersBoardsHTML() {
  if (!COMMUNITY) {
    return `<section class="board">${EmptyState({ icon: 'user', title: 'Member leaderboards go live with accounts',
      body: 'Top Collectors, Top Critics and Top Discoverers rank real members. This site is in demo mode, so there is nobody to rank yet. Your own Taste Score is on your profile.',
      action: `<a class="btn btn-secondary" href="#profile"><span>${t('See your Taste Score')}</span></a>` })}</section>`;
  }
  const scope = charts.memberCountry || 'world';
  const season = charts.memberSeason || '';
  const medium = charts.memberMedium || '';
  const key = memberKey();
  const entry = memberCache.get(key);
  if (!entry || (!entry.loading && Date.now() - entry.at > 60_000)) setTimeout(() => loadMembers(key), 0);
  const country = state.user.country;
  const month = (s) => seasonName(s, locale(), { month: 'long' });
  const seasons = [['', t('All time')], [monthStart(0), month(monthStart(0))], [monthStart(-1), month(monthStart(-1))]];
  const pills = `<div class="chip-row pill-row" role="tablist" aria-label="${t('Region')}">
    <button class="chip${scope === 'world' ? ' is-on' : ''}" role="tab" aria-selected="${scope === 'world'}" data-act="members-scope" data-v="">${t('Worldwide')}</button>
    <button class="chip${scope === country ? ' is-on' : ''}" role="tab" aria-selected="${scope === country}" data-act="members-scope" data-v="${country}">${flag(country)} ${esc(countryName(country))}</button></div>
    <div class="league-row">
      <div class="chip-row pill-row" role="tablist" aria-label="${t('Season')}">${seasons.map(([v, label]) => `<button class="chip${season === v ? ' is-on' : ''}" role="tab" aria-selected="${season === v}" data-act="members-season" data-v="${v}">${esc(label)}</button>`).join('')}</div>
      <label class="league-medium"><span class="sr-only">${t('Medium')}</span><select id="members-medium" aria-label="${t('Medium league')}">
        <option value="">${t('All media')}</option>${CATEGORIES.map((c) => `<option value="${c.id}"${medium === c.id ? ' selected' : ''}>${esc(t(c.label))}</option>`).join('')}</select></label>
    </div>`;
  if (!entry?.data) {
    return `${pills}${entry?.error ? EmptyState({ title: 'Leaderboards are unavailable', body: entry.error, action: PremiumButton('Try again', { act: 'members-retry', variant: 'secondary' }) }) : LoadingSkeleton({ cards: 5, variant: 'list' })}`;
  }
  const d = entry.data;
  const standing = me ? `<section class="standing">
      <p class="eyebrow">${scope === 'world' ? t('Your standing worldwide') : esc(t('Your standing in {country}', { country: countryName(scope) }))}${medium ? ` · ${esc(t(categoryById[medium]?.label || medium))}` : ''}${season ? ` · ${esc(seasonName(season, locale()))}` : ''}</p>
      <div class="standing-grid">${['discoverers', 'collectors', 'critics'].map((k) => [k, MEMBER_BOARDS[k]]).map(([k, b]) => {
        const s = d.me?.[k];
        return `<div class="standing-item${s ? ' is-ranked' : ''}"><small>${b.short()}</small>
          ${s ? `<b>${t('No. {n}', { n: s.rank })}</b><span>${k === 'discoverers' ? `${s.score} / 100` : fmt(s.score)}</span>` : `<span class="muted">${esc(b.qualify())}</span>`}</div>`;
      }).join('')}</div>
      ${state.user.publicLeaderboards === false ? `<p class="fine">${t('You have chosen not to appear publicly; only you can see your position.')}</p>` : ''}
    </section>` : `<p class="board-note">${t('{b}Sign in{/b} to see where you stand.').replace('{b}', '<button class="link" data-act="sign-in">').replace('{/b}', '</button>')}</p>`;
  const board = (k) => {
    const rows = (d[k] || []).map((r) => ({ ...r, board: k }));
    return `<section class="board"><header class="board-head"><h2>${MEMBER_BOARDS[k].title()}</h2></header>
      ${rows.length ? `<ol class="rank-list">${rows.map(memberRow).join('')}</ol>` : `<p class="board-note">${t('Nobody here yet.')} ${esc(MEMBER_BOARDS[k].qualify())}</p>`}</section>`;
  };
  return `${pills}${standing}${board('discoverers')}${board('collectors')}${board('critics')}
    <p class="fine explainer">${t('<b>Seasons</b> run for a calendar month (UTC) and count only what members did that month; on the 1st, each board’s top 10 is frozen and becomes a permanent achievement. <b>Leagues</b> narrow the boards to a country or a medium. <b>Discovery Score</b> rewards admiring work before others do: the more weight (Fan 1 … Collector 9) that arrives after you, and the earlier you were, the higher it climbs. <b>Collectors</b> and <b>critics</b> are ranked by the influence they have added in that role; critics’ reviews count too. Members appear by display name only and can opt out in their profile.')}${shownMembers(d.members || 0) ? ` ${t('{n} members on the boards.', { n: fmt(d.members) })}` : ''}</p>`;
}

/** Cultural Influence by Country. Community mode lists only countries with real activity. */
function countryBoard() {
  const rows = countryStandings(world.artists, (a) => world.artistScores[a.id], world.artworks, (w) => world.influence[w.id]);
  return COMMUNITY ? rows.filter((r) => r.score > 0) : rows;
}

function countryRow(row) {
  const c = countryByCode[row.country];
  const crown = row.rank === 1 ? `<span class="crown">${Icon('crown', { size: 14 })}</span>` : '';
  return `<li class="${row.rank <= 3 ? 'is-podium' : ''}"><button class="rank-row" data-act="chart-country" data-v="${row.country}">
    <span class="rank-num">${crown}${lotNumber(row.rank)}</span><span class="country-flag">${c?.flag || ''}</span>
    <span class="rank-text"><b>${esc(c?.name || row.country)}</b><small>${tn(row.artists, '{n} artist', '{n} artists')} · ${esc(t('led by {name}', { name: row.topArtist?.name || '—' }))}</small></span>
    <span class="rank-score">${fmt(row.score)}</span></button></li>`;
}

const clock = (at) => new Date(at).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
function chartStatusHTML(hour) {
  if (!COMMUNITY) return `<p class="muted">${t('Updated hourly · {time}', { time: hour.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) })}</p>`;
  const since = chartBase?.at ? ` · <span class="chart-since">${t('Movement since {time}', { time: clock(chartBase.at) })}</span>` : '';
  const status = live
    ? `<span class="live-badge is-live"><span class="live-dot" aria-hidden="true"></span>${t('Live')}</span>`
    : `<span class="live-badge">${t('Updated {time}', { time: clock(state.community?.fetchedAt || Date.now()) })}</span>`;
  return `<p class="muted chart-status" id="chart-status">${status}${since}</p>`;
}

function renderCharts(root) {
  const previous = chartSnapshot();
  const hour = new Date();
  hour.setMinutes(0, 0, 0);
  const section = (key, title, list, kind, opts = {}) => {
    const open = charts.expanded === key;
    list = list.filter((r) => r.rank != null);
    const rows = list.slice(0, open ? 100 : 5);
    return `<section class="board" data-board="${key}">
      <header class="board-head"><h2>${title}</h2>${list.length > 5 ? `<button class="link-arrow" data-act="chart-expand" data-v="${key}">${open ? t('Show top 5') : t('See all')} ${Icon('arrow', { size: 14 })}</button>` : ''}</header>
      ${opts.note ? `<p class="board-note">${esc(opts.note)}</p>` : ''}
      ${rows.length ? `<ol class="rank-list">${rows.map((r) => rankRow(r, kind, opts.previous || undefined, opts)).join('')}</ol>` : EmptyState({ title: 'Nothing ranked here yet', body: COMMUNITY ? 'Rankings come only from real members’ admirations, treasures, follows and battle votes.' : '' })}
    </section>`;
  };
  const tabs = Object.entries({ global: t('Global'), countries: t('Countries'), categories: t('Categories'), members: t('Members') })
    .map(([k, v]) => `<button role="tab" aria-selected="${charts.tab === k}" class="${charts.tab === k ? 'is-on' : ''}" data-act="chart-tab" data-v="${k}">${v}</button>`).join('');
  let body;
  if (charts.tab === 'global') {
    const standings = countryBoard();
    body = `${COMMUNITY && state.community?.scores ? section('trending', t('Trending This Week'), world.topTrending(), 'art', { trending: true }) : ''}
      ${section('artworks', COMMUNITY ? t('Top Artworks · All Time') : t('Top Artworks Worldwide'), world.topArtworks(), 'art', { previous })}
      ${section('artists', t('Top Artists Worldwide'), world.topArtists(), 'artist', { previous })}
      ${featureOn('emerging_rankings') ? section('emerging', t('Emerging Artists'), world.topArtists({ joinedSince: Date.now() - 365 * 86400e3 }), 'artist', { note: t('Artists who joined Abremi in the last 12 months, ranked by the same score as Top Artists.') }) : ''}
      ${COMMUNITY && state.community?.scores ? section('collected', t('Collectors’ Picks'), world.topCollected(), 'art', { collector: true }) : ''}
      ${section('battles', t('Art Battle Champions'), world.topElo(), 'art', { elo: true })}
      <section class="board">
        <header class="board-head"><h2>${t('Cultural Influence by Country')}</h2><button class="link-arrow" data-act="chart-tab" data-v="countries">${t('All countries')} ${Icon('arrow', { size: 14 })}</button></header>
        <ol class="rank-list">${standings.slice(0, 5).map(countryRow).join('')}</ol>
      </section>`;
  } else if (charts.tab === 'countries') {
    if (charts.country) {
      const c = countryByCode[charts.country];
      const cname = countryName(c.code) || c.name;
      body = `<button class="link-arrow back-link" data-act="chart-country" data-v="">${Icon('back', { size: 14 })} ${t('All countries')}</button>
        <h2 class="display-sm board-title">${c.flag} ${esc(cname)}</h2>
        ${section('c-artworks', esc(t('Top Artworks · {place}', { place: cname })), world.topArtworks({ country: c.code }), 'art')}
        ${section('c-artists', esc(t('Top Artists · {place}', { place: cname })), world.topArtists({ country: c.code }), 'artist')}`;
    } else {
      const standings = countryBoard();
      const mine = standings.find((r) => r.country === state.user.country);
      body = `<section class="board">
        <header class="board-head"><h2>${t('Cultural Influence by Country')}</h2></header>
        ${mine ? `<p class="board-note">${flag(mine.country)} ${t('{country}, your country, is <b>No. {n}</b>. Every admiration you give its artists counts.', { country: esc(countryName(mine.country)), n: mine.rank })}</p>` : ''}
        <ol class="rank-list">${standings.map(countryRow).join('')}</ol>
      </section>`;
    }
  } else if (charts.tab === 'members') {
    body = membersBoardsHTML();
  } else {
    const cat = charts.category || 'oil';
    body = `${CategoryFilter(CATEGORIES, cat, { act: 'chart-cat', pills: true, noAll: true })}
      ${section('k-artworks', esc(t('Top {medium}', { medium: t(categoryById[cat].label) })), world.topArtworks({ category: cat }), 'art')}
      ${section('k-artists', esc(t('Top {medium} artists', { medium: t(categoryById[cat].label) })), world.topArtists({ category: cat }), 'artist')}`;
  }
  root.innerHTML = `<div class="shell charts">
    <header class="rank-head">
      <div><h1 class="display-lg">${t('Rankings')}</h1>${chartStatusHTML(hour)}</div>
      ${Icon('globe', { size: 26, label: t('Worldwide') })}
    </header>
    <div class="seg seg-gold" role="tablist">${tabs}</div>
    ${featureOn('context_rankings') ? `<a class="link-arrow ctx-link" href="#context/new">${t('Rankings in context')} ${Icon('arrow', { size: 14 })}</a>` : ''}
    ${body}
    ${COMMUNITY ? `<button class="link-arrow how-ranked" data-act="how-ranked">${Icon('info', { size: 14 })} ${t('How rankings work')}</button>` : ''}
    <p class="fine explainer">${t('<b>Score</b> is popularity: every admiration weighted by who gave it (Fan 1, Artist 3, Critic 5, Collector 9; Treasures count ×{x}). <b>Credible</b> is the share of that score from critics and collectors. Rankings are organic: nobody can pay to move them.', { x: SAVE_MULTIPLIER })}</p>
  </div>`;
  $('#members-medium', root)?.addEventListener('change', (e) => { charts.memberMedium = e.target.value; renderView(); });
}

// ——— Explore ———
const SORTS = {
  trending: { label: 'Trending', fn: (a, b) => world.influence[b.id] - world.influence[a.id] },
  new: { label: 'Newest', fn: (a, b) => (b.createdAt || 0) - (a.createdAt || 0) || b.year - a.year || world.influence[b.id] - world.influence[a.id] },
  battle: { label: 'Battle rating', fn: (a, b) => world.eloOf(b) - world.eloOf(a) },
  priceHigh: { label: 'Price: high to low', fn: (a, b) => (listedPrice(b) ?? -1) - (listedPrice(a) ?? -1) },
  priceLow: { label: 'Price: low to high', fn: (a, b) => (listedPrice(a) ?? Infinity) - (listedPrice(b) ?? Infinity) },
};

function renderExplore(root) {
  const all = world.artworks.filter((w) =>
    (!explore.category || w.category === explore.category) &&
    (!explore.style || w.style === explore.style) &&
    (!explore.country || artistOf(w)?.country === explore.country)).sort(SORTS[explore.sort].fn);
  const shown = all.slice(0, explore.limit);
  const activeFilters = [
    explore.style && { k: 'style', label: t(explore.style) },
    explore.country && { k: 'country', label: countryName(explore.country) },
  ].filter(Boolean);
  root.innerHTML = `<div class="shell explore">
    <header class="page-head page-head-row">
      <div><p class="eyebrow">${t('Explore')}</p><h1 class="display-lg">${t('The full collection')}</h1><p class="muted">${tn(all.length, '{n} work', '{n} works')} · ${explore.style ? `<a class="link" href="#movement/${styleSlug(explore.style)}">${t('About this movement')}</a>` : `<a class="link" href="#movements">${t('Art movements')}</a>`}</p></div>
      <div class="toolbar-inline">
        ${Select('explore-style', [{ value: '', label: t('All movements') }, ...STYLES.map((s) => ({ value: s, label: t(s) }))], explore.style, t('Movement'))}
        ${Select('explore-sort', Object.entries(SORTS).map(([k, v]) => ({ value: k, label: t(v.label) })), explore.sort, t('Sort'))}
      </div>
    </header>
    ${CategoryFilter(CATEGORIES, explore.category, { act: 'explore-cat', allLabel: t('All mediums') })}
    ${activeFilters.length ? `<div class="active-filters">${activeFilters.map((f) => `<button class="tag" data-act="explore-clear" data-v="${f.k}">${esc(f.label)} ${Icon('x', { size: 14 })}</button>`).join('')}</div>` : ''}
    ${shown.length ? ArtworkGrid(shown.map((w) => card(w, { details: true, price: listedPrice(w) }))) : EmptyState({ title: 'No works match', body: 'Loosen a filter to see more.' })}
    ${all.length > shown.length ? `<div class="section-foot center">${PremiumButton(t('Show more · {n} remaining', { n: all.length - shown.length }), { act: 'explore-more', variant: 'secondary' })}</div>` : ''}
  </div>`;
  $('#explore-sort', root).addEventListener('change', (e) => { explore.sort = e.target.value; explore.limit = 24; renderView(); });
  $('#explore-style', root).addEventListener('change', (e) => { explore.style = e.target.value; explore.limit = 24; renderView(); });
}

// ——— Artists ———
// ——— Artist page ———
let artistTab = 'artwork';
function renderArtistPage(root) {
  const id = route().param;
  const a = world.artistById[id];
  if (!a && originalsOn() && isRetiredSampleArtist(id)) { location.replace(`#artist/${STUDIO_ID}`); return; }
  if (!a) {
    root.innerHTML = `<div class="shell">${EmptyState({ title: 'Artist not found', body: 'They may have left Abremi.', action: `<a class="btn btn-secondary" href="#artists"><span>${t('All artists')}</span></a>` })}</div>`;
    return;
  }
  if (a.member && !a.isMe) track('profile_visit', id);
  const works = world.topArtworks().filter((r) => r.item.artistId === id).map((r) => (r.rank == null ? { ...r, rank: undefined } : r));
  const cover = works[0]?.item;
  const followers = world.followersOf(a);
  const followerTotal = Object.values(followers).reduce((x, y) => x + y, 0);
  const following = !!state.follows[id];
  const ins = artistInsights();
  const badges = world.badgesOf(a);
  const cred = ins.cred[id];
  keepFields(root, () => { root.innerHTML = `<div class="artist-page">
    <div class="artist-banner">${cover ? ArtImage(cover, { full: true }) : ''}
      <div class="artist-banner-bar shell"><button class="icon-btn glass" data-act="back" aria-label="${t('Back')}">${Icon('back')}</button>
        <button class="icon-btn glass" data-act="share-artist" data-id="${id}" aria-label="${t('Share')}">${Icon('share')}</button></div>
    </div>
    <div class="shell">
      <header class="artist-header">
        <span class="artist-portrait">${Avatar(a, 'xl')}</span>
        <div class="artist-header-actions">
          ${a.isMe ? `<span class="tag tag-gold">${t('This is you')}</span>` : `<button class="btn ${following ? 'btn-secondary' : 'btn-primary'}" data-act="follow" data-id="${id}" aria-pressed="${following}"><span>${following ? t('Following') : t('Follow')}</span></button>
            ${a.original ? IconButton('mail', t('Contact {name}', { name: a.name }), { act: 'original-inquire', attrs: '' }) : ''}
            ${a.sample ? '' : `${state.user.role === 'collector' ? PremiumButton('Sponsor', { act: 'sponsor', variant: 'secondary', attrs: `data-id="${id}"` }) : ''}
            ${COMMUNITY && a.member && state.user.role === 'artist' ? PremiumButton('Message', { act: 'artist-message', variant: 'secondary', icon: 'mail', attrs: `data-id="${id}"` }) : ''}
            ${IconButton('mail', t('Contact {name}', { name: a.name }), { act: 'contact', attrs: `data-id="${id}"` })}`}`}
        </div>
        <h1 class="display-md">${esc(a.name)}${verifiedBadge(id)}${member.badges[id] ? ` <span class="plan-badge" title="${esc(t('Artist {plan} member (a plan; it doesn’t affect rankings)', { plan: member.badges[id] }))}">${esc(member.badges[id])}</span>` : ''}</h1>
        ${COMMUNITY && (loadFounding(), isFounding(id)) ? `<p class="founding-badge"><span class="tag tag-gold" title="${t('Chosen by Abremi to open the platform. It doesn’t affect rankings.')}">${t('Founding artist')}</span></p>` : ''}
        ${a.sample ? SampleNote('artist', a) : ''}
        ${isVerified(id) && verified.map[id].managed ? `<p class="muted verified-note">${t('Studio managed by the artist’s family, with Abremi’s confirmation.')}</p>` : ''}
        ${isAdmin && a.member ? `<div class="admin-artist-tools">${isVerified(id)
          ? `<button class="link-arrow" data-act="toggle-verified" data-id="${id}" data-v="">${Icon('x', { size: 14 })} Remove verification</button>`
          : `<button class="link-arrow" data-act="toggle-verified" data-id="${id}" data-v="self">${Icon('check', { size: 14 })} Verify artist</button>
             <button class="link-arrow" data-act="toggle-verified" data-id="${id}" data-v="family">${Icon('check', { size: 14 })} Verify · managed by family</button>`}</div>` : ''}
        ${isAdmin && a.member ? `<button class="link-arrow founding-toggle" data-act="toggle-founding" data-id="${id}" data-v="${isFounding(id) ? '' : '1'}">${Icon('spark', { size: 14 })} ${isFounding(id) ? 'Remove from Founding artists' : 'Make a Founding artist'}</button>` : ''}
        <p class="muted">${esc(t('{medium} artist', { medium: t(categoryById[a.category]?.label || 'Contemporary') }))} • ${a.city ? `${esc(a.city)}, ` : ''}${esc(countryName(a.country))}${sinceLabel(a) ? ` • ${sinceLabel(a)}` : ''}</p>
        ${a.bio ? `<p class="artist-bio">${esc(a.bio)}</p>` : ''}
        ${a.isMe && a.member && featOn() ? (loadFeat(), featuredCardHTML(feat.mine)) : ''}
        ${a.isMe && a.member ? `<button class="link-arrow" data-act="edit-artist-profile">${Icon('pen', { size: 14 })} Edit your artist profile</button>` : ''}
        <div class="signal-row">${signalChips(id)}${COMMUNITY ? artistAchievementsHTML(id) : badges.map((b) => `<span class="badge" title="${esc(BADGES[b].desc)}">${BADGES[b].emoji} ${BADGES[b].label}</span>`).join('')}</div>
        <dl class="stat-row artist-stats">
          <div><dt>${t('Followers')}</dt><dd>${fmt(followerTotal)}</dd></div>
          <div><dt>${t('Works')}</dt><dd>${works.length}</dd></div>
          <div><dt>${t('Influence')}</dt><dd>${fmt(world.artistScores[id])}</dd></div>
          <div><dt>${t('Worldwide')}</dt><dd>${showRankHistory(a) ? `<button class="stat-link" data-act="artist-tab" data-v="about" aria-label="${esc(t('Rank history'))}">` : ''}${world.globalArtistRanks[id] ? t('No. {n}', { n: world.globalArtistRanks[id] }) : t('Not ranked')}${showRankHistory(a) ? '</button>' : ''}</dd></div>
        </dl>
      </header>
      <div class="tabs" role="tablist">
        ${[['artwork', 'Artwork'], ...(COMMUNITY && a.member ? [['posts', 'Posts']] : []), ['about', 'About'], ...(COMMUNITY && a.member ? [['passport', 'Passport']] : [])].map(([k, v]) => `<button role="tab" class="${artistTab === k ? 'is-on' : ''}" aria-selected="${artistTab === k}" data-act="artist-tab" data-v="${k}">${t(v)}</button>`).join('')}
      </div>
      ${artistTab === 'posts' && COMMUNITY && a.member ? artistPostsHTML(id) : artistTab === 'passport' && COMMUNITY && a.member ? passportTabHTML(id) : artistTab === 'artwork'
        ? (works.length ? ArtworkGrid(works.map((r) => card(r.item, { rank: r.rank, details: true }))) : EmptyState({ title: 'No works yet' }))
        : `${a.statement ? `<section class="artist-statement"><h2 class="eyebrow">${t('Artist statement')}</h2><p>${esc(a.statement)}</p></section>` : ''}
          ${a.website || a.instagram ? `<p class="artist-links">${a.website ? `<a href="${esc(a.website)}" target="_blank" rel="noopener noreferrer nofollow">${Icon('globe', { size: 14 })} ${esc(a.website.replace(/^https:\/\//, '').replace(/\/$/, ''))}</a>` : ''}
            ${a.instagram ? `<a href="https://instagram.com/${encodeURIComponent(a.instagram)}" target="_blank" rel="noopener noreferrer nofollow">@${esc(a.instagram)}</a>` : ''}</p>` : ''}
          ${showRankHistory(a) ? artistRankHistoryHTML(id) : ''}
          <dl class="spec about-spec">
            <div><dt>${t('Movements')}</dt><dd>${a.styles.length ? a.styles.map((x) => esc(t(x))).join(', ') : '—'}</dd></div>
            <div><dt>${t('Medium')}</dt><dd>${esc(categoryById[a.category] ? t(categoryById[a.category].label) : '—')}</dd></div>
            <div><dt>${t('Country')}</dt><dd>${flag(a.country)} ${esc(countryName(a.country))}${world.countryArtistRanks[id] ? ` · ${t('No. {n}', { n: world.countryArtistRanks[id] })}` : ''}</dd></div>
            <div><dt>${t('Credibility')}</dt><dd>${t('{pct}% of influence from critics & collectors', { pct: Math.round((cred?.share || 0) * 100) })}</dd></div>
            <div><dt>${t('Followers by role')}</dt><dd>${ROLES.map((r) => `${t(r.label)} ${fmt(followers[r.id])}`).join(' · ')}</dd></div>
            ${a.member ? `<div><dt>${t('Profile')}</dt><dd>${t('Member artist on Abremi')}</dd></div>` : ''}
          </dl>
          ${featureOn('artist_insights') && a.member && !a.sample ? artistTrustHTML(a, works) : ''}
          ${COMMUNITY && featureOn('work_reports') && a.member && !a.sample && !a.isMe ? reportLinkHTML('artist', a.id) : ''}
          ${COMMUNITY && me && featureOn('account_safety') && a.member && !a.sample && !a.isMe && memberUid(a.id) ? `<p class="report-link"><button class="link-quiet" data-act="${safety.blocked?.has(memberUid(a.id)) ? 'unblock-member' : 'block-open'}" data-kind="member" data-id="${esc(memberUid(a.id))}" data-name="${esc(a.name)}">${safety.blocked?.has(memberUid(a.id)) ? t('Unblock {name}', { name: a.name }) : t('Block {name}', { name: a.name })}</button></p>` : ''}`}
    </div>
  </div>`; });
}

// Rank history (switch rank_history, 0041): daily worldwide ranks recorded by the server.
const showRankHistory = (a) => featureOn('rank_history') && Boolean(cloud?.rankHistory) && a.member && !a.sample;
const rankHistoryCache = new Map();
function artistRankHistoryHTML(id) {
  const entry = rankHistoryCache.get(id);
  if (!entry || (!entry.loading && Date.now() - entry.at > 10 * 60_000)) {
    rankHistoryCache.set(id, { loading: true, rows: entry?.rows ?? null });
    cloud.rankHistory(id)
      .then((rows) => rankHistoryCache.set(id, { rows: rows || [], at: Date.now() }))
      .catch(() => rankHistoryCache.set(id, { rows: [], at: Date.now() }))
      .finally(() => { if (route().name === 'artist' && route().param === id && !sheetRenderer) renderView(); });
  }
  return rankHistoryHTML(rankHistoryCache.get(id).rows);
}
// Crosshair + tooltip on the rank chart: snaps to the nearest recorded day. Every value is also in its table.
function rankChartHover(e) {
  const box = e.target.closest?.('.rank-chart');
  if (!box) return;
  const svg = box.querySelector('svg'), tip = box.querySelector('.rank-tip');
  const cross = svg.querySelector('.rank-cross'), dot = svg.querySelector('.rank-hover');
  if (e.type === 'pointerleave' || e.type === 'pointerout' && !box.contains(e.relatedTarget)) {
    cross.setAttribute('hidden', ''); dot.setAttribute('hidden', ''); tip.hidden = true; return;
  }
  let pts;
  try { pts = JSON.parse(box.dataset.points || '[]'); } catch { return; }
  if (!pts.length) return;
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = ((e.clientX - r.left) / r.width) * vb.width;
  const p = pts.reduce((b, q) => (Math.abs(q.x - x) < Math.abs(b.x - x) ? q : b), pts[0]);
  cross.setAttribute('x1', p.x); cross.setAttribute('x2', p.x); cross.removeAttribute('hidden');
  dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); dot.removeAttribute('hidden');
  tip.replaceChildren();
  const strong = document.createElement('b'); strong.textContent = t('No. {n}', { n: p.r });
  const line = document.createElement('small'); line.textContent = p.c ? `${p.d} · ${t('No. {n} in their country', { n: p.c })}` : p.d;
  tip.append(strong, line);
  tip.hidden = false;
  const left = (p.x / vb.width) * r.width;
  tip.style.left = `${Math.min(Math.max(left, 70), r.width - 70)}px`;
  tip.style.top = `${(p.y / vb.height) * r.height}px`;
}
document.addEventListener('pointermove', rankChartHover);
document.addEventListener('pointerout', rankChartHover);

// An artist's achievements, earned on the server (community mode), fetched when their page opens.
const artistAchievementCache = new Map();
function artistAchievementsHTML(id) {
  if (!cloud?.artistAchievements || world.artistById[id]?.sample) return '';
  const entry = artistAchievementCache.get(id);
  if (!entry || (!entry.loading && Date.now() - entry.at > 60_000)) {
    artistAchievementCache.set(id, { loading: true, list: entry?.list || [] });
    cloud.artistAchievements(id)
      .then((list) => artistAchievementCache.set(id, { list: list || [], at: Date.now() }))
      .catch(() => artistAchievementCache.set(id, { list: [], at: Date.now() }))
      .finally(() => { if (route().name === 'artist' && route().param === id && !sheetRenderer) renderView(); });
  }
  return (artistAchievementCache.get(id).list || [])
    .map((a) => `<span class="badge" title="${esc(a.criteria)}">${AbremiSymbol(12)} ${esc(a.label)}</span>`).join('');
}

function renderArtists(root) {
  const list = membersFirst(world.topArtists({ country: artistsView.country || null, category: artistsView.category || null }), (r) => r.item);
  const shown = list.slice(0, artistsView.limit);
  const real = list.filter((r) => r.item.member).length, sample = list.length - real;
  const where = artistsView.country ? `${esc(countryName(artistsView.country))} · ` : '';
  const count = COMMUNITY
    ? `${where}${tn(real, '{n} member artist', '{n} member artists')}${sample ? ` · ${originalsOn() ? t('Abremi Originals') : t('{n} in the starter catalog', { n: fmt(sample) })}` : ''}`
    : `${where}${tn(list.length, '{n} artist in the starter catalog', '{n} artists in the starter catalog')}`;
  root.innerHTML = `<div class="shell artists">
    <header class="page-head page-head-row">
      <div><p class="eyebrow">${t('Artists')}</p><h1 class="display-lg">${t('The people behind the work')}</h1>${COMMUNITY ? `<p><a class="link-arrow" href="#community/artists">${t('Find artists like you')} ${Icon('arrow', { size: 16 })}</a></p>` : ''}<p class="muted artists-count">${count}</p><p><a class="link-arrow" href="#foundations">${t('Masters of Dominican art')} ${Icon('arrow', { size: 16 })}</a> · <a class="link-arrow" href="#featured">${t('Featured artists')} ${Icon('arrow', { size: 16 })}</a></p></div>
      ${Select('artists-country', [{ value: '', label: t('All countries') }, ...COUNTRIES.map((c) => ({ value: c.code, label: countryName(c.code) || c.name }))], artistsView.country, t('Country'))}
    </header>
    ${artistsView.country || artistsView.category ? '' : foundingHTML({ fallback: true })}
    ${CategoryFilter(CATEGORIES, artistsView.category, { act: 'artists-cat', allLabel: t('All disciplines') })}
    <div class="artist-grid">${shown.map((r) => ArtistCard(r.item, { cover: coverOf(r.item.id), following: !!state.follows[r.item.id], score: r.score, rank: r.rank })).join('')}</div>
    ${list.length > shown.length ? `<div class="section-foot center">${PremiumButton('Show more artists', { act: 'artists-more', variant: 'secondary' })}</div>` : ''}
  </div>`;
  $('#artists-country', root).addEventListener('change', (e) => { artistsView.country = e.target.value; artistsView.limit = artistsPage(); renderView(); });
}

// ——— Collections ———
function renderCollections(root) {
  const saved = collectionIds('saved'), liked = collectionIds('liked'), purchased = collectionIds('purchased');
  const taste = myTaste();
  const earned = myAchievements(taste);
  const total = personalInfluence(state.interactions, state.interactionRoles, state.reviews);
  const series = dailyActivity(state.activity, 14);
  const thisWeek = series.slice(7).reduce((a, b) => a + b, 0), lastWeek = series.slice(0, 7).reduce((a, b) => a + b, 0);
  const trend = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : null;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('Good morning') : hour < 18 ? t('Good afternoon') : t('Good evening');
  const collectorElite = userBadges({ role: state.user.role, collectedCount: saved.length + state.purchases.length, reviewCount: state.reviews.length }).includes('collectorElite');
  const followed = Object.keys(state.follows).map((id) => world.artistById[id]).filter(Boolean);
  const mineCards = [
    { k: 'saved', title: t('Treasures'), ids: saved, icon: 'treasure', empty: t('The works you treasure') },
    { k: 'liked', title: t('Admired'), ids: liked, icon: 'admire', empty: t('Start from Discover') },
    { k: 'purchased', title: t('Acquired'), ids: purchased, icon: 'collection', empty: t('Works you acquire appear here') },
  ];
  const top = world.topArtworks().map((r) => r.item).filter((w) => !isMine(w));
  const editions = STYLES.map((s) => ({ s, works: top.filter((w) => w.style === s) })).filter((x) => x.works.length >= 4);

  root.innerHTML = `<div class="shell collections">
    <header class="collector-head">
      <span class="avatar avatar-lg avatar-me">${esc(initials(state.user.name))}</span>
      <div><p class="muted">${greeting},</p><h1 class="display-sm">${esc(state.user.name === 'You' ? t('You') : state.user.name)}</h1>
        <p class="collector-tags"><span class="tag">${t(role().label)} ×${role().weight}</span>${collectorElite ? `<span class="tag tag-gold">${Icon('crown', { size: 14 })} ${t('Collector Elite')}</span>` : ''}${taste.score != null ? `<span class="tag tag-gold">${esc(t(taste.tier))}</span>` : ''}</p></div>
    </header>

    <div class="dash-grid">
      <section class="influence-card">
        <div><p class="eyebrow">${t('Cultural Influence')}</p><p class="influence-total">${fmt(total)}</p><p class="muted">${t('Weight you have added to the rankings')}</p></div>
        <div class="influence-trend">
          ${trend !== null ? `<span class="move ${trend >= 0 ? 'move-up' : 'move-down'}">${trend >= 0 ? '↑' : '↓'} ${Math.abs(trend)}%</span>` : thisWeek ? `<span class="move move-up">${t('+{n} this week', { n: fmt(thisWeek) })}</span>` : ''}
          ${sparkline(series.slice(7))}
        </div>
      </section>
      ${tasteCardHTML(taste, { compact: true })}
    </div>

    <section class="section section-tight">
      ${SectionHeader({ eyebrow: 'Private · on this device', title: 'My Collections', action: PremiumButton('New collection', { act: 'new-collection', variant: 'secondary', icon: 'plus' }) })}
      <div class="collection-grid">
        ${mineCards.map(({ k, title, ids, icon, empty }) => ids.length
          ? CollectionCard({ title, subtitle: tn(ids.length, '{n} work', '{n} works'), works: ids.map((id) => world.artworkById[id]), act: 'open-collection', attrs: `data-v="${k}"` })
          : `<div class="collection-card is-empty"><div class="mosaic mosaic-empty">${Icon(icon, { size: 26 })}</div><span class="collection-text"><b>${title}</b><small>${empty}</small></span></div>`).join('')}
        ${state.collections.map((c) => {
          const works = c.ids.map((id) => world.artworkById[id]).filter(Boolean);
          return works.length
            ? CollectionCard({ title: c.name, subtitle: `${tn(works.length, '{n} work', '{n} works')}${c.private ? ` · ${t('private')}` : ''}`, works, act: 'open-user-collection', attrs: `data-v="${c.id}"` })
            : `<button class="collection-card is-empty" data-act="open-user-collection" data-v="${c.id}"><div class="mosaic mosaic-empty">${Icon('folderPlus', { size: 26 })}</div><span class="collection-text"><b>${esc(c.name)}</b><small>${t('Add works from any artwork’s details')}</small></span></button>`;
        }).join('')}
      </div>
    </section>

    ${earned.length ? `<section class="section section-tight">${SectionHeader({ eyebrow: 'Recognition', title: 'Achievements', action: `<a class="link-arrow" href="#profile">${t('All achievements')} ${Icon('arrow', { size: 16 })}</a>` })}
      <div class="achievement-row">${earned.map((id) => `<span class="achievement is-earned" title="${esc(t(achievementCatalog()[id]?.desc || ''))}">${AbremiSymbol(16)} ${esc(t(achievementCatalog()[id]?.label || id))}</span>`).join('')}</div></section>` : ''}

    <section class="section section-tight">
      ${SectionHeader({ eyebrow: 'Following', title: 'Artists you follow' })}
      ${followed.length ? `<div class="artist-grid">${followed.map((a) => ArtistCard(a, { cover: coverOf(a.id), following: true, rank: world.globalArtistRanks[a.id], signals: signalChips(a.id) })).join('')}</div>` : EmptyState({ icon: 'user', title: 'Not following anyone yet', body: 'Follow artists to subscribe to their journey.' })}
    </section>

    <section class="section section-tight">
      ${SectionHeader({ eyebrow: 'Curated', title: 'Movements' })}
      <div class="collection-grid">${editions.map(({ s, works }) => CollectionCard({ title: t('The {style} edit', { style: t(s) }), subtitle: tn(works.length, '{n} work', '{n} works'), works, act: 'open-style', attrs: `data-v="${esc(s)}"` })).join('')}</div>
    </section>
  </div>`;
}

function sparkline(values) {
  const w = 120, h = 36, max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * w},${h - 3 - (v / max) * (h - 6)}`).join(' ');
  return `<svg class="sparkline" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="${t('Influence added each day this week')}"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function tasteCardHTML(taste, { compact = false } = {}) {
  if (taste.score == null) {
    const have = MIN_DISCOVERIES - taste.needed;
    return `<section class="taste-card is-locked${compact ? ' is-compact' : ''}">
      <div class="taste-ring" style="--p:${(have / MIN_DISCOVERIES) * 100}%"><b>${have}/${MIN_DISCOVERIES}</b></div>
      <div><p class="eyebrow">${t('Taste Score')}</p><h3 class="display-sm">${t('Discover {n} more', { n: taste.needed })}</h3>
      <p class="muted">${tn(taste.needed, 'Admire or treasure {n} more work to reveal how early your eye is.', 'Admire or treasure {n} more works to reveal how early your eye is.')}</p></div>
    </section>`;
  }
  const p = taste.parts;
  return `<section class="taste-card spotlight${compact ? ' is-compact' : ''}">
    <div class="taste-ring" style="--p:${taste.score}%"><b>${taste.score}</b></div>
    <div><p class="eyebrow">${t('Taste Score')}</p><h3 class="display-sm">${esc(t(taste.tier))}</h3>
      ${compact ? `<p class="muted">${tn(taste.count, 'From {n} discovery', 'From {n} discoveries')}</p>` : `<ul class="taste-parts">
        <li><span>${t('Hidden gems')}</span><b>${Math.round(p.gems * 100)}%</b><small>${t('of your finds were outside the top quarter when you found them')}</small></li>
        <li><span>${t('Foresight')}</span><b>${Math.round(p.foresight * 100)}%</b><small>${t('average climb of the works you found, since you found them')}</small></li>
        <li><span>${t('Range')}</span><b>${Math.round(p.range * 100)}%</b><small>${t('movements explored (six or more is full range)')}</small></li>
      </ul>`}
    </div>
  </section>`;
}

// ——— Scan ———
function renderScan(root) {
  root.innerHTML = `<div class="shell scan">
    <header class="page-head page-head-center"><p class="eyebrow">Artwork recognition</p><h1 class="display-lg">Point. Identify. Discover.</h1>
      <p class="lede">Photograph any artwork, in a gallery, on a wall or on a screen. Abremi reads its style and medium, then finds artists working in the same vein.</p></header>
    <div class="scan-actions">
      <label class="dropzone"><input type="file" id="scan-file" accept="image/*" capture="environment">${Icon('scan', { size: 28 })}<b>Take or upload a photo</b><small>JPG, PNG or HEIC</small></label>
      ${PremiumButton('Try it on a random artwork', { act: 'scan-sample', variant: 'secondary', icon: 'spark' })}
    </div>
    <div id="scan-result">${scanning ? LoadingSkeleton({ cards: 3, variant: 'list' }) : lastScan ? scanResultHTML(lastScan) : ''}</div>
  </div>`;
  $('#scan-file', root).addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    await runScan(url, file.name);
    URL.revokeObjectURL(url);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function runScan(src, label) {
  scanning = true;
  if (currentView() === 'scan') $('#scan-result').innerHTML = LoadingSkeleton({ cards: 3, variant: 'list' });
  try {
    const img = await loadImage(src);
    const w = 160, h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * 160)) || 200;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const features = extractFeatures(ctx.getImageData(0, 0, w, h).data, w, h);
    const styles = classifyStyle(features);
    const medium = guessMedium(features);
    const artists = membersFirst(similarArtists(world.artists.filter((a) => !a.isMe), styles, medium, (a) => world.artistScores[a.id], 1000), (x) => x.artist).slice(0, 5);
    const works = world.topArtworks().map((r) => r.item).filter((x) => x.style === styles[0].name).slice(0, 4);
    lastScan = { preview: canvas.toDataURL('image/jpeg', 0.8), label, features, styles, medium, artists, works };
  } catch {
    toast('Could not read that image.');
  }
  scanning = false;
  if (currentView() === 'scan') $('#scan-result').innerHTML = lastScan ? scanResultHTML(lastScan) : '';
}

function scanResultHTML(s) {
  const pct = (x) => `${Math.round(x * 100)}%`;
  return `<section class="scan-result">
    <div class="scan-summary">
      <img src="${s.preview}" alt="Scanned image" class="scan-preview">
      <div><p class="eyebrow">Identified</p><h2 class="display-md">${esc(s.styles[0].name)}</h2><p class="muted">${esc(s.medium.label)}${s.label ? ` · ${esc(s.label)}` : ''}</p>
        <div class="meters">${s.styles.slice(0, 4).map((x) => `<div class="meter-row"><span>${esc(x.name)}</span><div class="meter"><i style="width:${pct(x.confidence)}"></i></div><span class="num">${pct(x.confidence)}</span></div>`).join('')}</div>
        <p class="fine">Brightness ${pct(s.features.brightness)} · saturation ${pct(s.features.saturation)} · texture ${pct(s.features.edgeDensity)} · hue variety ${pct(s.features.hueVariety)}</p>
      </div>
    </div>
    <div class="scan-columns">
      <div><h3 class="sub-head">Similar artists</h3><ol class="rank-list">${s.artists.map(({ artist: a }) => `<li><button class="rank-row" data-act="artist" data-id="${a.id}">${Avatar(a, 'md')}<span class="rank-text"><b>${esc(a.name)}</b><small>${esc(countryName(a.country))} · ${a.styles.map(esc).join(', ')}</small></span><span class="rank-score">${fmt(world.artistScores[a.id])}</span></button></li>`).join('')}</ol></div>
      <div><h3 class="sub-head">More ${esc(s.styles[0].name)}</h3>${ArtworkGrid(s.works.map((w) => card(w)), { className: 'art-grid-tight' })}</div>
    </div>
    <p class="fine">The prototype runs on your device using pixel statistics. Production would use a vision model behind the same interface.</p>
  </section>`;
}

async function scanSample() {
  const pool = world.artworks.filter((a) => !a.image);
  const w = pool[Math.floor(rng() * pool.length)];
  const url = URL.createObjectURL(new Blob([artSVG(w)], { type: 'image/svg+xml' }));
  await runScan(url, `Sample: “${w.title}” (${w.style})`);
  URL.revokeObjectURL(url);
}

// ——— Profile ———
function renderProfile(root) {
  const liked = collectionIds('liked');
  const collected = collectionIds('saved');
  const top20 = new Set(world.topArtworks().filter((r) => r.rank != null).slice(0, BADGE_RULES.trendSetterTopN).map((r) => r.item.id));
  const trendHits = [...liked, ...collected].filter((id) => top20.has(id)).length;
  const myBadges = userBadges({ role: state.user.role, collectedCount: collected.length + state.purchases.length, reviewCount: state.reviews.length, trendHits });
  const myArtist = world.artistById[myArtistId()];
  const allBadges = [...myBadges, ...(myArtist ? world.badgesOf(myArtist) : [])];
  const tasteTop = topStyles(state.taste, 5);
  const tasteTotal = tasteTop.reduce((s, k) => s + state.taste.styles[k], 0) || 1;
  const followed = Object.keys(state.follows).map((id) => world.artistById[id]).filter(Boolean);
  const myWorks = world.artworks.filter(isMine).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  // Community mode: analytics are free for every artist until subscriptions are verified on the server
  // (Phase 6). Demo mode keeps the on-device plan preview.
  const canAnalyze = true; // studio insights are free on every plan

  // Background refreshes redraw this page: keep a half-filled upload (photo and details).
  const draftForm = $('#upload', root);
  const draft = draftForm ? { file: $('input[type=file]', draftForm)?.files?.[0] || null,
    values: [...draftForm.querySelectorAll('input[name]:not([type=file]):not([type=radio]):not([type=checkbox]), select[name], textarea[name]')].map((el) => [el.name, el.value]),
    checked: [...draftForm.querySelectorAll('input[type=radio]:checked, input[type=checkbox]:checked')].map((el) => [el.name, el.value]) } : null;
  root.innerHTML = `<div class="shell profile">
    ${quickLinksHTML([...(me && featureOn('member_pages') && cloud?.myPageKey ? [['#member/me', 'user', 'Your page']] : []), ['#collections', 'treasure', 'Collections'], ['#orders', 'collection', 'Orders'], ...(me ? [['#inbox', 'mail', 'Inbox']] : []), ...(me && messagesOn() ? [['#messages', 'mail', 'Messages']] : []),
      ...(state.user.role === 'artist' ? [['#studio', 'chart', 'Studio'], ['#auctions', 'clock', 'Auctions']] : []), ['#plans', 'crown', 'Plans']])}
    ${state.user.role === 'artist' ? `<a class="btn btn-primary publish-cta" href="#profile/upload">${Icon('plus', { size: 16 })} ${t('Publish a work')}</a>` : postArtOn() ? postArtButtonHTML() : ''}
    ${checklistCardHTML()}
    ${accountCard()}
    ${alertsCardHTML()}
    ${inviteCard()}
    ${installCard()}
    ${COMMUNITY && me && state.user.role === 'artist' ? `<p class="profile-setup-link"><a class="link-arrow" href="#welcome">${Icon('check', { size: 14 })} ${t('Getting started')}</a></p>` : ''}
    <header class="profile-hero">
      <span class="avatar avatar-xl avatar-me">${esc(initials(state.user.name))}</span>
      <div class="profile-id">
        <p class="eyebrow">${t(role().label)} · ${t('vote weight ×{n}', { n: role().weight })}</p>
        <label class="field field-bare"><span class="sr-only">${t('Display name')}</span><input id="name" value="${esc(state.user.name)}" maxlength="40"></label>
        ${Select('country', ALL_COUNTRY_CODES.map((code) => ({ value: code, label: countryName(code) || code })).sort((a, b) => a.label.localeCompare(b.label)), state.user.country, t('Country'))}
      </div>
    </header>

    <dl class="stat-row stat-row-6">
      <div><dt>${t('Admired')}</dt><dd>${liked.length}</dd></div>
      <div><dt>${t('Treasured')}</dt><dd>${collected.length}</dd></div>
      <div><dt>${t('Following')}</dt><dd>${followed.length}</dd></div>
      <div><dt>${t('Battles')}</dt><dd>${state.battles.voted}</dd></div>
      <div><dt>${t('Reviews')}</dt><dd>${state.reviews.length}</dd></div>
      <div><dt>${t('Acquired')}</dt><dd>${state.purchases.length}</dd></div>
    </dl>

    <div class="dash-grid profile-culture">
      ${tasteCardHTML(myTaste())}
      <div id="streak-slot" class="streak-slot">${streakCardHTML()}</div>
      <section class="panel influence-panel">
        <p class="eyebrow">${t('Cultural Influence')}</p>
        <p class="influence-total">${fmt(personalInfluence(state.interactions, state.interactionRoles, state.reviews))}</p>
        <p class="muted">${t('The weight your admirations, treasures and reviews add to the rankings. As {role}, each admiration adds {n}.', { role: t(role().label), n: role().weight })}</p>
      </section>
    </div>

    <section class="section section-tight">
      ${SectionHeader({ eyebrow: 'Recognition', title: 'Achievements' })}
      <div class="achievement-grid">${(() => {
        const earned = new Set(myAchievements());
        return Object.entries(achievementCatalog()).filter(([k, a]) => earned.has(k) || (!k.startsWith('season_') && (!COMMUNITY || a.audience === 'member' || state.user.role === 'artist'))).map(([k, a]) => `<div class="achievement-card${earned.has(k) ? ' is-earned' : ''}">
          <span class="achievement-mark">${earned.has(k) ? AbremiSymbol(18) : Icon('lock', { size: 16 })}</span>
          <b>${esc(t(a.label))}</b><small>${esc(t(a.desc))}</small></div>`).join('');
      })()}</div>
    </section>

    <div class="profile-grid">
      <section class="panel">
        <h3 class="sub-head">${t('Role')}</h3>
        <div class="role-grid">${ROLES.map((r) => `<button class="role-card${r.id === state.user.role ? ' is-on' : ''}" data-act="set-role" data-v="${r.id}" aria-pressed="${r.id === state.user.role}">
          <span class="role-top"><b>${t(r.label)}</b><span class="role-weight">×${r.weight}</span></span><small>${esc(t(r.blurb))}</small>
          ${COMMUNITY && (r.id === 'critic' || r.id === 'collector') && r.id !== state.user.role ? roleStatusLabel(r.id) : ''}</button>`).join('')}</div>
        <p class="fine">${COMMUNITY ? t('Fan and Artist are open to everyone. Critic and Collector carry more weight, so they are granted after verification.') : t('Demo: switch roles freely. In production, Critic and Collector status requires verification.')}</p>
      </section>

      <section class="panel">
        <h3 class="sub-head">${t('Badges')}</h3>
        <div class="badge-row">${allBadges.length ? allBadges.map((b) => `<span class="badge" title="${esc(t(BADGES[b].desc))}">${BADGES[b].emoji} ${t(BADGES[b].label)}</span>`).join('') : `<span class="muted">${t('None yet. Keep discovering.')}</span>`}</div>
        <details class="disclosure"><summary>${t('How to earn badges')} ${Icon('chevron', { size: 16 })}</summary>${Object.values(BADGES).map((b) => `<p><b>${b.emoji} ${t(b.label)}</b> ${esc(t(b.desc))}</p>`).join('')}</details>
        <h3 class="sub-head">${t('Your taste')}</h3>
        ${tasteTop.length ? `<div class="meters">${tasteTop.map((k) => `<div class="meter-row"><span>${esc(t(k))}</span><div class="meter"><i style="width:${(state.taste.styles[k] / tasteTotal) * 100}%"></i></div><span class="num">${Math.round((state.taste.styles[k] / tasteTotal) * 100)}%</span></div>`).join('')}</div>
          <p class="fine">${t('About {pct}% of your feed now comes from these movements. The rest keeps exploring.', { pct: Math.round(EXPLOIT_RATIO * 100) })}</p>` : `<p class="muted">${t('Swipe a few works and your feed starts learning.')}</p>`}
      </section>
    </div>

    <section class="section section-tight">
      ${SectionHeader({ eyebrow: 'Collection', title: 'Treasured works', action: collected.length ? `<a class="link-arrow" href="#collections">${t('All collections')} ${Icon('arrow', { size: 16 })}</a>` : '' })}
      ${collected.length ? ArtworkGrid(collected.slice(0, 8).map((id) => card(world.artworkById[id]))) : EmptyState({ icon: 'bookmark', title: 'Your collection is empty', body: 'Swipe up or tap Treasure on any work.', action: `<a class="btn btn-secondary" href="#discover"><span>${t('Start discovering')}</span></a>` })}
    </section>

    <section class="section section-tight">
      ${SectionHeader({ eyebrow: 'Following', title: 'Artists you follow' })}
      ${followed.length ? `<div class="artist-grid">${followed.map((a) => ArtistCard(a, { cover: coverOf(a.id), following: true, rank: world.globalArtistRanks[a.id] })).join('')}</div>` : EmptyState({ icon: 'user', title: 'Not following anyone yet', body: 'Follow artists to subscribe to their journey.' })}
    </section>

    ${state.user.role === 'artist' ? studioHTML(myWorks, canAnalyze) : ''}

    ${membershipCardHTML(member.mine, { community: COMMUNITY })}

    <div class="profile-foot">${PremiumButton('About Abremi', { act: 'about', variant: 'ghost' })}${COMMUNITY && me ? PremiumButton('Your interests', { act: 'interests-open', variant: 'ghost' }) : ''}${COMMUNITY ? PremiumButton('Send feedback', { act: 'feedback-open', variant: 'ghost' }) : ''}${PremiumButton('Reset demo data', { act: 'reset', variant: 'ghost', attrs: 'data-danger' })}</div>
  </div>`;

  bindAlertsCard(root);
  if (route().param === 'alerts') requestAnimationFrame(() => $('#alerts-card', root)?.scrollIntoView({ block: 'center' }));
  $('#public-leaderboards', root)?.addEventListener('change', (e) => {
    state.user.publicLeaderboards = e.target.checked;
    commit();
    memberCache.clear();
    remote(() => cloud.updateProfile({ public_leaderboards: e.target.checked }));
    toast(e.target.checked ? t('You appear on member leaderboards') : t('You no longer appear on member leaderboards'), { force: true });
  });
  $('#name', root).addEventListener('change', (e) => {
    state.user.name = e.target.value.trim().slice(0, 40) || 'You';
    commit();
    remote(() => cloud.updateProfile({ name: state.user.name }));
    renderView();
  });
  $('#country', root).addEventListener('change', (e) => {
    state.user.country = e.target.value;
    commit();
    remote(() => cloud.updateProfile({ country: state.user.country }));
    toast(t('You’re now on the {country} leaderboard', { country: countryName(e.target.value) }));
    renderView();
  });
  const form = $('#upload', root);
  if (form) {
    form.addEventListener('submit', onUpload);
    $('input[type=file]', form).addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      $('#upload-name').textContent = file?.name || 'JPG, PNG or HEIC, up to 30 MB';
      const preview = $('#upload-preview');
      if (preview.dataset.url) URL.revokeObjectURL(preview.dataset.url);
      if (file && /^image\//.test(file.type)) {
        preview.dataset.url = URL.createObjectURL(file);
        preview.src = preview.dataset.url;
        preview.hidden = false;
      } else preview.hidden = true;
      setUploadStatus('');
    });
    const syncIntent = () => {
      const intent = form.elements.namedItem('intent')?.value || 'sell';
      form.dataset.intent = intent;
      form.dataset.onrequest = intent === 'sell' && form.elements.namedItem('onrequest')?.checked ? '1' : '';
      $('#upload-submit', form).textContent = intent === 'auction' ? t('Publish and set up the auction') : COMMUNITY ? 'Publish to Abremi' : 'Publish work';
    };
    form.addEventListener('change', (e) => { if (e.target.name === 'intent' || e.target.name === 'onrequest') { syncIntent(); setUploadStatus(''); } });
    if (draft) {
      for (const [name, value] of draft.values) { const el = form.elements.namedItem(name); if (el && 'value' in el) el.value = value; }
      for (const [name, value] of draft.checked) { const el = form.querySelector(`input[name="${name}"][value="${value}"]`); if (el) el.checked = true; }
      if (draft.file) {
        try {
          const dt = new DataTransfer();
          dt.items.add(draft.file);
          const input = $('input[type=file]', form);
          input.files = dt.files;
          input.dispatchEvent(new Event('change'));
        } catch { /* older browsers: the photo has to be chosen again */ }
      }
    }
    syncIntent();
    // #profile/upload (the setup checklist, the Publish a work link): go straight to the upload form.
    // The address drops back to #profile, so the link works again and later redraws stay put.
    if (route().param === 'upload') {
      history.replaceState(history.state, '', `${location.pathname}${location.search}#profile`);
      requestAnimationFrame(() => form.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' }));
    }
  }
}

let uploading = false;

function studioHTML(myWorks, canAnalyze) {
  const where = COMMUNITY ? t('Published works are visible to everyone and enter the rankings and Art Battles straight away.') : t('Demo mode: your works are saved on this device only.');
  return `<section class="section section-tight" id="studio">
    ${SectionHeader({ eyebrow: 'Studio', title: 'Your work', action: COMMUNITY && me ? `<div class="studio-links"><a class="link-arrow" href="#studio">${Icon('chart', { size: 14 })} ${t('Analytics')}</a><a class="link-arrow" href="#inbox">${Icon('mail', { size: 14 })} ${t('Inbox')}</a><a class="link-arrow" href="#coach">${Icon('pen', { size: 14 })} ${t('Coach')}</a><button class="link-arrow" data-act="exhibitions-open">${Icon('check', { size: 14 })} ${t('Passport')}</button><button class="link-arrow" data-act="open-drop-form">${Icon('clock', { size: 14 })} ${t('Schedule a drop')}</button><button class="link-arrow" data-act="edit-artist-profile">${Icon('pen', { size: 14 })} ${t('Artist profile')}</button>${featureOn('artist_insights') ? `<button class="link-arrow" data-act="image-use-open">${Icon('pen', { size: 14 })} ${t('Image use')}</button>` : ''}${world.artistById[myArtistId()] ? `<a class="link-arrow" href="#artist/${encodeURIComponent(myArtistId())}">${t('Your page')} ${Icon('arrow', { size: 14 })}</a>` : ''}</div>` : '' })}
    <div class="profile-grid">
      <form id="upload" class="panel upload" novalidate>
        <label class="dropzone dropzone-sm">
          <input type="file" name="file" accept="image/*">
          <img id="upload-preview" class="upload-preview" alt="" hidden>
          ${Icon('plus', { size: 22 })}<b>${t('Choose a photo of your work')}</b><small id="upload-name">${t('JPG, PNG or HEIC, up to 30 MB')}</small>
        </label>
        <fieldset class="intent">
          <legend>${t('What would you like to do with it?')}</legend>
          <div class="intent-grid">${[
            ['sell', t('Sell it'), t('Set a price. Collectors can ask about it or make an offer.')],
            ...(COMMUNITY ? [['auction', t('Auction it'), t('Set a starting bid. You set up the auction right after publishing (test mode for now).')]] : []),
            ['show', t('Just show it'), t('No price. It still joins the rankings, battles and your page.')],
          ].map(([v, label, blurb]) => `<label class="role-card intent-card"><input type="radio" name="intent" value="${v}"${v === 'sell' ? ' checked' : ''}><b>${label}</b><small>${blurb}</small></label>`).join('')}</div>
        </fieldset>
        <label class="field"><span>${t('Title')}</span><input name="title" maxlength="60" autocomplete="off"></label>
        <div class="field-row upload-price">
          <label class="field"><span><i class="lbl-sell">${t('Price (USD)')}</i><i class="lbl-auction">${t('Starting bid (USD)')}</i></span><input name="price" type="number" inputmode="numeric" min="${PRICE_MIN}" step="10" placeholder="500"></label>
          ${COMMUNITY ? `<label class="check upload-onrequest"><input type="checkbox" name="onrequest" value="1"> ${t('Price on request (don’t show a price)')}</label>` : ''}
        </div>
        <div class="field-row">
          <label class="field"><span>${t('Medium')}</span><select name="category">${CATEGORIES.map((c) => `<option value="${c.id}">${esc(t(c.label))}</option>`).join('')}</select></label>
          <label class="field"><span>${t('Movement')}</span><select name="style">${STYLES.map((x) => `<option value="${esc(x)}">${esc(t(x))}</option>`).join('')}</select></label>
        </div>
        <div class="field-row">
          <label class="field"><span>${t('Year')}</span><input name="year" type="number" inputmode="numeric" min="1900" max="2100" value="${CURRENT_YEAR}"></label>
          ${COMMUNITY ? `<label class="field"><span>${t('Size (optional)')}</span><input name="dimensions" maxlength="60" placeholder="60 × 80 cm"></label>` : ''}
        </div>
        ${COMMUNITY ? `<label class="field"><span>${t('Description (optional)')}</span><textarea name="description" rows="3" maxlength="2000" placeholder="${t('The story behind the work.')}"></textarea></label>` : ''}
        ${nudityOn() ? nudityCheckHTML('nudity', false) : ''}
        ${postArtOn() ? ownWorkCheckHTML() : ''}
        <p class="upload-status" id="upload-status" role="status" aria-live="polite"></p>
        <button class="btn btn-primary btn-block" id="upload-submit">${COMMUNITY ? t('Publish to Abremi') : t('Publish work')}</button>
        <p class="fine">${where} ${t('Photos are resized and their hidden data (such as location) is removed before upload.')}</p>
        ${COMMUNITY ? `<button type="button" class="link-arrow batch-open" data-act="batch-open">${Icon('grid', { size: 14 })} ${t('Upload several works at once')}</button>` : ''}
      </form>
      <div class="panel">
        ${myWorks.length ? `<ol class="rank-list">${myWorks.map((w) => {
          const c = world.countsOf(w);
          const detail = canAnalyze ? ROLES.map((r) => `${r.label} ${c.likes[r.id] + c.saves[r.id]}`).join(' · ') : 'Who admired this · Pro';
          return `<li class="work-row"><button class="rank-row" data-act="artwork" data-id="${w.id}"><span class="rank-thumb">${ArtImage(w)}</span><span class="rank-text"><b>${esc(w.title)}</b><small>${detail}</small></span><span class="rank-score">${fmt(world.influence[w.id])}</span></button>
            ${IconButton('x', `Delete ${w.title}`, { act: 'delete-artwork', attrs: `data-id="${w.id}"` })}</li>`;
        }).join('')}</ol>` : EmptyState({ icon: 'grid', title: 'No works yet', body: 'Your published works appear here, with who admired them.' })}
      </div>
    </div>
  </section>`;
}

function setUploadStatus(text, kind = '') {
  const el = $('#upload-status');
  if (!el) return;
  el.textContent = text;
  el.dataset.kind = kind;
}

async function onUpload(e) {
  e.preventDefault();
  if (uploading) return;
  const form = e.target;
  const fd = new FormData(form);
  const file = fd.get('file');
  // Sell it: a listed price, or Price on request. Auction it: the price is the starting bid, and the
  // work is listed on request until the auction is set up. Just show it: no price, Not for sale.
  const intent = String(fd.get('intent') || 'sell');
  const onRequest = intent === 'sell' && fd.get('onrequest') === '1';
  const availability = intent === 'show' ? 'not_for_sale' : intent === 'auction' || onRequest ? 'on_request' : 'available';
  const meta = {
    title: String(fd.get('title') || '').trim(),
    category: fd.get('category'),
    style: fd.get('style'),
    price: intent === 'show' ? null : priceOrNull(fd.get('price')),
    year: Number(fd.get('year')) || CURRENT_YEAR,
  };
  if (!file || !file.size) return setUploadStatus(t('Choose a photo of your work first.'), 'error');
  if (postArtOn() && fd.get('ownwork') !== '1') return setUploadStatus(t('Tick the box to confirm you made this work yourself.'), 'error');
  if (intent === 'auction' && meta.price == null) return setUploadStatus(t('Set a starting bid for the auction.'), 'error');
  const errors = validateUpload({ ...meta, availability, fileType: file.type, fileSize: file.size });
  if (errors.length) return setUploadStatus(/^Set a price,/.test(errors[0]) ? t('Set a price, tick Price on request, or choose Just show it.') : t(errors[0]), 'error');
  if (COMMUNITY && !me) return openSignIn();

  uploading = true;
  const button = $('#upload-submit');
  button.disabled = true;
  let prepared;
  let auctionFor = null;
  try {
    setUploadStatus(t('Preparing your image…'));
    prepared = await prepareImage(file);
    const medium = categoryById[meta.category].medium;
    if (COMMUNITY) {
      setUploadStatus(t('Uploading…'));
      const published = await cloud.publishArtwork({ ...prepared, ...meta, medium });
      const extra = {
        description: String(fd.get('description') || '').trim(),
        dimensions: String(fd.get('dimensions') || '').trim(),
        availability,
      };
      // Published without a price, a work starts as Not for sale (0028); with one, as Available.
      const startsAs = meta.price == null ? 'not_for_sale' : 'available';
      if (published?.id && (extra.description || extra.dimensions || extra.availability !== startsAs)) {
        await cloud.updateArtwork(published.id, { ...meta, medium, ...extra }).catch(() => toast(t('Published, but the description could not be saved. Edit the work to add it.')));
      }
      if (published?.id && nudityOn() && fd.get('nudity') === '1') {
        await cloud.setNudity(published.id, true).catch(() => toast(t('Published, but the nudity mark could not be saved. Edit the work to add it.')));
        await loadNudity();
      }
      await refreshCommunity();
      toast(t('Published. Your work is live for everyone.'), { force: true });
      if (intent === 'auction' && published?.id) auctionFor = published.id;
    } else {
      // Demo mode keeps the work on this device, so keep it small enough for local storage.
      const image = await blobToDataURL(prepared.image.size < 900_000 ? prepared.image : prepared.thumb);
      const thumb = await blobToDataURL(prepared.thumb);
      state.uploads.push({
        id: `u${Date.now()}`,
        title: meta.title,
        artistId: 'me',
        category: meta.category,
        style: meta.style,
        medium,
        year: meta.year,
        price: meta.price,
        availability,
        quality: 0.5,
        palette: PALETTES[0],
        image,
        thumb,
        width: prepared.width,
        height: prepared.height,
        counts: { likes: emptyRoleCounts(), saves: emptyRoleCounts(), reviews: { count: 0, ratingSum: 0 } },
        elo: START_RATING,
        at: Date.now(),
        createdAt: Date.now(),
      });
      commit();
      toast('Published. Your work is now in the rankings and battles.', { force: true });
    }
    form.reset();
    renderView();
    // Auction it: go straight on to the auction, with the starting bid filled in.
    if (auctionFor) {
      auctionsState.sheetWork = auctionFor;
      openSheet(() => createAuctionSheet({ works: world.artworks.filter((w) => isMine(w) && forSale(w)).map((w) => ({ id: w.id, title: w.title })), workId: auctionFor }));
      const start = $('#auction-start');
      if (start) start.value = String(meta.price);
    }
  } catch (err) {
    const msg = err?.message || '';
    setUploadStatus(/decode|read|source/i.test(msg) ? 'That image could not be read. Try a JPG or PNG.' : /quota|storage is full/i.test(msg) ? 'This device is out of space for demo uploads.' : msg || 'Upload failed. Check your connection and try again.', 'error');
  } finally {
    uploading = false;
    if (prepared?.previewURL) URL.revokeObjectURL(prepared.previewURL);
    const b = $('#upload-submit');
    if (b) b.disabled = false;
  }
}

// ——— Upload several works at once ———
const batch = { items: [], defaults: { materials: '', dimensions: '', year: '', category: 'mixed', style: 'Expressionism', price: '' }, running: false, own: false };
const batchSheetHTML = () => {
  const v = lazyView('batch');
  return v ? v.batchSheet({ ...batch, categories: CATEGORIES, styles: STYLES, availability: AVAILABILITY, year: CURRENT_YEAR,
    ownWork: postArtOn() ? ownWorkCheckHTML('batch-own', batch.own, 'id="batch-own"') : '' }) : LoadingSkeleton({ cards: 2, variant: 'list' });
};
function batchReset() {
  for (const it of batch.items) URL.revokeObjectURL(it.preview);
  batch.items = [];
  batch.running = false;
}
function batchAddFiles(files) {
  const room = 20 - batch.items.filter((i) => i.status !== 'done').length;
  const images = [...files].filter((f) => /^image\//.test(f.type));
  if (images.length > room) toast(`Up to 20 at a time: added the first ${room}.`, { force: true });
  const d = batch.defaults;
  for (const file of images.slice(0, room)) {
    batch.items.push({ file, preview: URL.createObjectURL(file), title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/^IMG\s?\d+$/i, '').slice(0, 60),
      price: d.price, materials: d.materials, dimensions: d.dimensions, year: d.year || CURRENT_YEAR, category: d.category, style: d.style,
      availability: 'available', description: '', status: '', error: '' });
  }
  refreshSheet();
}
async function batchPublish() {
  if (batch.running) return;
  if (COMMUNITY && !me) return openSignIn();
  const todo = batch.items.filter((i) => i.status !== 'done');
  if (postArtOn() && !batch.own) { toast(t('Tick the box to confirm you made this work yourself.'), { force: true }); return; }
  let bad = 0;
  for (const it of todo) {
    const meta = { title: String(it.title || '').trim(), category: it.category, style: it.style, price: priceOrNull(it.price), year: Number(it.year) || CURRENT_YEAR };
    const errs = validateUpload({ ...meta, availability: it.availability || 'available', fileType: it.file.type, fileSize: it.file.size }).map((x) => t(x));
    it.error = errs[0] || '';
    if (errs.length) bad += 1;
  }
  if (bad) { refreshSheet(); toast(`Fix ${bad} work${bad === 1 ? '' : 's'} first (see the notes in red).`, { force: true }); return; }
  batch.running = true;
  let ok = 0;
  for (const it of todo) {
    it.status = 'uploading';
    refreshSheet();
    const meta = { title: String(it.title).trim(), category: it.category, style: it.style, price: priceOrNull(it.price), year: Number(it.year) || CURRENT_YEAR };
    const medium = String(it.materials || '').trim() || categoryById[meta.category].medium;
    try {
      const prepared = await prepareImage(it.file);
      const published = await cloud.publishArtwork({ ...prepared, ...meta, medium });
      if (prepared?.previewURL) URL.revokeObjectURL(prepared.previewURL);
      const extra = { description: String(it.description || '').trim(), dimensions: String(it.dimensions || '').trim(), availability: it.availability || 'available' };
      if (published?.id && (extra.description || extra.dimensions || extra.availability !== (meta.price == null ? 'not_for_sale' : 'available'))) {
        await cloud.updateArtwork(published.id, { ...meta, medium, ...extra }).catch(() => { it.error = 'Published, but the size or description could not be saved. Edit the work to add it.'; });
      }
      it.status = 'done';
      ok += 1;
    } catch (e) {
      it.status = '';
      const msg = e?.message || '';
      it.error = /Daily limit/i.test(msg) ? 'Daily limit reached (20 new works a day). Publish the rest tomorrow.' : /decode|read|source/i.test(msg) ? 'That image could not be read. Try a JPG or PNG.' : msg || 'Upload failed. Try again.';
      if (/Daily limit/i.test(msg)) break;
    }
  }
  batch.running = false;
  if (ok) await refreshCommunity().catch(() => {});
  refreshSheet();
  toast(ok ? `Published ${ok} work${ok === 1 ? '' : 's'}.` : 'Nothing was published. See the notes in red.', { force: true });
}

async function deleteArtwork(id) {
  const w = world.artworkById[id];
  if (!w || !isMine(w)) return;
  if (!confirm(`Delete “${w.title}”? Its admirations, treasures and battle rating go with it.`)) return;
  try {
    if (COMMUNITY) {
      await cloud.deleteArtwork(id);
      await refreshCommunity();
    } else {
      state.uploads = state.uploads.filter((u) => u.id !== id);
      delete state.deltas[id];
      delete state.interactions[id];
      delete state.elo[id];
      commit();
    }
    if (sheetRenderer) closeSheet();
    toast(`Deleted “${w.title}”`, { force: true });
    renderView();
  } catch (e) {
    toast(e?.message || 'Could not delete that work.', { force: true });
  }
}

function aboutSheet() {
  return aboutHTML({ roles: ROLES, community: COMMUNITY });
}

// ——— Search ———
function openSearch() {
  const s = $('#search');
  lastFocus = document.activeElement;
  $('#search-body').innerHTML = `<div class="search-top">${SearchBar()}<button type="button" class="search-cancel" data-act="close-search">${t('Cancel')}</button></div><div id="search-results" class="search-results">${searchResultsHTML('')}</div>`;
  s.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => { s.classList.add('open'); $('#search-input').focus(); });
  $('#search-input').addEventListener('input', (e) => { $('#search-results').innerHTML = searchResultsHTML(e.target.value); searchMembersFor(e.target.value); });
}

// Members in Search (switch member_messages, 0048): signed-in members find public member pages by name.
const memberSearch = { timer: 0, seq: 0 };
const memberSearchOn = () => Boolean(me && cloud?.searchMembers && featureOn('member_messages') && featureOn('member_pages'));
function searchMembersFor(q) {
  clearTimeout(memberSearch.timer);
  const query = String(q || '').trim();
  if (!memberSearchOn() || query.length < 2) return;
  const results = $('#search-results');
  results?.insertAdjacentHTML('afterbegin', `<div id="search-members">${memberResultsHTML(null, memberCtx())}</div>`);
  const seq = ++memberSearch.seq;
  memberSearch.timer = setTimeout(async () => {
    const list = await cloud.searchMembers(query).catch(() => []);
    if (seq !== memberSearch.seq) return;
    const box = $('#search-members');
    if (!box) return;
    box.innerHTML = memberResultsHTML(list, memberCtx());
    if (list.length) $('#search-results .empty-state')?.remove();
  }, 250);
}

function closeSearch() {
  const s = $('#search');
  if (s.hidden) return;
  s.classList.remove('open');
  if (!sheetRenderer) document.body.classList.remove('modal-open');
  setTimeout(() => { if (!s.classList.contains('open')) s.hidden = true; }, 200);
}

function searchResultsHTML(q) {
  const query = q.trim().toLowerCase();
  if (!query) {
    return `<p class="eyebrow">${t('Browse movements')}</p><div class="chip-row chip-row-wrap">${STYLES.map((s) => `<button class="chip" data-act="search-term" data-v="${esc(s)}">${esc(t(s))}</button>`).join('')}<a class="chip" href="#movements">${t('All movements')} ${Icon('arrow', { size: 12 })}</a></div>
      <p class="eyebrow">${t('Mediums')}</p><div class="chip-row chip-row-wrap">${CATEGORIES.map((c) => `<button class="chip" data-act="search-term" data-v="${esc(c.label)}">${esc(t(c.label))}</button>`).join('')}</div>`;
  }
  const hit = (s) => String(s).toLowerCase().includes(query);
  const works = world.topArtworks().map((r) => r.item).filter((w) => hit(w.title) || hit(w.style) || hit(w.medium) || hit(categoryById[w.category].label) || hit(artistOf(w).name)).slice(0, 8);
  const artists = membersFirst(world.topArtists().map((r) => r.item).filter((a) => hit(a.name) || hit(countryName(a.country)))).slice(0, 6);
  if (!works.length && !artists.length) return EmptyState({ icon: 'search', title: t('No results for “{q}”', { q: q.trim() }), body: 'Try a movement, medium, artist or country.' });
  return `${artists.length ? `<p class="eyebrow">${t('Artists')}</p><ol class="rank-list">${artists.map((a) => `<li><button class="rank-row" data-act="search-open" data-kind="artist" data-id="${a.id}">${Avatar(a, 'md')}<span class="rank-text"><b>${esc(a.name)}</b><small>${esc(countryName(a.country))}</small></span>${Icon('arrow', { size: 16 })}</button></li>`).join('')}</ol>` : ''}
    ${works.length ? `<p class="eyebrow">${t('Works')}</p><ol class="rank-list">${works.map((w) => `<li><button class="rank-row" data-act="search-open" data-kind="artwork" data-id="${w.id}"><span class="rank-thumb">${ArtImage(w)}</span><span class="rank-text"><b>${esc(w.title)}</b><small>${esc(artistOf(w).name)} · ${esc(t(w.style))}</small></span>${Icon('arrow', { size: 16 })}</button></li>`).join('')}</ol>` : ''}`;
}

// ——— Alert settings (which groups of alerts you get; stored on the server) ———
let alertPrefs = null;
let alertPrefsLoading = false;
const ALERT_OPTIONS = [
  ['new_work', 'New work from artists you follow', 'New works and scheduled drops. Several works at once arrive as one alert.'],
  ['auctions', 'Auctions', 'A work you treasured goes up for auction, or an auction you bid on ends within the hour.'],
  ['saved_works', 'Works you treasured', 'Price and availability changes.'],
  ['social', 'Comments', 'Comments on your posts and works.'],
  ['weekly_email', 'Weekly email', 'A Sunday summary of new work, auctions and treasured works, sent to your sign-in email. Off unless you turn it on. Every email has an unsubscribe link.'],
  ['instant_email', 'Instant email (Pro and Elite)', 'Drops from artists you follow and price changes on works you treasured, emailed as they happen. Off unless you turn it on. Every email has an unsubscribe link.'],
];
function alertsCardHTML() {
  if (!COMMUNITY || !me || !cloud?.alertSettings) return '';
  if (!alertPrefs && !alertPrefsLoading) {
    alertPrefsLoading = true;
    cloud.alertSettings().then((p) => { alertPrefs = p; }).catch(() => {}).finally(() => {
      alertPrefsLoading = false;
      const card = $('#alerts-card');
      if (card && alertPrefs) { card.outerHTML = alertsCardHTML(); bindAlertsCard(document); }
    });
  }
  return `<section class="panel alerts-card" id="alerts-card">
    <p class="eyebrow">${t('Alerts')}</p>
    <h3 class="sub-head">${t('Choose what you’re told about')}</h3>
    <div class="alert-options">${ALERT_OPTIONS.filter(([k]) => (k !== 'weekly_email' || alertPrefs?.weekly_email_available) && (k !== 'instant_email' || alertPrefs?.instant_email_available)).map(([k, label, note]) => [k, label, k === 'new_work' && featureOn('follow_news') ? t('New works, scheduled drops, and when they climb into the top 10, 25 or 100. Several works at once arrive as one alert.') : note]).map(([k, label, note]) => `<label class="check alert-option"><input type="checkbox" data-alert="${k}" ${!alertPrefs ? 'disabled' : alertPrefs[k] ? 'checked' : ''}>
      <span><b>${t(label)}</b><small>${t(note)}</small></span></label>`).join('')}</div>
    ${pushOffered() ? `<label class="check alert-option"><input type="checkbox" data-push ${pushToken() ? 'checked' : ''}>
      <span><b>${t('Push notifications on this iPhone')}</b><small>${t('Your alerts also appear on the lock screen. Tap one to open it here.')}</small></span></label>` : ''}
    <p class="fine">${t('Messages, orders, sales and plan updates are always sent. Alerts appear under the bell.')}</p>
  </section>`;
}
// ——— Push notifications in the iPhone app (0045, switch push_notifications) ———
const pushOffered = () => Boolean(me && cloud?.registerPushDevice && featureOn('push_notifications') && pushAvailable());
let pushRefreshed = false;
/** Once per visit: tell the server this phone still wants pushes (iOS can change the token). */
async function refreshPush() {
  if (pushRefreshed || !pushOffered() || !pushToken()) return;
  pushRefreshed = true;
  try { await cloud.registerPushDevice(await enablePush()); } catch { /* try again next visit */ }
}
async function stopPushHere() {
  const token = await disablePush().catch(() => '');
  if (token) await cloud?.unregisterPushDevice?.(token).catch(() => {});
}
function bindAlertsCard(root) {
  const push = root.querySelector('#alerts-card input[data-push]');
  push?.addEventListener('change', async () => {
    const on = push.checked;
    push.disabled = true;
    try {
      if (on) { await cloud.registerPushDevice(await enablePush()); toast(t('Push notifications are on for this iPhone'), { force: true }); }
      else { await stopPushHere(); toast(t('Push notifications are off for this iPhone'), { force: true }); }
    } catch (e) {
      push.checked = !on;
      if (on) await disablePush().catch(() => {});
      toast(e?.denied ? t('Notifications are off for Abremi in iPhone Settings. Turn them on there, then try again.') : t('Couldn’t turn on notifications. Try again.'), { force: true });
    } finally { push.disabled = false; }
  });
  for (const box of root.querySelectorAll('#alerts-card input[data-alert]')) {
    box.addEventListener('change', async () => {
      const k = box.dataset.alert;
      const on = box.checked;
      box.disabled = true;
      try {
        alertPrefs = await cloud.setAlertSettings({ [k]: on });
        toast(t('Alert settings saved'), { force: true });
      } catch (e) {
        box.checked = !on;
        if (e?.planRequired) showPlanWall(e.planRequired); // 0037: instant email needs Pro or Elite
        else toast(e.message || t('Couldn’t save. Try again.'), { force: true });
      } finally { box.disabled = false; }
    });
  }
}

// ——— Notifications (derived from your own activity; nothing invented) ———
let serverNotifications = [];
// Follows create news (switch follow_news, 0050): today's rank milestones are sent once a day by the
// server; the first member to open the app that day starts it where the server has no scheduler.
let rankNewsAsked = '';
async function maybeRankNews() {
  const today = new Date().toISOString().slice(0, 10);
  if (!me || !featuresKnown || !featureOn('follow_news') || !cloud?.notifyRankMoves || rankNewsAsked === today) return;
  rankNewsAsked = today;
  const sent = await cloud.notifyRankMoves().catch(() => 0);
  if (sent > 0) await loadNotifications();
}
async function loadNotifications() {
  if (!cloud?.notifications || !me) return;
  maybeRankNews();
  try {
    serverNotifications = await cloud.notifications();
    updateNotificationDot();
    refreshPush();
    if (!$('#notifications').hidden) renderNotifications(); // arrived while the list is open
  } catch { /* older database */ }
}
function notifications() {
  const items = serverNotifications.map((n) => ({ at: Date.parse(n.created_at) || 0, text: esc(n.title), act: 'open-link', id: n.link || '' }));
  for (const a of state.applications || []) {
    if (a.status !== 'approved' && a.status !== 'declined') continue;
    const label = a.role === 'critic' ? 'Critic' : 'Collector';
    items.push({ at: Date.parse(a.decided_at) || 0, text: a.status === 'approved' ? `Your <b>${label}</b> application was approved` : `Your <b>${label}</b> application was declined${a.decision_note ? `: ${esc(a.decision_note)}` : ''}`, act: 'goto-profile', id: a.role });
  }
  // Today's Daily Masterpiece, revealed at local midnight.
  const mp = todaysMasterpiece()?.artwork;
  if (mp) {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    items.push({ at: midnight.getTime(), text: `Today’s Daily Masterpiece: <b>${esc(mp.title)}</b>`, act: 'artwork', id: mp.id });
  }
  const prev = state.snapshot?.prev?.artist;
  const hourAt = (state.snapshot?.hour || hourKey()) * 3_600_000;
  for (const id of Object.keys(state.follows)) {
    const a = world.artistById[id];
    const cur = world.globalArtistRanks[id];
    const before = prev?.[id];
    if (a && before && cur && before !== cur) items.push({ at: hourAt, text: `<b>${esc(a.name)}</b> moved ${before > cur ? 'up' : 'down'} to No. ${cur} worldwide`, act: 'artist', id });
  }
  for (const p of state.purchases) { const w = world.artworkById[p.artworkId]; if (w) items.push({ at: p.at, text: `You acquired <b>${esc(w.title)}</b>`, act: 'artwork', id: w.id }); }
  for (const r of state.reviews) { const w = world.artworkById[r.artworkId]; if (w) items.push({ at: r.at, text: `Your ${r.rating}★ review of <b>${esc(w.title)}</b> is live`, act: 'artwork', id: w.id }); }
  for (const m of state.messages) { const a = world.artistById[m.artistId]; if (a) items.push({ at: m.at, text: `${m.text === '[sponsorship request]' ? 'Sponsorship request' : 'Inquiry'} sent to <b>${esc(a.name)}</b>`, act: 'artist', id: a.id }); }
  for (const u of state.uploads) { const w = world.artworkById[u.id]; if (w) items.push({ at: u.at || 0, text: `<b>${esc(w.title)}</b> is live in the rankings`, act: 'artwork', id: w.id }); }
  return items.sort((x, y) => y.at - x.at).slice(0, 12);
}

function updateNotificationDot() {
  $('#notif-dot').hidden = !notifications().some((n) => n.at > (state.notifSeenAt || 0));
}

function renderNotifications() {
  const items = notifications();
  $('#notifications').innerHTML = `<p class="popover-title">${t('Notifications')}</p>${items.length
    ? items.map((n) => `<button class="notif" role="menuitem" data-act="${n.act}" data-id="${n.id}"><span>${n.text}</span><small>${new Date(n.at).toLocaleString(locale(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></button>`).join('')
    : `<div class="popover-empty">${Icon('bell', { size: 22 })}<p>${t('Follow artists, review, or acquire a work. Updates appear here.')}</p></div>`}${COMMUNITY && me && cloud?.alertSettings ? `<a class="popover-foot link-arrow" href="#profile/alerts">${t('Alert settings')} ${Icon('arrow', { size: 14 })}</a>` : ''}`;
}

function togglePopover(id, btn) {
  const pop = $(`#${id}`);
  const open = pop.hidden;
  closePopovers();
  if (!open) return;
  if (id === 'notifications') {
    renderNotifications();
    state.notifSeenAt = Date.now();
    saveState(state);
    if (serverNotifications.some((n) => !n.read_at)) cloud?.markNotificationsRead?.().catch(() => {});
    $('#notif-dot').hidden = true;
  }
  pop.hidden = false;
  btn.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => pop.classList.add('open'));
}

function closePopovers() {
  $$('.popover').forEach((p) => { p.classList.remove('open'); p.hidden = true; });
  $$('[aria-haspopup]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
}

// ——— Critic & Collector applications ———
const ROLE_GUIDE = {
  critic: {
    label: 'Critic',
    lookFor: ['Published criticism, reviews or essays about art', 'Curatorial, editorial or teaching experience', 'A portfolio or byline we can check'],
    prompt: 'Where has your writing about art appeared? What do you cover, and for how long?',
  },
  collector: {
    label: 'Collector',
    lookFor: ['A collection you have built over time', 'Acquisitions from galleries, fairs, auctions or artists', 'Anything that lets us verify it: a collection site, press or gallery references'],
    prompt: 'What do you collect, and how did you build your collection?',
  },
};

const latestApplication = (role) => (state.applications || []).find((a) => a.role === role);

function roleStatusLabel(role) {
  const app = latestApplication(role);
  if (app?.status === 'pending') return '<span class="role-lock is-pending">Application pending</span>';
  if (app?.status === 'declined') return '<span class="role-lock is-declined">Declined · apply again</span>';
  return '<span class="role-lock">Apply for verification</span>';
}

function applySheet(role) {
  const g = ROLE_GUIDE[role];
  const app = latestApplication(role);
  if (app?.status === 'pending') {
    return `<div class="auth"><p class="eyebrow">${g.label} application</p><h2 class="display-md" id="modal-title">Under review</h2>
      <p class="muted">Sent ${new Date(app.created_at).toLocaleDateString([], { month: 'long', day: 'numeric' })}. You will see the decision here and in your notifications.</p>
      <div class="detail-actions">${PremiumButton('Withdraw application', { act: 'withdraw-application', variant: 'ghost', attrs: `data-id="${app.id}"` })}</div></div>`;
  }
  return `<form class="auth apply-form" id="apply-form" novalidate>
    <p class="eyebrow">Apply for verification</p>
    <h2 class="display-md" id="modal-title">Become a ${g.label}</h2>
    <p class="muted">${g.label}s’ votes count ×${ROLE_WEIGHTS[role]}, so every application is reviewed by a person.</p>
    ${app?.status === 'declined' ? `<p class="apply-declined"><b>Your last application was declined.</b>${app.decision_note ? ` ${esc(app.decision_note)}` : ''}</p>` : ''}
    <div class="apply-guide"><small>What we look for</small><ul>${g.lookFor.map((x) => `<li>${Icon('check', { size: 14 })}${esc(x)}</li>`).join('')}</ul></div>
    <label class="field"><span>${esc(g.prompt)}</span><textarea id="apply-statement" rows="6" maxlength="1500" placeholder="40 characters or more"></textarea><small class="char-count" id="apply-count">0 / 1500</small></label>
    <label class="field"><span>Links (optional, one per line, up to 5)</span><textarea id="apply-links" rows="3" placeholder="https://"></textarea></label>
    <label class="check"><input type="checkbox" id="apply-honest"> Everything here is accurate, and I won’t use the role to manipulate rankings.</label>
    <p class="form-error" id="apply-error" role="alert" hidden></p>
    <div class="detail-actions">${PremiumButton('Send application', { act: 'apply-role', attrs: `data-v="${role}"` })}</div>
    <p class="fine">Reviewers see your application, your display name, email and your activity on Abremi. You can apply three times every 30 days.</p>
  </form>`;
}

async function sendApplication(role) {
  const statement = ($('#apply-statement')?.value || '').trim();
  const links = ($('#apply-links')?.value || '').split(/\s+/).map((l) => l.trim()).filter(Boolean);
  const error = (msg) => { const e = $('#apply-error'); e.textContent = msg; e.hidden = false; };
  if (statement.length < 40) return error('Tell us a little more: at least 40 characters.');
  if (links.length > 5) return error('Add at most five links.');
  if (links.some((l) => !/^https:\/\/\S{4,}$/.test(l))) return error('Links must start with https://');
  if (!$('#apply-honest')?.checked) return error('Please confirm that everything is accurate.');
  try {
    await cloud.applyForRole(role, statement, links);
    state.applications = await cloud.myApplications();
    commit();
    closeSheet();
    toast(`Application sent. We’ll review it and let you know here.`, { force: true, duration: 4000 });
    renderView();
  } catch (e) {
    error(e?.message || 'Could not send your application. Try again.');
  }
}

// ——— Admin: review applications (only reachable when the server says you are an admin) ———
let adminData = null;
async function loadAdmin() {
  try {
    const [queue, verified, flags, audit, , reports, exQueue, oppQueue, galleries, holders, invites, feedback, errors, guideStats, disputes] = await Promise.all([
      cloud.adminQueue(), cloud.verifiedMembers(),
      cloud.integrityQueue ? cloud.integrityQueue().catch(() => []) : [],
      cloud.auditLog ? cloud.auditLog().catch(() => []) : [],
      loadArena(true),
      cloud.inquiryReports ? cloud.inquiryReports().catch(() => []) : [],
      cloud.exhibitionQueue ? cloud.exhibitionQueue().catch(() => []) : [],
      cloud.opportunityQueue ? cloud.opportunityQueue().catch(() => []) : [],
      cloud.galleryQueue ? cloud.galleryQueue().catch(() => []) : [],
      cloud.planHolders ? cloud.planHolders().catch(() => []) : [],
      cloud.invites ? cloud.invites().catch(() => null) : null,
      cloud.feedbackQueue ? cloud.feedbackQueue().catch(() => []) : [],
      cloud.clientErrors ? cloud.clientErrors(7).catch(() => []) : [],
      cloud.guideMetrics ? cloud.guideMetrics(30).catch(() => null) : null,
      cloud.disputes ? cloud.disputes().catch(() => []) : [],
    ]);
    const features = cloud.adminFeatureFlags ? await cloud.adminFeatureFlags().catch(() => []) : null;
    const contentReports = cloud.contentReports ? await cloud.contentReports().catch(() => []) : [];
    const workReports = cloud.workReports ? await cloud.workReports().catch(() => []) : []; // 0034; empty until the migration runs
    const chatReports = cloud.adminMemberThreadReports ? await cloud.adminMemberThreadReports().catch(() => []) : []; // 0048; empty until the migration runs
    moves.admin = cloud.adminMovements ? await cloud.adminMovements().catch(() => []) : [];
    adminData = { features, queue, verified, flags, audit, reports, exQueue, oppQueue, galleries, holders, invites, feedback, errors, guide: guideStats, disputes, contentReports, workReports, chatReports, at: Date.now() };
  } catch (e) {
    adminData = { error: e?.message || 'Could not load applications.' };
  }
  if (currentView() === 'admin') renderView();
}

function renderAdmin(root) {
  if (!COMMUNITY || !me || !isAdmin) {
    root.innerHTML = `<div class="shell">${EmptyState({ icon: 'lock', title: 'Moderators only', body: 'This page is for Abremi moderators.', action: '<a class="btn btn-secondary" href="#home"><span>Back home</span></a>' })}</div>`;
    return;
  }
  if (adminData?.at && Date.now() - adminData.at > 15_000 && !adminData.refreshing) { adminData.refreshing = true; setTimeout(loadAdmin, 0); } // coming back: refresh in place
  if (!adminData) { setTimeout(loadAdmin, 0); root.innerHTML = `<div class="shell"><header class="page-head"><h1 class="display-lg">Applications</h1></header>${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`; return; }
  if (adminData.error) { root.innerHTML = `<div class="shell">${EmptyState({ title: 'Could not load applications', body: adminData.error, action: PremiumButton('Try again', { act: 'admin-reload', variant: 'secondary' }) })}</div>`; return; }
  const running = (arena.list || []).filter((c) => ['upcoming', 'entries', 'voting'].includes(c.phase));
  const competitionSection = `<section class="section section-tight" id="admin-competitions">${SectionHeader({ eyebrow: 'Artist Arena', title: 'Create a competition' })}
      ${createCompetitionForm(arena.adminKind)}
      ${running.length ? `<h3 class="sub-head">Running now</h3><div class="competition-list">${running.map((c) => `<div class="admin-competition">${competitionCard(c, { cover: coverThumb })}${PremiumButton('Cancel', { act: 'cancel-competition', variant: 'ghost', attrs: `data-v="${c.id}" data-danger` })}</div>`).join('')}</div>` : ''}
    </section>`;
  const v = lazyPage(root, 'admin');
  if (!v) return;
  const contentSection = `<section class="section section-tight" id="admin-posts">${SectionHeader({ eyebrow: 'Community', title: 'Reported posts and comments' })}
      ${contentReportsHTML(adminData.contentReports, { image: storageImage })}</section>
    ${featureOn('work_reports') || adminData.workReports?.length ? `<section class="section section-tight" id="admin-work-reports">${SectionHeader({ eyebrow: 'Moderation', title: 'Reported works and artist pages' })}
      ${workReportsHTML(adminData.workReports, { image: storageImage })}</section>` : ''}
    ${featureOn('member_messages') || adminData.chatReports?.length ? `<section class="section section-tight" id="admin-chat-reports">${SectionHeader({ eyebrow: 'Moderation', title: 'Reported member conversations' })}
      ${adminData.chatReports?.length ? adminData.chatReports.map((r) => `<article class="panel admin-chat-report">
        <p><b>${esc((r.members || []).join(' · '))}</b> <small class="muted">reported by ${esc(r.reporter || 'a member')}</small></p>
        <p class="muted">“${esc(r.reason)}”</p>
        <ol class="messages">${(r.messages || []).map((m) => `<li class="message"><p><b>${esc(m.from || '')}:</b> ${esc(m.body)}</p></li>`).join('')}</ol>
        <div class="detail-actions">${PremiumButton('Dismiss', { act: 'chat-report-resolve', variant: 'ghost', attrs: `data-id="${esc(r.id)}" data-v="dismissed"` })}
          ${PremiumButton('Mark handled', { act: 'chat-report-resolve', variant: 'secondary', attrs: `data-id="${esc(r.id)}" data-v="actioned"` })}</div>
        <p class="fine">To stop someone, block them or remove their account in Supabase. Only reported conversations are visible here.</p></article>`).join('') : '<p class="muted">No reported conversations.</p>'}</section>` : ''}
    <section class="section section-tight" id="admin-movements">${SectionHeader({ eyebrow: 'Movement pages', title: 'Movements' })}
      <p class="muted">Founded movements get a public page at abremi.app/movement/… once published. Write the description yourselves; artists then tag their own works.</p>
      ${adminMovementsHTML(moves.admin, { edit: moves.edit, error: moves.error })}</section>
    ${showsAdminSection()}
    ${featOn() ? (loadFeatQueue(), `<section class="section section-tight" id="admin-featured">${SectionHeader({ eyebrow: 'Founding artists', title: 'Applications to be featured' })}
      <p class="muted">Approving makes the artist a Founding artist (badge and Artists page). It never changes rankings. Declining lets them apply again in 30 days.</p>
      ${featuredQueueHTML(feat.queue, { error: feat.queueError })}</section>`) : ''}`;
  keepFields(root, () => { root.innerHTML = v.adminPage(adminData, { roleLabel: (r) => ROLE_GUIDE[r]?.label || r, competitionSection, contentSection, planSearch: member.planSearch }); });
}

// ——— Install as an app ———
const installCard = () => installCardHTML(pwa?.status());
const iosInstallSheet = () => iosInstallHTML(location.host);

// ——— Accounts & community sync ———
/** Redraws the open sheet. Text someone is typing (an email, a message) survives the redraw. */
function refreshSheet() {
  if (!sheetRenderer) return;
  const body = $('#sheet-body');
  const fields = 'input[id]:not([type=file]):not([type=checkbox]):not([type=radio]), textarea[id], select[id]';
  const typed = [...body.querySelectorAll(fields)].map((el) => [el.id, /** @type {HTMLInputElement} */ (el).value]).filter(([, v]) => v);
  const focused = body.contains(document.activeElement) ? document.activeElement?.id : '';
  body.innerHTML = sheetRenderer();
  for (const [id, value] of typed) {
    const el = /** @type {HTMLInputElement | null} */ (body.querySelector(`#${CSS.escape(id)}`));
    if (el && !el.value) el.value = value;
  }
  if (focused) /** @type {HTMLElement | null} */ (body.querySelector(`#${CSS.escape(focused)}`))?.focus({ preventScroll: true });
}

function openSignIn() {
  if (!COMMUNITY) return;
  if (!cloud) return toast('Connecting to Abremi… try again in a moment.');
  if (me) { location.hash = 'profile'; return; }
  Object.assign(auth, { error: '', busy: false });
  if (auth.stage !== 'sent' && auth.stage !== 'link') auth.stage = 'email';
  openSheet(signInSheet);
}

function signInSheet() {
  const local = Object.values(state.interactions).filter((k) => k === 'like' || k === 'super').length;
  return signInHTML({ auth, standalone: Boolean(pwa?.status().standalone) || isNativeApp(), local, inviteRequired: Boolean(member.flags?.invite_required), passwordSignIn: featureOn('review_sign_in') });
}

async function sendLink() {
  const email = ($('#auth-email')?.value || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    Object.assign(auth, { error: 'Enter a valid email address.' });
    return refreshSheet();
  }
  const invite = ($('#auth-invite')?.value || '').trim().toUpperCase();
  Object.assign(auth, { email, invite, busy: true, error: '' });
  refreshSheet();
  try {
    if (invite && cloud.checkInvite && !(await cloud.checkInvite(invite))) throw new Error('That invite code isn’t valid. Check it, or ask for a new one.');
    await cloud.sendLink(email, invite);
    Object.assign(auth, { stage: 'sent', busy: false });
  } catch (e) {
    Object.assign(auth, { busy: false, error: /rate|seconds/i.test(e?.message || '') ? 'Too many emails requested. Wait a minute, then try again.' : e?.message || 'Could not send the email. Try again.' });
  }
  refreshSheet();
}

/** abremi.app/#signin?t=… (the email's button). Taken from the address before anything else runs, so it is never shown or shared. */
function takeSignInLink() {
  const [name, query = ''] = location.hash.slice(1).split('?');
  if (name !== 'signin') return;
  const hash = new URLSearchParams(query).get('t') || '';
  history.replaceState(history.state, '', `${location.pathname}${location.search}#home`);
  if (/^[A-Za-z0-9_-]{10,200}$/.test(hash)) Object.assign(auth, { stage: 'link', tokenHash: hash, error: '', busy: false });
}

async function confirmLink() {
  if (!auth.tokenHash || auth.busy) return;
  Object.assign(auth, { busy: true, error: '' });
  refreshSheet();
  try {
    const user = await cloud.verifyLink(auth.tokenHash);
    auth.tokenHash = '';
    await signedIn(user);
  } catch {
    Object.assign(auth, { stage: 'email', tokenHash: '', busy: false, error: 'That sign-in link has expired. Request a new one.' });
    refreshSheet();
  }
}

async function verifyCode() {
  const code = ($('#auth-code')?.value || '').replace(/\s/g, '');
  if (!/^\d{6,10}$/.test(code)) {
    Object.assign(auth, { error: 'Enter the code from the email.' });
    return refreshSheet();
  }
  Object.assign(auth, { busy: true, error: '' });
  refreshSheet();
  try {
    const user = await cloud.verifyCode(auth.email, code);
    await signedIn(user);
  } catch (e) {
    Object.assign(auth, { busy: false, error: /expired|invalid/i.test(e?.message || '') ? 'That code is invalid or has expired.' : e?.message || 'Could not verify the code.' });
    refreshSheet();
  }
}

/** 0043: the App Store review account (switch review_sign_in). Members use the emailed code. */
async function passwordSignIn() {
  if (!featureOn('review_sign_in') || !cloud?.signInWithPassword) return;
  const email = ($('#auth-pw-email')?.value || '').trim();
  const password = $('#auth-password')?.value || '';
  if (!/^\S+@\S+\.\S+$/.test(email) || !password) {
    Object.assign(auth, { email, error: t('Enter your email and password.') });
    return refreshSheet();
  }
  Object.assign(auth, { email, busy: true, error: '' });
  refreshSheet();
  try {
    const user = await cloud.signInWithPassword(email, password);
    await signedIn(user);
  } catch (e) {
    const msg = e?.message || '';
    Object.assign(auth, { busy: false, error: /incorrect/i.test(msg) ? t('Email or password is incorrect.') : msg || t('Could not sign in.') });
    refreshSheet();
  }
}

async function signedIn(user) {
  if (!user || me?.id === user.id) return;
  me = user;
  memberCache.clear();
  Object.assign(auth, { stage: 'email', busy: false, error: '' });
  closeSheet();
  try {
    const imported = await syncAccount({ importGuest: true });
    const moved = movedCollections ? ` ${movedCollections} collection${movedCollections === 1 ? '' : 's'} moved to your account.` : '';
    movedCollections = 0;
    toast(imported ? `Welcome. ${imported} item${imported === 1 ? '' : 's'} from this device added to your account.${moved}` : `Welcome to Abremi. Your votes now count.${moved}`, { force: true, duration: 3500 });
  } catch {
    toast('Signed in, but your account could not be loaded. Reload to try again.', { force: true });
  }
  await Promise.all([loadMembership().catch(() => {}), loadLoop(), featureOn('account_safety') ? loadBlocked() : null]);
  await Promise.all([loadSales(), loadNudity()]);
  renderView();
  await afterSignInIntent();
  maybeProfileSetup();
  maybeWelcome();
}

async function signOut() {
  await stopPushHere(); // this phone stops getting the account's alerts
  try { await cloud.signOut(); } catch { /* already signed out */ }
  signedOut();
  toast('Signed out', { force: true });
}

function signedOut() {
  me = null;
  memberCache.clear(); // leaderboards fetched while signed in include your private standing
  isAdmin = false;
  shows.list = null; shows.edit = null; shows.ids = [];
  adminData = null;
  state.applications = [];
  state.collections = (state.collections || []).filter((c) => !c.server); // account collections stay with the account
  sharedCollections.clear();
  serverAchievements.earned = [];
  serverNotifications = [];
  alertPrefs = null;
  Object.assign(radar, { list: null, scheduled: [] });
  Object.assign(careers, { usage: null, exhibitions: null });
  Object.assign(member, { mine: undefined, gallery: undefined, busy: '', planSearch: { query: '', results: null } });
  Object.assign(guide, { threads: { visitor: [], artist: [], collector: [] }, usage: null, prefs: null, error: null, loaded: false, view: 'chat' });
  Object.assign(loop, { watches: new Set(), interests: null, swipes: 0, loaded: false, buying: new Set() });
  Object.assign(sales, { payout: null, orders: null, busy: '' });
  Object.assign(safety, { blocked: null, list: null, listError: '', target: null, error: '', busy: false });
  forgetSocial();
  idx.badge = undefined;
  careers.coach.result = null;
  threads.clear();
  Object.assign(studio, { data: undefined, reports: null, at: 0 });
  Object.assign(state, { interactions: {}, interactionRoles: {}, follows: {}, reviews: [], account: null });
  state.user = { ...state.user, role: 'fan', name: 'You' };
  commit();
  renderView();
}

/** Load the member's profile and own rows; optionally add what they did as a guest first. */
async function syncAccount({ importGuest = false } = {}) {
  const loadStarted = profileWrites.mark();
  const profile = await cloud.profile();
  let mine = await cloud.mine();
  let imported = 0;
  if (importGuest) {
    const extra = guestContributions(state, mine, {
      artworkIds: new Set([...worldSeed.artworks, ...(state.community?.artworks || [])].map((w) => w.id)),
      artistIds: new Set([...worldSeed.artists, ...(state.community?.artists || [])].map((a) => a.id)),
    });
    imported = extra.reactions.filter((r) => r.kind !== 'pass').length + extra.follows.length;
    if (extra.reactions.length || extra.follows.length) {
      await cloud.importGuest(extra);
      mine = await cloud.mine();
    }
  }
  Object.assign(state, mineToState(mine));
  const roleBefore = state.account?.id === me.id ? state.user.role : null;
  // Fields the member changed while this load was running keep their new value.
  const fresh = (f) => profileWrites.fresh(f, loadStarted);
  state.user = {
    ...state.user,
    ...(fresh('name') ? { name: profile.name } : {}),
    ...(fresh('country') ? { country: profile.country } : {}),
    ...(fresh('role') ? { role: profile.role } : {}),
    ...(fresh('public_leaderboards') ? { publicLeaderboards: profile.public_leaderboards !== false } : {}),
  };
  memberCache.clear();
  // Critic & Collector applications (older databases without the feature simply return none).
  await syncCollections();
  await Promise.all([loadAchievements(), loadNotifications(), loadInbox()]);
  const [apps, admin] = await Promise.all([cloud.myApplications().catch(() => []), cloud.isAdmin().catch(() => false)]);
  const before = new Map((state.applications || []).map((a) => [a.id, a.status]));
  state.applications = apps;
  isAdmin = admin;
  shows.list = null;
  const decided = apps.find((a) => before.get(a.id) === 'pending' && (a.status === 'approved' || a.status === 'declined'));
  if (decided) {
    const label = decided.role === 'critic' ? 'Critic' : 'Collector';
    toast(decided.status === 'approved'
      ? `Your ${label} application was approved. Your votes now count ×${ROLE_WEIGHTS[decided.role]}.`
      : `Your ${label} application was declined${decided.decision_note ? `: ${decided.decision_note}` : '.'}`, { force: true, duration: 6000 });
  } else if (fresh('role') && roleBefore && roleBefore !== profile.role && (roleBefore === 'critic' || roleBefore === 'collector')) {
    toast(`Your ${roleBefore === 'critic' ? 'Critic' : 'Collector'} status was removed by a moderator.`, { force: true, duration: 6000 });
  }
  state.account = { id: me.id, email: me.email };
  await refreshCommunity();
  return imported;
}

/**
 * Collections live with the account. Collections made on this device before signing in move to the
 * account once (works that only exist on this device are left out). Databases without the
 * collections tables keep collections on the device.
 */
async function syncCollections() {
  let data;
  try { data = await cloud.myCollections(); } catch { return; }
  const local = (state.collections || []).filter((c) => !c.server);
  let moved = 0;
  for (const c of local) {
    try {
      const row = await cloud.createCollection({ name: c.name.slice(0, 60), isPrivate: c.private !== false });
      for (const id of c.ids.filter((x) => world.artworkById[x])) await cloud.addToCollection(row.id, id).catch(() => {});
      moved++;
    } catch { /* keep going: one bad name shouldn't stop the rest */ }
  }
  if (moved) data = await cloud.myCollections().catch(() => data);
  state.collections = collectionsToState(data.collections, data.items);
  movedCollections = moved; // mentioned in the welcome message
}
let movedCollections = 0;
const syncedCollections = () => COMMUNITY && me && cloud?.createCollection;

// Shared collections (#collection/<id>), fetched on demand.
// ——— Member pages (switch member_pages, 0046): #member/<page key>, or #member/me for your own ———
const memberPages = new Map(); // key → { data, at } | { loading }
let memberPhotoChoice = null; // the photos picked in the page editor
let memberCoverChoice = null;
const memberCtx = () => ({
  image: storageImage, palette: (name) => hashString(name || '?') % PALETTES.length, canBlock: Boolean(me) && featureOn('account_safety'),
  canMessage: featureOn('member_messages') && featureOn('member_pages'),
  artwork: (id) => { const w = world.artworkById[id]; return w ? `<span class="member-thumb">${ArtImage(w)}</span>` : ''; },
});
function renderMemberPage(root) {
  const key = route().param;
  if (COMMUNITY && !cloud) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3 })}</div>`; return; } // still connecting
  if (!featureOn('member_pages') || !cloud?.memberPage) { root.innerHTML = memberNotFoundHTML(); return; }
  if (key === 'me') { // your own page: find its key first
    if (!me) { root.innerHTML = memberNotFoundHTML(); openSignIn(); return; }
    root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3 })}</div>`;
    cloud.myPageKey().then((k) => { if (route().name === 'member' && route().param === 'me') location.replace(k ? `#member/${k}` : '#profile'); })
      .catch(() => { if (route().name === 'member') location.replace('#profile'); });
    return;
  }
  if (!PAGE_KEY_RE.test(key)) { root.innerHTML = memberNotFoundHTML(); return; }
  const entry = memberPages.get(key);
  if (!entry || (!entry.loading && Date.now() - entry.at > 30_000)) {
    memberPages.set(key, { loading: true });
    root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3 })}</div>`;
    cloud.memberPage(key)
      .then((data) => memberPages.set(key, { data, at: Date.now() }))
      .catch(() => memberPages.set(key, { data: null, at: Date.now() }))
      .finally(() => { if (route().name === 'member' && route().param === key) renderView(); });
    return;
  }
  if (entry.loading) return;
  const p = entry.data;
  if (!p) { root.innerHTML = memberNotFoundHTML(); return; }
  root.innerHTML = memberPageHTML(p, { ...memberCtx(), blocked: Boolean(p.uid && safety.blocked?.has(p.uid)) });
}

// ——— Member messages (switch member_messages, 0048): #messages (inbox) and #chat/<id> ———
const chats = { list: null, loading: false, threads: new Map(), sheet: null };
const messagesOn = () => COMMUNITY && featureOn('member_messages') && featureOn('member_pages');
async function loadMemberThreads() {
  if (chats.loading || !cloud?.memberThreads || !me) return;
  chats.loading = true;
  try { chats.list = await cloud.memberThreads(); } catch { chats.list = chats.list || []; }
  chats.loading = false;
  if (currentView() === 'messages' && !sheetRenderer) renderView();
}
function renderMessages(root) {
  if (COMMUNITY && !cloud) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`; return; }
  if (!messagesOn()) return renderNotFound(root);
  if (!me) { root.innerHTML = `<div class="shell">${EmptyState({ icon: 'mail', title: t('Sign in to see your messages'), action: PremiumButton(t('Sign in'), { act: 'sign-in' }) })}</div>`; return; }
  if (chats.list == null) loadMemberThreads();
  root.innerHTML = messagesPage(chats.list, memberCtx());
}
function renderChat(root) {
  if (COMMUNITY && !cloud) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`; return; }
  if (!messagesOn()) return renderNotFound(root);
  if (!me) { renderMessages(root); return; }
  const id = route().param;
  const entry = chats.threads.get(id);
  if (!entry || (!entry.loading && Date.now() - entry.at > 10_000)) {
    chats.threads.set(id, { loading: true, data: entry?.data });
    cloud.memberThread(id)
      .then((data) => { chats.threads.set(id, { data, at: Date.now() }); chats.list = null; })
      .catch(() => chats.threads.set(id, { data: entry?.data || null, at: Date.now() }))
      .finally(() => { if (route().name === 'chat' && route().param === id && !sheetRenderer && !document.activeElement?.matches('textarea')) renderView(); });
  }
  const d = chats.threads.get(id)?.data;
  if (d === undefined) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 3, variant: 'list' })}</div>`; return; }
  if (!d) { root.innerHTML = chatNotFoundHTML(); return; }
  root.innerHTML = chatPage(d, memberCtx());
  // Like other chat apps: open at the newest message with the reply box and Send in view.
  const reply = root.querySelector('.messages li') && root.querySelector('#chat-form');
  if (reply) requestAnimationFrame(() => reply.scrollIntoView?.({ block: 'center' }));
}

const sharedCollections = new Map();
function renderSharedCollection(root) {
  const id = route().param;
  if (COMMUNITY && !cloud) { root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 6 })}</div>`; return; } // still connecting
  const own = me && state.account?.id === me.id ? state.collections.find((c) => c.id === id && c.server) : null;
  const entry = own
    ? { data: { id, name: own.name, description: own.description, is_private: own.private, owner_name: state.user.name, mine: true, items: own.ids } }
    : sharedCollections.get(id);
  if (!entry || (!entry.loading && Date.now() - entry.at > 10_000)) { // the curator may have changed it since
    sharedCollections.delete(id);
    sharedCollections.set(id, { loading: true });
    root.innerHTML = `<div class="shell">${LoadingSkeleton({ cards: 6 })}</div>`;
    (cloud?.publicCollection ? cloud.publicCollection(id) : Promise.resolve(null))
      .then((data) => sharedCollections.set(id, { data, at: Date.now() }))
      .catch(() => sharedCollections.set(id, { data: null, error: true, at: Date.now() }))
      .finally(() => { if (route().name === 'collection' && route().param === id) renderView(); });
    return;
  }
  if (entry.loading) return;
  const c = entry.data;
  if (!c) {
    root.innerHTML = `<div class="shell">${EmptyState({ icon: 'lock', title: entry.error ? 'Could not load this collection' : 'This collection is private', body: entry.error ? 'Check your connection and try again.' : 'Only its curator can see it. They may have made it private.', action: '<a class="btn btn-secondary" href="#collections"><span>Collections</span></a>' })}</div>`;
    return;
  }
  const works = (c.items || []).map((x) => world.artworkById[x]).filter(Boolean);
  root.innerHTML = `<div class="shell shared-collection">
    <header class="page-head"><p class="eyebrow">${c.is_private ? `${Icon('lock', { size: 12 })} Private collection` : 'Collection'} · curated by ${esc(c.owner_name || 'a member')}</p>
      <h1 class="display-lg">${esc(c.name)}</h1>${c.description ? `<p class="lede">${esc(c.description)}</p>` : ''}
      <div class="detail-actions">${!c.is_private ? PremiumButton('Share', { act: 'share-collection', variant: 'secondary', icon: 'share', attrs: `data-v="${esc(c.id)}"` }) : ''}
        ${c.mine ? PremiumButton('Edit', { act: 'edit-collection', variant: 'ghost', icon: 'pen', attrs: `data-v="${esc(c.id)}"` }) : ''}</div></header>
    ${works.length ? ArtworkGrid(works.map((w) => card(w))) : EmptyState({ icon: 'folderPlus', title: 'No works here yet' })}
  </div>`;
}

async function refreshCommunity() {
  if (!cloud) return;
  if (pendingWrites > 0) return; // don't overwrite changes still on their way to the server
  // The marked works arrive with the catalog, so a marked work is never drawn unblurred first.
  const [snap, nude] = await Promise.all([cloud.snapshot(), cloud.nudityIds ? cloud.nudityIds().catch(() => null) : null]);
  if (pendingWrites > 0) return;
  if (nude) setNudityIds(nude);
  state.community = snapshotToCommunity(snap, Date.now(), { storageBase: cloud.storageBase || '' });
  commit();
}

/** After a failed write, reload what the server actually has. */
async function resync() {
  if (!cloud) return;
  try {
    if (me) await syncAccount();
    else await refreshCommunity();
  } catch { /* offline: keep what we have */ }
  refresh();
}

async function connectCommunity() {
  if (!COMMUNITY) return;
  try {
    cloud = withPlanWalls(profileWrites.wrap(window.__abremiCloud ? await window.__abremiCloud() : await createSupabaseCloud(SUPABASE_URL, SUPABASE_ANON_KEY)));
    const hadTokens = /access_token|error_description/.test(location.hash);
    const errorText = hadTokens ? new URLSearchParams(location.hash.slice(1)).get('error_description') : null;
    const user = await cloud.init();
    if (hadTokens) history.replaceState(null, '', `${location.pathname}${location.search}#home`);
    if (errorText) toast(/expired/i.test(errorText) ? 'That sign-in link has expired. Request a new one.' : errorText, { duration: 5000 });
    if (user) {
      if (auth.stage === 'link') Object.assign(auth, { stage: 'email', tokenHash: '' }); // already signed in
      const switched = state.account && state.account.id !== user.id;
      me = user;
      await syncAccount({ importGuest: !state.account || switched });
      if (hadTokens) toast('Welcome to Abremi. Your votes now count.');
      afterSignInIntent();
    } else {
      if (state.account) signedOut(); // session expired elsewhere
      await refreshCommunity();
      if (auth.stage === 'link') openSheet(signInSheet);
    }
    cloud.onAuth((u, event) => {
      if (event === 'SIGNED_OUT' && me) signedOut();
      else if (u && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && me?.id !== u.id) signedIn(u);
    });
  } catch (e) {
    console.warn('Abremi community unavailable', e);
    toast('Community rankings are offline. Showing the last ones saved.', { duration: 4000 });
  }
  await Promise.all([loadChartBaseline(), me ? null : loadAchievements(), loadMembership().catch(() => {}), loadLoop()]);
  await Promise.all([loadSales(), loadNudity()]);
  if (!sheetRenderer) renderView();
  else refresh();
  maybeProfileSetup();
  maybeWelcome();
  setInterval(quietRefresh, 90_000);
  document.addEventListener('visibilitychange', quietRefresh);
  // Live updates: the database bumps a public pulse when anything changes; refetch the totals.
  cloud?.onPulse?.(onPulse, (connected) => {
    if (live === connected) return;
    live = connected;
    const s = $('#chart-status');
    if (s) s.outerHTML = chartStatusHTML(new Date());
  });
}

/** Background refresh: keeps totals (and pending applications) current without interrupting the person. */
function quietRefresh() {
  if (document.hidden || !cloud) return;
  const waiting = me && state.applications?.some((a) => a.status === 'pending');
  Promise.all([waiting ? syncAccount() : refreshCommunity(), loadChartBaseline(), waiting ? null : loadAchievements(), waiting ? null : loadNotifications(), loadArena(), waiting ? null : loadInbox(), loadDrops(true)])
    .then(() => {
      // A decided application changes the member's role, so every view (and the nav badge) must redraw.
      if (waiting) commit();
      const passive = waiting || ['home', 'charts', 'explore', 'artists', 'collections'].includes(currentView());
      if (passive && !sheetRenderer && !document.activeElement?.matches('input, textarea, select')) renderView();
    })
    .catch(() => {});
}

// Someone, somewhere, liked, followed, voted or uploaded. Wait a moment so a burst arrives as one
// refresh, and refresh at most every 5 seconds so a busy site doesn't keep redrawing the page.
let pulseTimer = null;
let lastPulseRefresh = 0;
function onPulse() {
  if (pulseTimer) return;
  const delay = Math.max(1500, lastPulseRefresh + 5000 - Date.now());
  pulseTimer = setTimeout(() => { pulseTimer = null; lastPulseRefresh = Date.now(); quietRefresh(); }, delay);
}

const accountCard = () => accountCardHTML({ community: COMMUNITY, me, members: shownMembers(state.community?.members || 0), publicLeaderboards: state.user.publicLeaderboards !== false, isAdmin, safety: featureOn('account_safety') });

// ——— Actions ———
const ACTIONS = {
  'shop-cat': (el) => { shop.category = el.dataset.v; shop.limit = 24; renderView(); },
  'hall-step': (el) => hallGo(Number(el.dataset.dir) || 1),
  'art-step': (el) => artStep(el.dataset.id),
  'crumb-all': () => { explore.category = ''; explore.style = ''; explore.country = ''; closeSheet(); location.hash = 'explore'; },
  'crumb-cat': (el) => { explore.category = el.dataset.cat || ''; explore.style = ''; explore.country = ''; closeSheet(); if (location.hash === '#explore') renderView(); else location.hash = 'explore'; },
  'shop-more': () => { shop.limit += 24; renderView(); },
  'shop-filters-open': () => {
    shop.draft = structuredClone(shop.filters); shop.draftSort = shop.sort;
    openSheet(shopFilterSheet, { drawer: true });
  },
  'shop-filters-clear': () => { shop.draft = emptyFilters(); refreshSheet(); },
  'shop-filters-apply': () => {
    shop.filters = shop.draft; shop.sort = shop.draftSort; shop.limit = 24;
    closeSheet(); renderView();
  },
  'shop-chip-remove': (el) => { shop.filters = toggleFilter(shop.filters, el.dataset.g, el.dataset.v); shop.limit = 24; renderView(); },
  'shop-chips-clear': () => { shop.filters = emptyFilters(); shop.limit = 24; renderView(); },
  // Auctions (0023), test mode only
  'auction-tab': (el) => { auctionsState.tab = el.dataset.v; renderView(); },
  'auction-new': (el) => {
    if (!me) return openSignIn();
    auctionsState.sheetWork = el.dataset.id || '';
    openSheet(() => createAuctionSheet({ works: world.artworks.filter((w) => isMine(w) && forSale(w)).map((w) => ({ id: w.id, title: w.title })), workId: auctionsState.sheetWork }));
  },
  'auction-create': async (el) => {
    const err = $('#auction-error');
    const fail = (m) => { err.textContent = m; err.hidden = false; };
    const start = Math.round(Number($('#auction-start').value) * 100);
    const reserveRaw = $('#auction-reserve').value.trim();
    const reserve = reserveRaw ? Math.round(Number(reserveRaw) * 100) : null;
    const currency = ($('#auction-currency').value || 'USD').trim().toUpperCase();
    if (!(start >= 100)) return fail(t('Set a starting price of at least 1.'));
    if (reserve != null && !(reserve >= start)) return fail(t('The reserve must be at least the starting price.'));
    if (!/^[A-Z]{3}$/.test(currency)) return fail(t('Use a three-letter currency code, like USD.'));
    const endsAt = new Date(Date.now() + Number($('#auction-days').value) * 864e5).toISOString();
    /** @type {HTMLButtonElement} */ (el).disabled = true;
    try {
      const id = await cloud.createAuction({ artworkId: $('#auction-work').value, startCents: start, reserveCents: reserve, endsAt, currency });
      auctionsState.list.live = null;
      closeSheet();
      toast(t('Test auction started'), { force: true });
      location.hash = `auction/${id}`;
    } catch (e) {
      fail(e?.message || t('That didn’t work. Try again.'));
    } finally { /** @type {HTMLButtonElement} */ (el).disabled = false; }
  },
  'bid-place': async (el) => {
    if (!me) return openSignIn();
    const id = el.dataset.id;
    const a = auctionsState.one.get(id)?.a;
    const err = $('#bid-error');
    const amount = Math.round(Number($('#bid-amount').value) * 100);
    if (!(amount > 0) || (a && amount < a.next_cents)) { err.textContent = t('Bid at least {amount}.', { amount: cents(a?.next_cents || 100, a?.currency) }); err.hidden = false; return; }
    if (!confirm(t('Place a test bid of {amount}? Nobody is charged in test mode.', { amount: cents(amount, a?.currency) }))) return;
    /** @type {HTMLButtonElement} */ (el).disabled = true;
    try {
      const next = await cloud.placeBid(id, amount);
      auctionsState.one.set(id, { a: next, at: Date.now(), loading: false });
      auctionsState.bidError = null;
      auctionsState.list.live = null;
      toast(t('Bid placed'), { force: true });
      renderView();
    } catch (e) {
      err.textContent = e?.message || t('That didn’t work. Try again.');
      err.hidden = false;
      auctionsState.bidError = { id, msg: err.textContent };
      loadAuction(id); // someone may have bid first, or it ended: show the fresh state, message kept
    } finally { /** @type {HTMLButtonElement} */ (el).disabled = false; }
  },
  'auction-cancel': async (el) => {
    if (!confirm(t('Cancel this auction?'))) return;
    try {
      await cloud.cancelAuction(el.dataset.id);
      auctionsState.list.live = null;
      auctionsState.one.delete(el.dataset.id);
      toast(t('Auction cancelled'), { force: true });
      location.hash = 'auctions';
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'auction-confirm': async (el) => {
    try {
      await cloud.confirmAuctionWin(el.dataset.id);
      auctionsState.one.delete(el.dataset.id);
      toast(t('Confirmed. No payment was taken.'), { force: true });
      renderView();
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'auction-next': async (el) => {
    try {
      const offered = await cloud.offerNextBidder(el.dataset.id);
      auctionsState.one.delete(el.dataset.id);
      toast(offered ? t('Offered to the next bidder') : t('No other bid met your reserve'), { force: true });
      renderView();
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },

  // Community (0022)
  'feed-scope': (el) => {
    if (el.dataset.v === 'discover') { location.hash = 'community/artists'; return; }
    if (social.scope !== el.dataset.v) { social.scope = el.dataset.v; social.list = null; social.more = false; }
    if (route().param) location.hash = 'community'; else renderView();
  },
  'find-cat': (el) => { social.discover.category = el.dataset.v; social.discover.limit = 12; renderView(); },
  'find-more': () => { social.discover.limit += 12; renderView(); },
  'feed-more': () => loadFeed({ more: true }),
  'post-submit': async (el) => {
    if (!me) return openSignIn();
    if (social.posting) return;
    const bodyEl = /** @type {HTMLTextAreaElement} */ ($('#post-body'));
    const workEl = /** @type {HTMLSelectElement | null} */ ($('#post-artwork'));
    const body = bodyEl.value.trim();
    const err = $('#post-error');
    const fail = (msg) => { err.textContent = msg; err.hidden = false; };
    if (!body && !social.photo) return fail(t('Write something or add a photo'));
    social.posting = true;
    /** @type {HTMLButtonElement} */ (el).disabled = true;
    try {
      await cloud.createPost({ body, image: social.photo?.image || null, artworkId: workEl?.value || null });
      bodyEl.value = '';
      if (workEl) workEl.value = '';
      social.photo = null;
      social.list = null;
      social.home = null;
      toast(t('Posted'), { force: true });
      renderView();
    } catch (e) {
      fail(e?.message || t('That didn’t post. Try again.'));
    } finally {
      social.posting = false;
      /** @type {HTMLButtonElement} */ (el).disabled = false;
    }
  },
  'post-like': async (el) => {
    if (!me) return openSignIn();
    const id = el.dataset.id;
    const on = el.getAttribute('aria-pressed') !== 'true';
    try {
      const likes = await cloud.setPostLike(id, on);
      patchPost(id, { liked: on, likes });
      for (const b of $$(`[data-act=post-like][data-id="${CSS.escape(id)}"]`)) {
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? t('Remove admiration') : t('Admire'));
        b.querySelector('span').textContent = String(likes);
      }
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'post-delete': async (el) => {
    if (!confirm(t('Delete this post? This can’t be undone.'))) return;
    try {
      await cloud.deletePost(el.dataset.id);
      dropPost(el.dataset.id);
      toast(t('Post deleted'), { force: true });
      if (currentView() === 'post') location.hash = 'community'; else renderView();
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'work-report-open': (el) => {
    if (!me) return openSignIn();
    const { kind, id } = el.dataset;
    const name = kind === 'artist' ? world.artistById[id]?.name : world.artworkById[id]?.title;
    social.workReport = { kind, id };
    openSheet(() => workReportSheet({ kind, name: name || '' }));
  },
  'work-report-send': async (el) => {
    const r = social.workReport;
    const reason = /** @type {HTMLInputElement|null} */ ($('#work-report-form input[name=work-report-reason]:checked'))?.value;
    const details = (/** @type {HTMLTextAreaElement} */ ($('#work-report-details'))?.value || '').trim();
    const err = $('#work-report-error');
    if (!r) return;
    if (!reason) { err.textContent = t('Choose a reason'); err.hidden = false; return; }
    if (reason === 'other' && details.length < 3) { err.textContent = t('Say briefly what’s wrong (at least 3 characters).'); err.hidden = false; return; }
    /** @type {HTMLButtonElement} */ (el).disabled = true;
    try {
      await cloud.reportWork(r.kind, r.id, reason, details);
      social.workReport = null;
      closeSheet();
      toast(t('Thanks. A moderator will review it.'), { force: true });
    } catch (e) { err.textContent = e?.message || t('That didn’t work. Try again.'); err.hidden = false; } finally { /** @type {HTMLButtonElement} */ (el).disabled = false; }
  },
  'work-report-resolve': async (el) => {
    const { kind, id, v } = el.dataset;
    if (v === 'hide' && !confirm('Hide this work from everyone except its artist? The artist is told.')) return;
    try {
      await cloud.resolveWorkReport(kind, id, v);
      toast(v === 'hide' ? 'Hidden. The artist was told.' : v === 'restore' ? 'Shown again' : v === 'handled' ? 'Marked handled' : 'Reports dismissed', { force: true });
      loadAdmin();
    } catch (e) { toast(e?.message || 'That didn’t work.', { force: true }); }
  },
  'content-report': (el) => {
    if (!me) return openSignIn();
    social.report = { kind: el.dataset.kind, id: el.dataset.id, key: el.dataset.key || '' };
    openSheet(reportSheet);
  },
  'block-open': (el) => {
    if (!me) return openSignIn();
    const { kind, id, name = '', key = '' } = el.dataset;
    Object.assign(safety, { target: { kind, id, name, key }, error: '', busy: false });
    openSheet(() => blockSheetHTML({ name: safety.target?.name || '', error: safety.error, busy: safety.busy }));
  },
  'block-confirm': async () => {
    const tg = safety.target;
    if (!tg || safety.busy) return;
    safety.busy = true; safety.error = ''; refreshSheet();
    try {
      if (tg.kind === 'member') await cloud.blockMember(tg.id, true);
      else await cloud.blockAuthor(tg.kind, tg.id);
      safety.busy = false;
      closeSheet();
      forgetSocial();
      await loadBlocked();
      toast(t('Blocked. You won’t see their posts or comments.'), { force: true });
      if (currentView() === 'post' && tg.kind === 'post') location.hash = 'community'; else renderView();
    } catch (e) { safety.busy = false; safety.error = e?.message || t('That didn’t work. Try again.'); refreshSheet(); }
  },
  'friend-share': async () => {
    const link = inviteLink(friendLink.code, location.origin);
    try { await navigator.share({ title: t('Join me on Abremi'), text: inviteMessage(link), url: link }); } catch { /* share sheet dismissed */ }
  },
  'friend-copy': async () => {
    const link = inviteLink(friendLink.code, location.origin);
    try { await navigator.clipboard.writeText(link); toast(t('Link copied'), { force: true }); }
    catch { $('#invite-link')?.select(); toast(t('Select and copy the link.')); }
  },
  'share-member': async (el) => {
    const url = `${location.origin}/#member/${encodeURIComponent(el.dataset.id)}`; // hash link: no share-page preview for member pages
    const name = memberPages.get(el.dataset.id)?.data?.name || 'Abremi';
    try {
      if (navigator.share) await navigator.share({ title: `${name} on Abremi`, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', { force: true }); }
    } catch { /* share sheet dismissed */ }
  },
  'member-page-edit': () => {
    if (!me) return openSignIn();
    const p = memberPages.get(route().param)?.data;
    if (!p?.mine) return;
    memberPhotoChoice = null; memberCoverChoice = null;
    openSheet(() => memberPageForm(p, memberCtx()));
  },
  'member-page-save': async (el) => {
    const p = memberPages.get(route().param)?.data;
    if (!p?.mine) return;
    const fail = (msg) => { const e = $('#member-page-error'); if (e) { e.textContent = msg; e.hidden = false; } };
    const bio = ($('#member-bio')?.value || '').trim();
    if (bio.length > MEMBER_BIO_MAX) return fail(t('Your bio can be up to {n} characters.', { n: MEMBER_BIO_MAX }));
    el.disabled = true;
    try {
      let avatarPath = $('#member-photo-remove')?.checked ? null : p.avatar_path || null;
      let coverPath = $('#member-cover-remove')?.checked ? null : p.cover_path || null;
      if (memberPhotoChoice) avatarPath = await cloud.uploadPortrait((await prepareImage(memberPhotoChoice)).thumb);
      if (memberCoverChoice) coverPath = await cloud.uploadPortrait((await prepareImage(memberCoverChoice)).image);
      const data = await cloud.setMemberPage({ bio, avatarPath, coverPath, isPublic: Boolean($('#member-public')?.checked) });
      forgetSocial(); // names on posts link to the page (or stop, if it's now private)
      memberPages.set(p.key, { data, at: Date.now() });
      closeSheet();
      toast(t('Your page is saved.'), { force: true });
      renderView();
    } catch (e) {
      el.disabled = false;
      fail(e?.message || t('Could not save your page. Try again.'));
    }
  },
  'unblock-member': async (el) => {
    try {
      await cloud.blockMember(el.dataset.id, false);
      safety.blocked?.delete(el.dataset.id);
      if (safety.list) safety.list = safety.list.filter((m) => m.id !== el.dataset.id);
      forgetSocial();
      toast(t('Unblocked'), { force: true });
      if (sheetRenderer) refreshSheet(); else renderView();
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'blocked-members': async () => {
    if (!me) return openSignIn();
    safety.list = null; safety.listError = '';
    openSheet(() => blockedMembersHTML(safety.list, { error: safety.listError }));
    await loadBlocked();
    refreshSheet();
  },
  'delete-account': async () => {
    if (!me) return openSignIn();
    safety.del = { stage: 'loading', email: me.email || '' };
    openSheet(() => deleteAccountHTML(safety.del));
    try {
      const { blocker } = await cloud.accountDeletionCheck();
      safety.del = blocker ? { stage: 'blocked', blocker } : { stage: 'ready', email: me?.email || '' };
    } catch (e) { safety.del = { stage: 'ready', email: me?.email || '', error: e?.message || t('That didn’t work. Try again.') }; }
    refreshSheet();
  },
  'delete-account-confirm': async () => {
    const typed = (/** @type {HTMLInputElement} */ ($('#delete-confirm'))?.value || '').trim();
    if (typed !== 'DELETE') {
      const err = $('#delete-error');
      if (err) { err.textContent = t('Type DELETE in capital letters to confirm.'); err.hidden = false; }
      return;
    }
    safety.del = { ...safety.del, stage: 'busy', error: '' };
    refreshSheet();
    try {
      await cloud.deleteMyAccount();
    } catch (e) {
      const msg = e?.message || t('That didn’t work. Try again.');
      safety.del = e?.blocker ? { stage: 'blocked', blocker: msg } : { stage: 'ready', email: me?.email || '', error: msg };
      refreshSheet();
      return;
    }
    closeSheet();
    signedOut();
    const community = state.community;
    state = resetState();
    if (COMMUNITY) state.community = community || emptyCommunity();
    battlePair = null; battleOutcome = null; lastBattle = null; lastScan = null;
    Object.assign(friendLink, { code: '', joined: 0, error: '' });
    commit();
    location.hash = '';
    renderView();
    toast(t('Your account was deleted.'), { force: true, duration: 4000 });
  },
  'report-send': async () => {
    const r = social.report;
    const reason = (/** @type {HTMLTextAreaElement} */ ($('#report-reason'))?.value || '').trim();
    const err = $('#report-error');
    if (reason.length < 3) { err.textContent = t('Say briefly what’s wrong (at least 3 characters).'); err.hidden = false; return; }
    try {
      await cloud.reportContent(r.kind, r.id, reason);
      closeSheet();
      toast(t('Thanks. A moderator will review it.'), { force: true });
    } catch (e) { err.textContent = e?.message || t('That didn’t work. Try again.'); err.hidden = false; }
  },
  'comment-submit': async (el) => {
    if (!me) return openSignIn();
    const key = el.dataset.key;
    const fid = key.replace(/[^a-zA-Z0-9_-]/g, '-');
    const box = /** @type {HTMLTextAreaElement} */ ($(`#comment-body-${fid}`));
    const err = $(`#comment-error-${fid}`);
    const body = (box?.value || '').trim();
    if (!body) { err.textContent = t('Write a comment first.'); err.hidden = false; return; }
    const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    /** @type {HTMLButtonElement} */ (el).disabled = true;
    try {
      await cloud.addComment(kind === 'post' ? { postId: id, body } : { artworkId: id, body });
      box.value = '';
      err.hidden = true;
      if (kind === 'post') { const p = social.posts.get(id)?.post; patchPost(id, { comments: (p?.comments || 0) + 1 }); }
      social.comments.delete(key);
      redrawSocial(key);
    } catch (e) {
      err.textContent = e?.message || t('That didn’t work. Try again.');
      err.hidden = false;
    } finally { /** @type {HTMLButtonElement} */ (el).disabled = false; }
  },
  'comment-delete': async (el) => {
    if (!confirm(t('Delete this comment?'))) return;
    try {
      await cloud.deleteComment(el.dataset.id);
      const key = el.dataset.key;
      if (key.startsWith('post:')) { const id = key.slice(5); const p = social.posts.get(id)?.post; if (p) patchPost(id, { comments: Math.max(0, (p.comments || 1) - 1) }); }
      social.comments.delete(key);
      redrawSocial(key);
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'content-resolve': async (el) => {
    try {
      await cloud.resolveContentReport(el.dataset.kind, el.dataset.id, el.dataset.v === 'hide');
      toast(el.dataset.v === 'hide' ? 'Kept hidden' : 'Shown again; reports dismissed', { force: true });
      social.list = null; social.home = null;
      loadAdmin();
    } catch (e) { toast(e?.message || 'That didn’t work.', { force: true }); }
  },
  'artist-message': (el) => (COMMUNITY ? openInquiry({ artistId: el.dataset.id, kind: 'collaboration' }) : null),

  react: (el) => react(world.artworkById[el.dataset.id], el.dataset.v),
  swipe: (el) => swipeCommit(el.dataset.v),
  'swipe-begin': () => { swipe.cover = false; renderView(); },
  'swipe-undo': () => swipeUndo(),
  artwork: (el) => { closePopovers(); trackArtwork('artwork_view', el.dataset.id); openSheet(() => artworkSheet(el.dataset.id), { wide: true }); },
  artist: (el) => { closePopovers(); openArtist(el.dataset.id); },
  back: () => goBack(),
  'artist-tab': (el) => { artistTab = el.dataset.v; renderView(); },
  'how-ranked': () => openSheet(() => howRankedSheet({ originals: originalsOn() })),
  'how-fair': () => openSheet(() => fairVotingSheet()),
  'coach-tool': (el) => { Object.assign(careers.coach, { tool: el.dataset.v, error: '' }); renderView(); },
  'coach-run': async () => {
    const c = careers.coach;
    c.artworkId = $('#coach-artwork')?.value || c.artworkId;
    c.opportunityId = $('#coach-opportunity')?.value || c.opportunityId;
    Object.assign(c, { busy: true, error: '' });
    renderView();
    try {
      c.result = await cloud.coach(c.tool, { artworkId: lazyModules.careers.COACH_TOOLS[c.tool].needs === 'artwork' ? c.artworkId : null, opportunityId: c.tool === 'application' ? c.opportunityId : null });
    } catch (e) { c.error = e?.message || 'The Coach is unavailable right now.'; }
    c.busy = false;
    careers.usage = await cloud.coachUsage().catch(() => careers.usage);
    if (currentView() === 'coach') renderView();
  },
  'coach-copy': async () => {
    try { await navigator.clipboard.writeText(careers.coach.result?.text || ''); toast('Copied. Edit it before you use it.', { force: true }); }
    catch { toast('Select the text to copy it.', { force: true }); }
  },
  'coach-for-opportunity': (el) => { Object.assign(careers.coach, { tool: 'application', opportunityId: el.dataset.id, result: null, error: '' }); location.hash = 'coach'; },
  'exhibitions-open': async () => {
    if (!me) return openSignIn();
    careers.exhibitions = await cloud.myExhibitions().catch(() => []);
    openSheet(() => lazyView('careers')?.exhibitionsSheet(careers.exhibitions) ?? LoadingSkeleton({ cards: 3, variant: 'list' }));
  },
  'exhibition-submit': async (el) => {
    const v = (k) => ($(`#ex-${k}`)?.value || '').trim();
    const fail = (msg) => { const e = $('#ex-error'); e.textContent = msg; e.hidden = false; };
    if (v('title').length < 3 || v('venue').length < 2) return fail('Add the exhibition’s title and venue.');
    if (!v('start')) return fail('Add the opening date.');
    if (!/^https:\/\//.test(v('link'))) return fail('Add a link that starts with https:// so a moderator can check it.');
    el.disabled = true;
    try {
      await cloud.submitExhibition({ kind: v('kind'), title: v('title'), venue: v('venue'), city: v('city'), country: state.user.country, start: v('start'), end: v('end'), link: v('link') });
      careers.exhibitions = await cloud.myExhibitions();
      toast('Sent for verification.', { force: true });
      openSheet(() => lazyView('careers')?.exhibitionsSheet(careers.exhibitions) ?? LoadingSkeleton({ cards: 3, variant: 'list' }));
    } catch (e) { el.disabled = false; fail(e?.message || 'Could not send it.'); }
  },
  'exhibition-delete': async (el) => {
    if (!confirm('Remove this exhibition from your Passport?')) return;
    try { await cloud.deleteExhibition(el.dataset.id); careers.exhibitions = await cloud.myExhibitions(); careers.passports.clear(); openSheet(() => lazyView('careers')?.exhibitionsSheet(careers.exhibitions) ?? LoadingSkeleton({ cards: 3, variant: 'list' })); }
    catch (e) { toast(e?.message || 'Could not remove it.', { force: true }); }
  },
  'exhibition-review': async (el) => {
    const verify = el.dataset.v === 'verify';
    const note = verify ? null : prompt('Why couldn’t it be verified? The artist will see this.') || null;
    try { await cloud.reviewExhibition(el.dataset.id, verify, note); toast(verify ? 'Verified.' : 'Marked as not verified.', { force: true }); careers.passports.clear(); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'opportunity-kind': (el) => { careers.oppKind = el.dataset.v; renderView(); },
  'opportunity-save': async (el) => {
    if (!me) return openSignIn();
    try { await cloud.saveOpportunity(el.dataset.id, el.dataset.v === 'on'); toast(el.dataset.v === 'on' ? 'Saved. We’ll remind you 3 days before the deadline.' : 'Removed.', { force: true }); await loadOpportunities(true); }
    catch (e) { toast(e?.message || 'Could not save.', { force: true }); }
  },
  'opportunity-suggest': () => (me ? openSheet(() => lazyView('careers')?.opportunityForm({ admin: isAdmin }) ?? LoadingSkeleton({ cards: 3, variant: 'list' })) : openSignIn()),
  'opportunity-submit': async (el) => {
    const v = (k) => ($(`#op-${k}`)?.value || '').trim();
    const fail = (msg) => { const e = $('#op-error'); e.textContent = msg; e.hidden = false; };
    if (v('title').length < 3 || v('organizer').length < 2 || v('location').length < 2) return fail('Add the title, organizer and location.');
    if (!/^https:\/\//.test(v('link'))) return fail('Add the official link (https://).');
    el.disabled = true;
    try {
      await cloud.suggestOpportunity({ kind: v('kind'), title: v('title'), organizer: v('organizer'), location: v('location'), deadline: v('deadline'),
        eligibility: v('eligibility'), description: v('description'), fee: Number(v('fee')) || 0, currency: (v('currency') || 'USD').toUpperCase(), link: v('link') });
      closeSheet();
      const direct = isAdmin || (member.gallery?.status === 'verified' && member.mine?.plan?.direct_opportunities);
      toast(direct ? 'Published.' : 'Thanks. A moderator will check it.', { force: true });
      await loadOpportunities(true);
      if (currentView() === 'admin') await loadAdmin();
    } catch (e) { el.disabled = false; fail(e?.message || 'Could not send it.'); }
  },
  'opportunity-review': async (el) => {
    try { await cloud.reviewOpportunity(el.dataset.id, el.dataset.v === 'approve', null); toast('Done.', { force: true }); await loadAdmin(); loadOpportunities(true); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  // ——— Phase 8 ———
  'index-copy': async () => {
    const t = $('#index-embed');
    try { await navigator.clipboard.writeText(t.value); toast('Copied. Paste it into your website.'); } catch { t.select(); toast('Select and copy the code.'); }
  },
  'index-publish': async () => {
    try { await cloud.publishIndex(); idx.cache.clear(); toast('This week’s Index is published.', { force: true }); }
    catch (e) { toast(e?.message || 'Could not publish it.', { force: true }); }
  },
  'batch-open': () => {
    if (COMMUNITY && !me) return openSignIn();
    if (!batch.running && batch.items.every((i) => i.status === 'done')) batchReset();
    openSheet(batchSheetHTML, { wide: true });
  },
  'batch-remove': (el) => { const [it] = batch.items.splice(Number(el.dataset.v), 1); if (it) URL.revokeObjectURL(it.preview); refreshSheet(); },
  'batch-apply': () => {
    const d = batch.defaults;
    for (const it of batch.items) {
      if (it.status === 'done') continue;
      for (const k of ['materials', 'dimensions', 'year', 'category', 'style', 'price']) if (String(d[k] ?? '') !== '') it[k] = d[k];
    }
    refreshSheet();
    toast('Applied to all works.', { force: true });
  },
  'batch-publish': () => batchPublish(),
  'batch-close': () => { batchReset(); closeSheet(); renderView(); },
  'set-lang': async (el) => {
    const code = el.dataset.v;
    if (code === getLang()) return;
    try { await setLang(code, { save: true }); } catch { toast('Could not load that language. Check your connection.', { force: true }); return; }
    applyStaticText();
    closePopovers();
    if (sheetRenderer) refreshSheet();
    renderView();
  },
  'toggle-verified': async (el) => {
    const mode = el.dataset.v;
    el.disabled = true;
    try {
      await cloud.setVerified(el.dataset.id, Boolean(mode), mode === 'family');
      await loadVerified(true);
      toast(mode ? 'Artist verified.' : 'Verification removed.', { force: true });
    } catch (e) { toast(e?.message || 'Could not change that. Try again.', { force: true }); }
    renderView();
  },
  'certificate-check': () => {
    const code = ($('#cert-code')?.value || '').trim().toUpperCase();
    certs.delete(code);
    location.hash = `certificate/${encodeURIComponent(code)}`;
  },
  'certificate-print': () => window.print(),
  'feat-apply': () => {
    if (!me) return;
    feat.error = ''; feat.sending = false;
    openSheet(featSheet);
  },
  'feat-send': async () => {
    if (feat.sending) return;
    feat.form = featForm();
    feat.error = applyProblem(feat.form);
    if (feat.error) return refreshSheet();
    feat.sending = true; refreshSheet();
    try {
      await cloud.applyToBeFeatured(feat.form.statement.trim(), safeLinks(feat.form.links));
      feat.form = null; feat.sending = false;
      closeSheet();
      toast(t('Application sent. We’ll let you know in your notifications.'), { force: true });
      loadFeat(true);
    } catch (e) {
      feat.sending = false; feat.error = e?.message || 'Couldn’t send your application.'; refreshSheet();
    }
  },
  'feat-withdraw': async () => {
    if (!confirm(t('Withdraw your application?'))) return;
    try { await cloud.withdrawFeaturedApplication(); toast(t('Application withdrawn.'), { force: true }); loadFeat(true); }
    catch (e) { toast(t(e?.message || 'Something went wrong.'), { force: true }); }
  },
  'feat-decide': async (el) => {
    const approve = el.dataset.v === '1';
    const note = document.getElementById(`feat-note-${el.dataset.id}`)?.value || '';
    el.disabled = true;
    try {
      await cloud.decideFeaturedApplication(el.dataset.id, approve, note);
      toast(approve ? 'Approved: they’re now a Founding artist.' : 'Declined. They can apply again in 30 days.', { force: true });
      await loadFounding(true);
      loadFeatQueue(true);
    } catch (e) { el.disabled = false; feat.queueError = e?.message || 'Something went wrong.'; renderView(); }
  },
  'toggle-founding': async (el) => {
    const on = el.dataset.v === '1';
    el.disabled = true;
    try {
      await cloud.setFounding(el.dataset.id, on);
      await loadFounding(true);
      toast(on ? 'Added to Founding artists.' : 'Removed from Founding artists.', { force: true });
    } catch (e) { toast(e?.message || 'Could not change that. Try again.', { force: true }); }
    renderView();
  },
  'tour-open': () => { tourStep = 0; openSheet(() => tourSheet(tourStep)); },
  'tour-next': (el) => { tourStep = Number(el.dataset.v) || 0; refreshSheet(); },
  'tour-done': () => { markWelcomed(); closeSheet(); location.hash = 'discover'; },
  'welcome-dismiss': () => { markWelcomed(); renderView(); },
  // Discovery loop and Taste Map (0030)
  'taste-pick': (el) => tastePick(el.dataset.v),
  'taste-voice-close': () => { taste.voiceClosed.add(tasteChoices().length); renderView(); },
  'taste-skip': () => { if (taste.busy) return; nextTastePair({ allowTest: false }); renderView(); },
  'taste-remove': async (el) => {
    const id = el.dataset.id;
    try {
      if (me) { await cloud.deleteTasteChoice(id); taste.choices = (taste.choices || []).filter((c) => c.id !== id); }
      else saveGuestChoices(loadGuestChoices().filter((c) => c.id !== id));
      toast(t('Pick removed.'), { force: true });
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
    renderView();
  },
  'taste-reset': async () => {
    if (!confirm(t('Remove all your picks and start your Taste Map again?'))) return;
    try {
      if (me) { await cloud.resetTaste(); taste.choices = []; } else clearGuestChoices();
      toast(t('Your Taste Map was reset.'), { force: true });
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
    renderView();
  },
  'taste-share': async (el) => {
    if (!me) return openSignIn();
    const on = /** @type {HTMLInputElement} */ (el).checked;
    try {
      taste.share = await cloud.setTasteSharing(on);
      toast(on ? t('Your Taste Map link is on.') : t('Your Taste Map link is off.'), { force: true });
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
    renderView();
  },
  'taste-share-copy': async () => {
    try { await navigator.clipboard.writeText($('#taste-share-url').value); toast(t('Link copied'), { force: true }); }
    catch { $('#taste-share-url')?.select(); }
  },
  'setup-skip': () => {
    try { localStorage.setItem(SETUP_SKIP_KEY(me.id), '1'); } catch { /* private mode: asked again next time */ }
    closeSheet();
  },
  'setup-save': async () => {
    if (!me || setup.busy) return;
    Object.assign(setup, { name: ($('#setup-name')?.value || '').trim(), country: $('#setup-country')?.value || setup.country,
      role: document.querySelector('#profile-setup input[name=setup-role]:checked')?.value || setup.role });
    const problems = validateProfileSetup(setup);
    const say = { 'Add your name.': t('Add your name.'), 'Keep your name under 40 characters.': t('Keep your name under 40 characters.'),
      'Choose a name of your own.': t('Choose a name of your own.'), 'Choose your country.': t('Choose your country.'), 'Choose Fan or Artist.': t('Choose Fan or Artist.') };
    if (problems.length) { setup.error = say[problems[0]] || problems[0]; refreshSheet(); return; }
    Object.assign(setup, { busy: true, error: '' });
    refreshSheet();
    const fields = { name: setup.name, country: setup.country };
    if (setup.role !== state.user.role) fields.role = setup.role;
    try {
      await cloud.updateProfile(fields);
      state.user = { ...state.user, ...fields };
      commit();
      setup.busy = false;
      closeSheet();
      if (setup.role === 'artist') { toast(t('Welcome, artist. Here’s how to set up your page.'), { force: true }); if (location.hash === '#welcome') renderView(); else location.hash = 'welcome'; }
      else { toast(t('Profile saved. Welcome to Abremi.'), { force: true }); renderView(); }
    } catch (e) {
      Object.assign(setup, { busy: false, error: e?.message || t('That didn’t work. Try again.') });
      refreshSheet();
    }
  },
  'feature-switch': async (el) => {
    const on = el.dataset.on === '1';
    if (!confirm(on ? 'Turn this feature on for everyone?' : 'Turn this feature off? The site goes back to how it was before.')) return;
    try { await cloud.setFeatureFlag(el.dataset.v, on); member.features = await cloud.featureFlags(); syncCatalog(); await loadNudity(); toast(on ? 'Turned on.' : 'Turned off.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not change it.', { force: true }); }
  },
  'join-artist': () => {
    if (!COMMUNITY) { location.hash = 'profile'; setTimeout(() => $('[data-act=set-role][data-v=artist]')?.click(), 300); return; }
    if (me) return becomeArtist();
    joinIntent.set();
    openSignIn();
  },
  'set-role-artist': () => (me ? becomeArtist() : ACTIONS['join-artist']()),
  'post-art': () => openPostArt(),
  'post-art-confirm': () => confirmPostArt(),
  'checklist-hide': () => {
    try { localStorage.setItem(CHECKLIST_HIDDEN_KEY, '1'); } catch { /* nothing to remember */ }
    toast('Hidden. Your steps are always at Profile → Getting started.', { force: true });
    renderView();
  },
  'share-card': async (el) => {
    const w = world.artworkById[el.dataset.id];
    try {
      const blob = await shareCard(w);
      const file = new File([blob], `${w.title.replace(/[^\w-]+/g, '-').slice(0, 40) || 'abremi'}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `${w.title} on Abremi` }); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast('Share card saved. Post it with a link to your Abremi page.', { force: true });
    } catch { toast('Could not make the card. Try again in a moment.', { force: true }); }
  },
  'checkout-buy': async (el) => {
    if (!me) return openSignIn();
    el.disabled = true;
    try { const { url } = await cloud.checkout('buy', { artworkId: el.dataset.id, lang: getLang() }); location.assign(url); }
    catch (e) { el.disabled = false; toast(e?.message || 'Could not start checkout.', { force: true }); }
  },
  'payouts-setup': async (el) => {
    // Read the country before redrawing (the redraw resets the box to the profile's country).
    const country = ($('#payout-country')?.value || '').trim().toUpperCase();
    if (country) sales.payoutCountry = country;
    sales.busy = 'payouts'; renderView();
    try { const { url } = await cloud.checkout(el.dataset.v === 'dashboard' ? 'dashboard' : 'onboard', { country: country || undefined }); location.assign(url); sales.payout = null; sales.orders = null; }
    catch (e) { toast(e?.message || 'Could not open payouts.', { force: true }); }
    sales.busy = ''; renderView();
  },
  'order-ship': async (el) => {
    const id = el.dataset.id;
    try { await cloud.markShipped(id, $(`#ship-carrier-${CSS.escape(id)}`)?.value || '', $(`#ship-tracking-${CSS.escape(id)}`)?.value || ''); sales.orders = null; toast('Marked as shipped. The buyer has been told.', { force: true }); renderView(); }
    catch (e) { toast(e?.message || 'Could not update it.', { force: true }); }
  },
  'order-delivered': async (el) => {
    try { await cloud.confirmDelivery(el.dataset.id); sales.orders = null; toast('Thanks. Enjoy your work.', { force: true }); renderView(); }
    catch (e) { toast(e?.message || 'Could not update it.', { force: true }); }
  },
  'order-dispute': async (el) => {
    const reason = prompt('What went wrong? A moderator will look at it with you and the artist.');
    if (reason == null) return;
    try { await cloud.openDispute(el.dataset.id, reason); sales.orders = null; toast('Reported. A moderator will be in touch.', { force: true }); renderView(); }
    catch (e) { toast(e?.message || 'Could not report it.', { force: true }); }
  },
  'dispute-resolve': async (el) => {
    const refund = el.dataset.v === 'refund';
    if (refund && !confirm('Approve a refund? Then refund the payment in the Stripe dashboard; Abremi records it automatically.')) return;
    try { await cloud.resolveDispute(el.dataset.id, refund, $(`#dispute-note-${CSS.escape(el.dataset.id)}`)?.value || null); toast('Decision recorded and both people told.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not record it.', { force: true }); }
  },
  'offer-open': (el) => {
    if (!me) return openSignIn();
    const w = world.artworkById[el.dataset.id];
    openSheet(() => `<form class="sheet-form" id="offer-form">
      <p class="eyebrow">Make an offer</p><h2 class="display-md" id="modal-title">${esc(w.title)}</h2>
      <p class="muted">${w.availability === 'on_request' ? 'Price on request.' : `Listed at ${esc(money(w.price))}.`} Your offer goes to the artist as a message. Nothing is charged; you agree the details together.</p>
      <div class="field-row"><label class="field"><span>Your offer</span><input id="offer-amount" type="number" min="1" step="1" inputmode="numeric" value="${w.price > 0 ? Math.round(w.price) : ''}"></label>
        <label class="field"><span>Currency</span><input id="offer-currency" maxlength="3" value="USD" autocapitalize="characters"></label></div>
      <label class="field"><span>Message</span><textarea id="offer-message" rows="3" maxlength="2000">Hello, I love “${esc(w.title)}” and would like to make an offer.</textarea></label>
      <p class="form-error" id="offer-error" role="alert" hidden></p>
      <div class="detail-actions">${PremiumButton('Send offer', { act: 'offer-send', attrs: `data-id="${esc(w.id)}"` })}</div></form>`);
  },
  'offer-send': async (el) => {
    const fail = (m) => { const e = $('#offer-error'); e.textContent = m; e.hidden = false; };
    const amount = Number($('#offer-amount')?.value);
    const currency = ($('#offer-currency')?.value || '').trim().toUpperCase();
    const message = ($('#offer-message')?.value || '').trim();
    if (!(amount > 0)) return fail('Enter your offer.');
    if (!/^[A-Z]{3}$/.test(currency)) return fail('Use a three-letter currency code, like USD.');
    if (message.length < 10) return fail('Write a little more (at least 10 characters).');
    el.disabled = true;
    try {
      const id = await cloud.sendOffer(el.dataset.id, amount, currency, message);
      closeSheet();
      toast('Offer sent. The artist will reply in your Inbox.', { force: true });
      loadInbox();
      location.hash = `inquiry/${id}`;
    } catch (e) { el.disabled = false; fail(e?.message || 'Could not send it.'); }
  },
  'watch-toggle': async (el) => {
    if (!me) return openSignIn();
    const id = el.dataset.id;
    const on = !loop.watches.has(id);
    try {
      await cloud.watchArtwork(id, on);
      if (on) loop.watches.add(id); else loop.watches.delete(id);
      toast(on ? 'You’ll be told if it becomes available.' : 'Removed from your waitlist.', { force: true });
      refresh();
    } catch (e) { toast(e?.message || 'Could not change it.', { force: true }); }
  },
  'buy-interest-toggle': async (el) => {
    if (!me) return openSignIn();
    const id = el.dataset.id;
    const on = !loop.buying.has(id);
    try {
      await cloud.setArtworkInterest(id, on);
      if (on) { loop.buying.add(id); loop.watches.add(id); } else loop.buying.delete(id);
      toast(on ? t('The artist can now see you’re interested. You’ll be told if it becomes available.') : t('Done. The artist no longer sees your interest.'), { force: true });
      refresh();
    } catch (e) { toast(e?.message || t('That didn’t work. Try again.'), { force: true }); }
  },
  'interest-write-open': (el) => {
    const w = world.artworkById[el.dataset.id];
    studio.writeTo = { artworkId: el.dataset.id, userId: el.dataset.user };
    openSheet(() => writeInterestedSheet({ title: w?.title || (studio.interest || []).find((x) => x.artwork === el.dataset.id)?.title || '', name: el.dataset.name }));
  },
  'interest-write-send': async () => {
    const f = studio.writeTo;
    const message = ($('#interest-write-message')?.value || '').trim();
    const err = $('#interest-write-error');
    if (!f) return;
    if (message.length < 10) { err.textContent = t('Write a little more (at least 10 characters)'); err.hidden = false; return; }
    try {
      const qid = await cloud.writeToInterested(f.artworkId, f.userId, message);
      studio.interest = undefined; studio.writeTo = null;
      closeSheet();
      toast(t('Sent. The conversation is in your inbox.'), { force: true });
      loadInbox();
      location.hash = `inquiry/${qid}`;
    } catch (e) { err.textContent = e?.message || t('That didn’t work. Try again.'); err.hidden = false; }
  },
  'interests-open': () => (me ? openSheet(interestsSheet) : openSignIn()),
  'interest-toggle': (el) => { const on = el.getAttribute('aria-pressed') !== 'true'; el.setAttribute('aria-pressed', String(on)); el.classList.toggle('is-on', on); },
  'interests-save': async (el) => {
    const picked = $$('#interests-form [data-act=interest-toggle][aria-pressed=true]').map((b) => b.dataset.v);
    const mediums = picked.filter((v) => /^[a-z]+$/.test(v));
    const regions = picked.filter((v) => /^[A-Z]{2}$/.test(v));
    const priceMax = Number($('#interest-price')?.value) || null;
    el.disabled = true;
    try {
      await cloud.setInterests({ mediums, regions, priceMax });
      loop.interests = { mediums, regions, price_max: priceMax };
      closeSheet();
      toast('Saved. Discover will lean toward these, with some surprises.', { force: true });
      renderView();
    } catch (e) { el.disabled = false; toast(e?.message || 'Could not save that.', { force: true }); }
  },
  // ——— Phase 7: the Guide ———
  'guide-open': () => openGuide(),
  'guide-close': () => closeGuide(),
  'guide-mode': (el) => {
    if (guide.busy) return;
    Object.assign(guide, { mode: el.dataset.v, view: 'chat', error: null });
    renderGuide();
  },
  'guide-settings': () => {
    guide.view = guide.view === 'settings' ? 'chat' : 'settings';
    if (guide.view === 'settings' && !guide.prefs && cloud?.guidePrefs) cloud.guidePrefs().then((p) => { guide.prefs = p; renderGuide(); }).catch(() => {});
    renderGuide();
  },
  'guide-prompt': (el) => guideSend(el.dataset.v),
  'guide-send': () => guideSend($('#guide-input')?.value),
  'guide-retry': () => { if (!guide.busy && guide.threads[guide.mode].at(-1)?.role === 'user') guideAsk(); },
  'guide-new': () => { if (guide.busy) return; guide.threads[guide.mode] = []; guide.error = null; renderGuide(); $('#guide-input')?.focus(); },
  'guide-prefs-save': async () => {
    const personalize = Boolean($('#guide-personalize')?.checked);
    const interests = ($('#guide-interests')?.value || '').trim();
    guide.prefsBusy = true; renderGuide();
    try {
      await cloud.setGuidePrefs(personalize, interests);
      Object.assign(guide, { prefs: { personalize, interests }, view: 'chat' });
      toast('Saved. Your next suggestions will use this.', { force: true });
    } catch (e) { toast(e?.message || 'Could not save that.', { force: true }); }
    guide.prefsBusy = false; renderGuide();
  },
  'guide-reset': async () => {
    if (!confirm('Reset personalization? This clears what you told the Guide you enjoy and what you did with its suggestions. Your follows, admirations and collections stay.')) return;
    try {
      await cloud.resetGuide();
      guide.prefs = { personalize: true, interests: '' };
      guide.threads = { visitor: [], artist: [], collector: [] };
      guide.view = 'chat';
      toast('Personalization reset.', { force: true });
      renderGuide();
    } catch (e) { toast(e?.message || 'Could not reset it.', { force: true }); }
  },
  'guide-search': (el) => {
    const term = el.dataset.v;
    if (window.matchMedia('(max-width: 760px)').matches) closeGuide();
    openSearch();
    const i = $('#search-input');
    if (i) { i.value = term; i.dispatchEvent(new Event('input')); }
  },
  // ——— Phase 6 ———
  'plan-checkout': async (el) => {
    if (isNativeApp()) return; // never sold in the iPhone app (Apple's in-app purchase rules)
    member.busy = el.dataset.v; renderView();
    try { const { url } = await cloud.billing('checkout', el.dataset.v); location.assign(url); }
    catch (e) { toast(e?.message || 'Payments are unavailable right now.', { force: true }); }
    member.busy = ''; renderView();
  },
  'plan-manage': async () => {
    if (isNativeApp()) return;
    member.busy = 'manage'; renderView();
    try { const { url } = await cloud.billing('portal'); location.assign(url); }
    catch (e) { toast(e?.message || 'Could not open your billing page.', { force: true }); }
    member.busy = ''; renderView();
  },
  'plan-badge': async (el) => {
    const show = el.getAttribute('aria-pressed') !== 'true';
    try {
      await cloud.setPlanBadge(show);
      member.mine = { ...member.mine, show_badge: show };
      member.badges = await cloud.planBadges().catch(() => member.badges);
      toast(show ? 'Your badge is shown on your artist page.' : 'Your badge is hidden.', { force: true });
      renderView();
    } catch (e) { toast(e?.message || 'Could not change it.', { force: true }); }
  },
  'gallery-open': () => (me ? openSheet(() => galleryForm(member.gallery)) : openSignIn()),
  'gallery-submit': async (el) => {
    const v = (k) => ($(`#gal-${k}`)?.value || '').trim();
    const fail = (msg) => { const e = $('#gal-error'); e.textContent = msg; e.hidden = false; };
    if (v('name').length < 2 || v('city').length < 2) return fail(t('Add the gallery’s name and city.'));
    if (!/^[A-Za-z]{2}$/.test(v('country'))) return fail(t('Use the two-letter country code, e.g. PT or US.'));
    if (!/^https:\/\/\S+$/.test(v('website'))) return fail(t('Add the gallery’s website (https://).'));
    el.disabled = true;
    try {
      const before = member.gallery?.status;
      await cloud.applyGallery({ name: v('name'), city: v('city'), country: v('country').toUpperCase(), website: v('website'), bio: v('bio') });
      member.gallery = await cloud.myGallery();
      closeSheet();
      toast(member.gallery?.status === 'verified' ? t('Saved.') : before === 'verified' ? t('Saved. The new name goes to a moderator for review.') : t('Sent. A moderator will check it.'), { force: true });
      renderView();
    } catch (e) { el.disabled = false; fail(/after 3 days/.test(e?.message || '') ? e.message : /check constraint/.test(e?.message || '') ? t('Check the details: the website must start with https://.') : e?.message || t('Could not send it.')); }
  },
  'gallery-review': async (el) => {
    try {
      await cloud.reviewGallery(el.dataset.id, el.dataset.v === 'verify', $(`#gal-note-${CSS.escape(el.dataset.id)}`)?.value || null);
      toast(el.dataset.v === 'verify' ? 'Gallery verified.' : 'Declined.', { force: true });
      await loadAdmin();
    } catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'plan-search': async () => {
    const query = ($('#plan-search')?.value || '').trim();
    if (query.length < 2) return toast('Type at least 2 letters.');
    try { member.planSearch = { query, results: await cloud.findMembers(query) }; renderView(); }
    catch (e) { toast(e?.message || 'Search failed.', { force: true }); }
  },
  'plan-grant': async (el) => {
    const id = el.dataset.id;
    const plan = $(`#grant-plan-${CSS.escape(id)}`)?.value;
    const until = $(`#grant-until-${CSS.escape(id)}`)?.value;
    el.disabled = true;
    try {
      await cloud.grantPlan(id, plan, until, $(`#grant-note-${CSS.escape(id)}`)?.value || null);
      toast('Plan granted. The member has been told.', { force: true });
      member.planSearch = { query: '', results: null };
      await loadAdmin();
    } catch (e) { el.disabled = false; toast(e?.message || 'Could not grant it.', { force: true }); }
  },
  'plan-revoke': async (el) => {
    if (!confirm(`Remove ${el.dataset.name}’s granted plan? They go back to Artist Free now.`)) return;
    try { await cloud.revokePlan(el.dataset.id, null); toast('Plan removed.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not remove it.', { force: true }); }
  },
  'invite-required': async (el) => {
    const on = el.dataset.v === 'on';
    if (on && !confirm('Require an invite code for new sign-ups? Existing members are not affected.')) return;
    try { await cloud.setInviteRequired(on); member.flags = await cloud.appFlags(); toast(on ? 'New sign-ups now need an invite code.' : 'Sign-ups are open.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not change it.', { force: true }); }
  },
  'invite-create': async () => {
    const uses = Number($('#invite-uses')?.value) || 0;
    const days = Number($('#invite-days')?.value) || 0;
    if (uses < 1 || uses > 500 || days < 1 || days > 365) return toast('Uses 1–500, valid for 1–365 days.');
    try {
      const code = await cloud.createInvite(uses, days, $('#invite-note')?.value || null);
      await loadAdmin();
      toast(`Invite code ${code} created.`, { force: true, duration: 5000 });
    } catch (e) { toast(e?.message || 'Could not create it.', { force: true }); }
  },
  'invite-link': async (el) => {
    const link = `${location.origin}${location.pathname}#join/${encodeURIComponent(el.dataset.v)}`;
    try { await navigator.clipboard.writeText(link); toast('Invite link copied.'); } catch { toast(link, { duration: 8000 }); }
  },
  'invite-copy': async (el) => {
    try { await navigator.clipboard.writeText(el.dataset.v); toast('Copied.'); } catch { toast(el.dataset.v, { duration: 6000 }); }
  },
  'invite-revoke': async (el) => {
    if (!confirm(`Revoke ${el.dataset.v}? It stops working right away.`)) return;
    try { await cloud.revokeInvite(el.dataset.v); toast('Revoked.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not revoke it.', { force: true }); }
  },
  'feedback-open': () => { closePopovers(); if (!COMMUNITY) return toast('Feedback needs an account.'); if (!me) return openSignIn(); member.feedbackKind = 'bug'; openSheet(() => feedbackSheet({ kind: member.feedbackKind })); },
  'feedback-kind': (el) => {
    member.feedbackKind = el.dataset.v;
    $$('#feedback-form [data-act=feedback-kind]').forEach((b) => { const on = b === el; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
  },
  'feedback-submit': async (el) => {
    const message = ($('#feedback-message')?.value || '').trim();
    if (message.length < 5) return toast(t('Tell us a little more (5 characters or more).'));
    el.disabled = true;
    try {
      await cloud.submitFeedback(member.feedbackKind, message, `#${location.hash.slice(1).split('?')[0]}`);
      closeSheet();
      toast(t('Thank you. The Abremi team will read it.'), { force: true });
    } catch (e) { el.disabled = false; toast(e?.message || t('Could not send it.'), { force: true }); }
  },
  'feedback-resolve': async (el) => {
    try { await cloud.resolveFeedback(el.dataset.id, null); toast('Resolved.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'admin-jump': (el) => { document.getElementById(el.dataset.v)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  'inquiry-kind': (el) => {
    $$('#inquiry-form [data-act=inquiry-kind]').forEach((b) => { const on = b === el; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    $('#inquiry-kind').value = el.dataset.v;
  },
  'send-inquiry': async (el) => {
    const f = radar.inquiryFor;
    const message = ($('#inquiry-message')?.value || '').trim();
    const fail = (msg) => { const e = $('#inquiry-error'); e.textContent = msg; e.hidden = false; };
    if (message.length < 10) return fail('Write a little more (at least 10 characters).');
    el.disabled = true;
    try {
      const id = await cloud.sendInquiry({ artworkId: f.artworkId, artistId: f.artworkId ? null : f.artistId, kind: $('#inquiry-kind').value, message });
      closeSheet();
      toast('Sent. The artist has been notified.', { force: true });
      loadInbox();
      location.hash = `inquiry/${id}`;
    } catch (e) { el.disabled = false; fail(e?.message || 'Could not send. Try again.'); }
  },
  'inbox-tab': (el) => { radar.tab = el.dataset.v; renderView(); },
  'member-message': (el) => {
    if (!me) return openSignIn();
    chats.sheet = { key: el.dataset.id, name: el.dataset.name || t('A member'), busy: false, error: '' };
    openSheet(() => messageSheetHTML(chats.sheet));
    setTimeout(() => $('#member-message-body')?.focus(), 50);
  },
  'member-message-send': async () => {
    const sh = chats.sheet;
    const body = ($('#member-message-body')?.value || '').trim();
    if (!sh || sh.busy) return;
    if (!body) { sh.error = t('Write a message first.'); refreshSheet(); return; }
    sh.busy = true;
    try {
      const id = await cloud.messageMember(sh.key, body);
      chats.sheet = null; chats.list = null; chats.threads.delete(id);
      closeSheet();
      location.hash = `chat/${id}`;
    } catch (e) {
      Object.assign(sh, { busy: false, error: e?.message || t('Your message wasn’t sent. Try again.') });
      refreshSheet();
      const box = $('#member-message-body'); if (box) box.value = body;
    }
  },
  'chat-send': async (el) => {
    const id = el.dataset.id;
    const body = ($('#chat-body')?.value || '').trim();
    if (!body) return;
    el.disabled = true;
    try { await cloud.sendMemberMessage(id, body); chats.threads.delete(id); chats.list = null; $('#chat-body').value = ''; renderView(); }
    catch (e) { el.disabled = false; toast(e?.message || t('Your message wasn’t sent. Try again.'), { force: true }); }
  },
  'chat-block': async (el) => {
    const on = el.dataset.v === 'on';
    if (on && !confirm(t('Block this member? Neither of you will be able to send messages, and they won’t find you in Search.'))) return;
    try { await cloud.blockThreadMember(el.dataset.id, on); toast(on ? t('Blocked.') : t('Unblocked.'), { force: true }); chats.threads.delete(el.dataset.id); chats.list = null; forgetSocial(); await loadBlocked(); renderView(); }
    catch (e) { toast(e?.message || t('Could not update.'), { force: true }); }
  },
  'chat-report': async (el) => {
    const reason = prompt(t('What’s wrong? A moderator will read this conversation.'));
    if (!reason || reason.trim().length < 3) return;
    try { await cloud.reportMemberThread(el.dataset.id, reason.trim()); toast(t('Reported. A moderator will review it.'), { force: true }); chats.threads.delete(el.dataset.id); renderView(); }
    catch (e) { toast(e?.message || t('Could not report.'), { force: true }); }
  },
  'chat-report-resolve': async (el) => {
    try { await cloud.resolveMemberThreadReport(el.dataset.id, el.dataset.v); toast('Done.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'send-reply': async (el) => {
    const id = $('#reply-form')?.dataset.id;
    const body = ($('#reply-body')?.value || '').trim();
    if (!body) return;
    el.disabled = true;
    try { await cloud.replyInquiry(id, body); threads.delete(id); renderView(); loadInbox(); }
    catch (e) { el.disabled = false; toast(e?.message || 'Could not send.', { force: true }); }
  },
  'inquiry-status': async (el) => {
    if (!confirm(el.dataset.v === 'declined' ? 'Decline this inquiry? They’ll see that you declined.' : 'Close this conversation?')) return;
    try { await cloud.setInquiryStatus(el.dataset.id, el.dataset.v); threads.delete(el.dataset.id); renderView(); loadInbox(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'inquiry-block': async (el) => {
    const on = el.dataset.v === 'on';
    if (on && !confirm('Block this member? Your open conversations with them are closed and they can’t contact you.')) return;
    try { await cloud.setBlock(el.dataset.id, on); toast(on ? 'Blocked.' : 'Unblocked.', { force: true }); threads.delete(el.dataset.id); renderView(); loadInbox(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'inquiry-report': async (el) => {
    const reason = prompt('What’s wrong? A moderator will read this conversation.');
    if (!reason || reason.trim().length < 3) return;
    try { await cloud.reportInquiry(el.dataset.id, reason.trim()); toast('Reported. A moderator will review it.', { force: true }); }
    catch (e) { toast(e?.message || 'Could not report.', { force: true }); }
  },
  'report-resolve': async (el) => {
    try { await cloud.resolveInquiryReport(el.dataset.id, el.dataset.v === 'close', null); toast('Done.', { force: true }); await loadAdmin(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'open-drop-form': () => {
    if (!me) return openSignIn();
    const works = (world.worksByArtist[myArtistId()] || []).filter((w) => w.member);
    openSheet(() => createDropForm(works.map((w) => ({ id: w.id, title: w.title }))));
  },
  'create-drop': async (el) => {
    const v = (k) => ($(`#drop-${k}`)?.value || '').trim();
    const ids = $$('#drop-form input[name=drop-work]:checked').map((x) => x.value);
    const fail = (msg) => { const e = $('#drop-error'); e.textContent = msg; e.hidden = false; };
    if (v('title').length < 3) return fail('Give the drop a title.');
    if (!ids.length) return fail('Choose at least one work.');
    if (!v('release')) return fail('Choose a release time.');
    el.disabled = true;
    try {
      const palette = await teaserPalette(world.artworkById[ids[0]]?.image).catch(() => null);
      const id = await cloud.createDrop({ title: v('title'), description: v('description'), releaseAt: new Date(v('release')).toISOString(), artworkIds: ids, palette });
      closeSheet();
      toast('Drop scheduled. Your followers have been notified.', { force: true });
      await refreshCommunity();
      loadDrops(true);
      location.hash = `drop/${id}`;
    } catch (e) { el.disabled = false; fail(e?.message || 'Could not schedule the drop.'); }
  },
  'drop-subscribe': async (el) => {
    try { await cloud.subscribeDrop(el.dataset.id, el.dataset.v === 'on'); dropDetails.delete(el.dataset.id); toast(el.dataset.v === 'on' ? 'We’ll notify you at the release.' : 'Notification removed.', { force: true }); renderView(); }
    catch (e) { toast(e?.message || 'Could not update.', { force: true }); }
  },
  'drop-cancel': async (el) => {
    if (!confirm('Cancel this drop? Its works become visible now, without a release announcement.')) return;
    try { await cloud.cancelDrop(el.dataset.id, null); dropDetails.delete(el.dataset.id); await refreshCommunity(); loadDrops(true); toast('Drop cancelled.', { force: true }); renderView(); }
    catch (e) { toast(e?.message || 'Could not cancel.', { force: true }); }
  },
  'studio-days': (el) => { studio.days = Number(el.dataset.v) || 30; studio.data = undefined; renderView(); },
  'open-link': (el) => { closePopovers(); if (el.dataset.id) location.hash = el.dataset.id; },
  'battle-game': (el) => {
    if (!featureOn('battle_games')) return;
    setGame(el.dataset.v);
    if (currentView() === 'battle') renderView(); else location.hash = 'battle';
  },
  'arena-tab': (el) => {
    arena.tab = el.dataset.v;
    if (arena.tab !== 'battles') loadArena(true);
    if (currentView() === 'battle') renderView(); else location.hash = 'battle';
  },
  'enter-competition': (el) => {
    const d = arena.details.get(el.dataset.v)?.data;
    if (!d) return;
    openSheet(() => enterSheet(d, eligibleWorks(d).map((w) => ({ id: w.id, title: w.title, html: `<span class="rank-thumb">${ArtImage(w)}</span>` }))));
  },
  'enter-with': async (el) => {
    el.disabled = true;
    try {
      await cloud.enterCompetition(el.dataset.v, el.dataset.id);
      closeSheet();
      toast('You’re in. Voting opens on schedule.', { force: true });
      loadAchievements();
      refreshCompetition(el.dataset.v);
    } catch (e) { el.disabled = false; toast(e?.message || 'Could not enter.', { force: true }); }
  },
  'withdraw-entry': async (el) => {
    if (!confirm('Withdraw your entry?')) return;
    try { await cloud.withdrawEntry(el.dataset.v); toast('Entry withdrawn.', { force: true }); refreshCompetition(el.dataset.v); }
    catch (e) { toast(e?.message || 'Could not withdraw.', { force: true }); }
  },
  'vote-entry': async (el) => {
    const id = route().param;
    if (!me) return openSignIn();
    el.disabled = true;
    try { await cloud.voteCompetition(id, el.dataset.v); toast('Vote saved. You can change it until voting closes.', { force: true }); refreshCompetition(id); }
    catch (e) { el.disabled = false; toast(e?.message || 'Could not save your vote.', { force: true }); }
  },
  'create-competition': async (el) => {
    const v = (k) => ($(`#comp-${k}`)?.value || '').trim();
    const iso = (k) => (v(k) ? new Date(v(k)).toISOString() : '');
    const fail = (msg) => { const e = $('#comp-error'); e.textContent = msg; e.hidden = false; };
    if (v('title').length < 3) return fail('Give it a title.');
    if (!(iso('open') && iso('voting') && iso('close')) || !(iso('open') < iso('voting') && iso('voting') < iso('close'))) return fail('Entries must open before voting, and voting must open before it closes.');
    el.disabled = true;
    try {
      await cloud.createCompetition({ kind: v('kind'), title: v('title'), brief: v('brief'), rules: v('rules'), category: v('category'), country: v('country'),
        entriesOpenAt: iso('open'), votingOpensAt: iso('voting'), votingClosesAt: iso('close') });
      toast('Competition created.', { force: true });
      await loadArena(true);
      renderView();
    } catch (e) { el.disabled = false; fail(e?.message || 'Could not create the competition.'); }
  },
  'cancel-competition': async (el) => {
    if (!confirm('Cancel this competition? Entrants keep their works; the competition ends without results.')) return;
    try { await cloud.cancelCompetition(el.dataset.v, null); toast('Competition cancelled.', { force: true }); await loadArena(true); renderView(); }
    catch (e) { toast(e?.message || 'Could not cancel.', { force: true }); }
  },
  'share-artwork': async (el) => {
    const w = world.artworkById[el.dataset.id];
    const url = shareURL('art', el.dataset.id);
    try {
      if (navigator.share) await navigator.share({ title: `${w?.title || 'Artwork'} on Abremi`, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', { force: true }); }
    } catch { /* share sheet dismissed */ }
  },
  'nudity-show': (el) => {
    if (!me) return openSignIn();
    nudity.shown.add(el.dataset.id);
    if (sheetRenderer) refreshSheet(); else renderView();
  },
  'edit-artwork': (el) => {
    const w = world.artworkById[el.dataset.id];
    if (w && isMine(w)) openSheet(() => artworkEditForm(w, { nudity: nudityOn() ? nudity.ids.has(w.id) : null }));
  },
  'save-artwork': async (el) => {
    const id = $('#artwork-edit-form')?.dataset.id;
    const w = world.artworkById[id];
    if (!w) return;
    const v = (k) => ($(`#edit-${k}`)?.value || '').trim();
    const fields = {
      title: v('title'), category: v('category'), style: v('style'), medium: v('medium'), year: Number(v('year')) || w.year,
      price: priceOrNull(v('price')), description: v('description'), dimensions: v('dimensions'), availability: v('availability'),
    };
    const fail = (msg) => { const e = $('#edit-error'); e.textContent = msg; e.hidden = false; };
    // Sold works keep their price on record; only Available needs one (0028).
    const problems = validateUpload({ title: fields.title, category: fields.category, style: fields.style, price: fields.price, year: fields.year, availability: fields.availability, fileType: 'image/webp', fileSize: 1 });
    if (problems.length) return fail(t(problems[0]));
    el.disabled = true;
    try {
      await cloud.updateArtwork(id, fields);
      const edition = Number(v('edition')) || null;
      if (cloud.setEdition && edition !== (w.editionSize || null)) await cloud.setEdition(id, edition);
      const marked = $('#edit-nudity');
      if (marked && cloud.setNudity && marked.checked !== nudity.ids.has(id)) { await cloud.setNudity(id, marked.checked); await loadNudity(); }
      await refreshCommunity();
      await loadSales();
      closeSheet();
      toast(t('Saved.'), { force: true });
      renderView();
    } catch (e) {
      el.disabled = false;
      fail(e?.message || t('Could not save. Try again.'));
    }
  },
  'edit-artist-profile': () => {
    if (COMMUNITY && !me) return openSignIn();
    portraitChoice = null;
    const mine = world.artistById[myArtistId()] || { name: state.user.name };
    openSheet(() => artistProfileForm({ ...mine, activeSince: activeSince.map[myArtistId()] || '' }));
  },
  'save-artist-profile': async (el) => {
    const v = (k) => ($(`#profile-${k}`)?.value || '').trim();
    const fields = { bio: v('bio'), statement: v('statement'), website: v('website'), instagram: v('instagram').replace(/^@/, ''), city: v('city') };
    const fail = (msg) => { const e = $('#profile-error'); e.textContent = msg; e.hidden = false; };
    const problem = validateArtistProfile(fields);
    if (problem) return fail(problem);
    const name = v('name');
    if (!name || PLACEHOLDER_NAME.test(name)) return fail(t('Add the name collectors will see on your page.'));
    const current = world.artistById[myArtistId()];
    el.disabled = true;
    try {
      if (name !== state.user.name) { await cloud.updateProfile({ name }); state.user.name = name; commit(); }
      let avatarPath = $('#portrait-remove')?.checked ? null : current?.avatarPath || null;
      if (portraitChoice) {
        const prepared = await prepareImage(portraitChoice);
        avatarPath = await cloud.uploadPortrait(prepared.thumb);
      }
      await cloud.updateArtistProfile({ ...fields, avatarPath });
      const since = v('since') ? Number(v('since')) : null;
      if (cloud.setActiveSince && since !== (activeSince.map[myArtistId()] ?? null)) { await cloud.setActiveSince(since); await loadActiveSince(true); }
      await refreshCommunity();
      closeSheet();
      toast(t('Your artist profile is updated.'), { force: true });
      renderView();
    } catch (e) {
      el.disabled = false;
      fail(e?.message || t('Could not save your profile. Try again.'));
    }
  },
  'share-movement': async (el) => {
    const url = shareURL('movement', el.dataset.id);
    const name = $('.movement-head h1')?.textContent || 'Abremi';
    try {
      if (navigator.share) await navigator.share({ title: `${name} on Abremi`, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', { force: true }); }
    } catch { /* share sheet dismissed */ }
  },
  'movement-more': () => { moves.limit += 24; renderView(); },
  'movement-edit': (el) => { clearMovementForm(); moves.edit = moves.admin?.find((m) => m.slug === el.dataset.id) || null; moves.error = ''; renderView(); $('#movement-form')?.scrollIntoView({ block: 'center' }); },
  'room-sound': () => toggleRoomSound(),
  'show-step': (el) => showGo(Number(el.dataset.dir) || 1),
  'show-restart': () => { shows.step.set(route().param, 0); renderView(); window.scrollTo({ top: 0 }); },
  'show-edit': (el) => {
    const s = shows.list?.find((x) => x.id === el.dataset.id);
    if (!s) return;
    Object.assign(shows, { edit: s, ids: [...s.artwork_ids], error: '' });
    renderView();
    $('#show-form')?.scrollIntoView({ block: 'start' });
  },
  'show-new': () => { Object.assign(shows, { edit: null, ids: [], error: '' }); renderView(); },
  'show-pick': (el) => showFormKeep(() => {
    const id = el.dataset.id;
    shows.ids = shows.ids.includes(id) ? shows.ids.filter((x) => x !== id) : shows.ids.length < 60 ? [...shows.ids, id] : shows.ids;
  }),
  'show-move': (el) => showFormKeep(() => {
    const i = shows.ids.indexOf(el.dataset.id), j = i + (Number(el.dataset.dir) || 0);
    if (i < 0 || j < 0 || j >= shows.ids.length) return;
    const ids = [...shows.ids]; [ids[i], ids[j]] = [ids[j], ids[i]]; shows.ids = ids;
  }),
  'show-save': async (el) => {
    const f = $('#show-form');
    const draft = { title: f.elements.title.value, intro: f.elements.intro.value.replace(/\r/g, ''), ids: shows.ids, published: f.elements.published.checked };
    const problem = showProblem(draft);
    if (problem) return showFormKeep(() => { shows.error = problem; });
    el.disabled = true;
    try {
      await cloud.saveCuratedShow({ id: shows.edit?.id || null, title: draft.title.trim(), intro: draft.intro.trim(), artworkIds: draft.ids, published: draft.published });
      Object.assign(shows, { edit: null, ids: [], error: '' });
      shows.list = await cloud.curatedShows();
      shows.at = Date.now();
      renderView();
      toast(t('Exhibition saved.'));
    } catch (e) {
      el.disabled = false;
      showFormKeep(() => { shows.error = e?.message || 'Could not save. Try again.'; });
    }
  },
  'show-delete': async (el) => {
    const s = shows.list?.find((x) => x.id === el.dataset.id);
    if (!s || !confirm(t('Delete the exhibition “{title}”? This can’t be undone.', { title: s.title }))) return;
    try {
      await cloud.deleteCuratedShow(s.id);
      if (shows.edit?.id === s.id) Object.assign(shows, { edit: null, ids: [], error: '' });
      shows.list = await cloud.curatedShows();
      renderView();
    } catch (e) { toast(e?.message || 'Could not delete. Try again.'); }
  },
  'welcome-go': (el) => { closeSheet(); location.hash = el.getAttribute('href').slice(1); },
  'welcome-close': () => closeSheet(),
  'movement-new': () => { clearMovementForm(); moves.edit = null; moves.error = ''; renderView(); },
  'movement-save': async (el) => {
    const f = $('#movement-form');
    const v = (k) => f.elements[k].value.trim();
    el.disabled = true;
    try {
      await cloud.saveMovement({ slug: v('slug'), name: v('name'), summary: f.elements.summary.value.replace(/\r/g, '').trim(), founder: v('founder'), year: v('year'),
        published: f.elements.published.checked });
      moves.admin = await cloud.adminMovements();
      moves.edit = null;
      moves.error = '';
      moves.at = 0;
      clearMovementForm();
      moves.pages.clear();
      toast('Movement saved', { force: true });
    } catch (e) {
      if (await repairIfStale(e)) return;
      moves.error = e?.message || 'Could not save the movement.';
    }
    renderView();
    $('#admin-movements')?.scrollIntoView({ block: 'start' });
  },
  'share-artist': async (el) => {
    const a = world.artistById[el.dataset.id];
    const url = shareURL('artist', el.dataset.id);
    try {
      if (navigator.share) await navigator.share({ title: `${a.name} on Abremi`, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', { force: true }); }
    } catch { /* share sheet dismissed */ }
  },
  'discover-cat': (el) => { discover.category = el.dataset.v; discover.styles = 6; renderView(); },
  'discover-more': () => { discover.styles += 6; renderView(); },
  'apply-role': (el) => sendApplication(el.dataset.v),
  'goto-profile': () => { closePopovers(); location.hash = 'profile'; },
  'withdraw-application': async (el) => {
    if (!confirm('Withdraw your application?')) return;
    try {
      await cloud.withdrawApplication(el.dataset.id);
      state.applications = await cloud.myApplications();
      commit();
      closeSheet();
      toast('Application withdrawn', { force: true });
      renderView();
    } catch (e) { toast(e?.message || 'Could not withdraw it.', { force: true }); }
  },
  'admin-reload': () => { adminData = null; renderView(); },
  'admin-decide': async (el) => {
    const approve = el.dataset.v === 'approve';
    const note = ($(`#note-${el.dataset.id}`)?.value || '').trim().slice(0, 500);
    if (!approve && !note && !confirm('Decline without a note? A short reason helps the applicant.')) return;
    el.disabled = true;
    try {
      await cloud.decideApplication(el.dataset.id, approve, note);
      toast(approve ? 'Approved: their new role is active' : 'Declined', { force: true });
      memberCache.clear();
      await loadAdmin();
    } catch (e) { el.disabled = false; toast(e?.message || 'Could not save the decision.', { force: true }); }
  },
  'admin-revoke': async (el) => {
    if (!confirm(`Remove ${el.dataset.name}'s verified role? Their past votes keep the weight they had.`)) return;
    try {
      await cloud.revokeRole(el.dataset.id, null);
      toast('Role removed', { force: true });
      memberCache.clear();
      await loadAdmin();
    } catch (e) { toast(e?.message || 'Could not remove the role.', { force: true }); }
  },
  'flag-resolve': async (el) => {
    const exclude = el.dataset.v === 'exclude';
    if (exclude && !confirm('Exclude these admirations from the rankings? They are kept, and the decision is recorded.')) return;
    try {
      const n = await cloud.resolveFlag(el.dataset.id, exclude, $(`#flag-note-${el.dataset.id}`)?.value || null);
      toast(exclude ? `${n} admiration${n === 1 ? '' : 's'} excluded from the rankings.` : 'Flag dismissed.', { force: true });
      await loadAdmin();
      refreshCommunity().then(() => renderView()).catch(() => {});
    } catch (e) { toast(e?.message || 'Could not update the flag.', { force: true }); }
  },
  'members-scope': (el) => { charts.memberCountry = el.dataset.v; renderView(); },
  'members-retry': () => { memberCache.delete(memberKey()); renderView(); },
  'members-season': (el) => { charts.memberSeason = el.dataset.v; renderView(); },
  'chart-expand': (el) => { charts.expanded = charts.expanded === el.dataset.v ? '' : el.dataset.v; renderView(); },
  'chart-country': (el) => { Object.assign(charts, { tab: 'countries', country: el.dataset.v, expanded: '' }); renderView(); window.scrollTo(0, 0); },
  'charts-goto': (el) => { Object.assign(charts, { tab: el.dataset.v, country: '', expanded: '' }); location.hash = 'charts'; },
  'add-to-collection': (el) => openSheet(() => addToCollectionSheet(el.dataset.id)),
  'new-collection': (el) => { newCollectionFor = el.dataset.id || null; openSheet(newCollectionSheet); setTimeout(() => $('#collection-name')?.focus(), 50); },
  'collection-preset': (el) => { const i = $('#collection-name'); i.value = el.dataset.v; i.focus(); },
  'collection-create': async (el) => {
    const name = ($('#collection-name')?.value || '').trim().slice(0, 60);
    if (!name) return toast(t('Give the collection a name.'), { force: true });
    const c = { id: `c${Date.now().toString(36)}`, name, private: $('#collection-private')?.checked !== false, ids: newCollectionFor ? [newCollectionFor] : [], at: Date.now() };
    if (syncedCollections()) {
      el.disabled = true;
      try {
        const row = await cloud.createCollection({ name, isPrivate: c.private });
        Object.assign(c, { id: row.id, server: true });
        if (newCollectionFor) await cloud.addToCollection(row.id, newCollectionFor);
        if (newCollectionFor && guide.pendingAdd === newCollectionFor) { guideEvent('collection_add', newCollectionFor); guide.pendingAdd = null; }
      } catch (e) {
        el.disabled = false;
        return toast(e?.message || 'Could not create the collection.', { force: true });
      }
    }
    state.collections.push(c);
    saveState(state);
    toast(`Created “${name}”${newCollectionFor ? ' with this work' : ''}`, { force: true });
    const back = newCollectionFor;
    newCollectionFor = null;
    checkAchievements();
    if (back) openSheet(() => addToCollectionSheet(back)); else closeSheet();
    renderView();
  },
  'collection-toggle': (el) => {
    const c = state.collections.find((x) => x.id === el.dataset.v);
    if (!c) return;
    const id = el.dataset.id;
    const adding = !c.ids.includes(id);
    if (adding && guide.pendingAdd === id) { guideEvent('collection_add', id); guide.pendingAdd = null; }
    c.ids = adding ? [id, ...c.ids] : c.ids.filter((x) => x !== id);
    saveState(state);
    if (c.server) remote(() => (adding ? cloud.addToCollection(c.id, id) : cloud.removeFromCollection(c.id, id)));
    checkAchievements();
    refresh();
  },
  'open-user-collection': (el) => openSheet(() => userCollectionSheet(el.dataset.v), { wide: true }),
  'collection-private': (el) => {
    const c = state.collections.find((x) => x.id === el.dataset.v);
    if (!c) return;
    c.private = !c.private;
    saveState(state);
    if (c.server) remote(() => cloud.updateCollection(c.id, { isPrivate: c.private }));
    if (c.server && !c.private) toast('Shared: anyone with the link can see this collection.', { force: true });
    refresh();
  },
  'share-collection': async (el) => {
    const c = state.collections.find((x) => x.id === el.dataset.v) || sharedCollections.get(el.dataset.v)?.data;
    // With the collection_share switch on, a link that shows the collection in previews (api/share.js).
    const url = featureOn('collection_share') && /^[0-9a-f-]{36}$/i.test(el.dataset.v)
      ? `${location.origin}/collection/${encodeURIComponent(el.dataset.v)}`
      : `${location.origin}${location.pathname}#collection/${encodeURIComponent(el.dataset.v)}`;
    try {
      if (navigator.share) await navigator.share({ title: `${c?.name || 'A collection'} on Abremi`, url });
      else { await navigator.clipboard.writeText(url); toast('Link copied', { force: true }); }
    } catch { /* share sheet dismissed */ }
  },
  'edit-collection': (el) => {
    const c = state.collections.find((x) => x.id === el.dataset.v);
    if (c) openSheet(() => collectionEditForm(c));
  },
  'save-collection': (el) => {
    const c = state.collections.find((x) => x.id === el.dataset.v);
    const name = ($('#collection-edit-name')?.value || '').trim();
    if (!c) return;
    if (!name) return toast(t('Give the collection a name.'), { force: true });
    c.name = name.slice(0, 60);
    c.description = ($('#collection-edit-description')?.value || '').trim().slice(0, 500);
    saveState(state);
    if (c.server) remote(() => cloud.updateCollection(c.id, { name: c.name, description: c.description }));
    sharedCollections.delete(c.id);
    closeSheet();
    renderView();
  },
  'collection-delete': (el) => {
    const c = state.collections.find((x) => x.id === el.dataset.v);
    if (!c || !confirm(`Delete the collection “${c.name}”? The works stay on Abremi.`)) return;
    state.collections = state.collections.filter((x) => x !== c);
    saveState(state);
    if (c.server) remote(() => cloud.deleteCollection(c.id));
    closeSheet();
    renderView();
  },
  buy: (el) => {
    const w = world.artworkById[el.dataset.id];
    if (!w) return;
    if (w.original) return openSheet(() => originalInquirySheet(w));
    if (w.sample) return toast('Sample works aren’t for sale.');
    if (COMMUNITY) return openInquiry({ artworkId: w.id }); // no simulated purchases with real accounts
    openSheet(() => buySheet(w.id));
  },
  contact: (el) => (world.artistById[el.dataset.id]?.original ? openSheet(() => originalInquirySheet(null))
    : world.artistById[el.dataset.id]?.sample ? toast('Sample artists can’t be contacted.')
    : COMMUNITY ? openInquiry({ artistId: el.dataset.id, kind: 'commission' }) : openSheet(() => contactSheet(el.dataset.id))),
  review: (el) => {
    const id = el.dataset.id;
    if (state.reviews.some((r) => r.artworkId === id)) return toast('You have already reviewed this work.');
    openSheet(() => reviewSheet(id));
  },
  star: (el) => {
    const n = Number(el.dataset.n);
    $('#stars').dataset.rating = n;
    $$('#stars button').forEach((b, i) => { b.classList.toggle('is-on', i < n); b.setAttribute('aria-checked', String(i + 1 === n)); });
  },
  'submit-review': (el) => {
    const id = el.dataset.id;
    const rating = Number($('#stars').dataset.rating || 0);
    if (!rating) return toast('Choose a star rating first.');
    const text = $('#review-text').value.trim().slice(0, 500);
    state.reviews.push({ artworkId: id, rating, text, at: Date.now() });
    const d = ensureDelta(id);
    d.reviews.count++;
    d.reviews.ratingSum += rating;
    state.taste = updateTaste(state.taste, world.artworkById[id], 'review');
    commit();
    remote(() => cloud.addReview(id, rating, text), 'Your review was not published. Try again.');
    toast(`Review published · +${ROLE_WEIGHTS.critic * 2 * (rating / 5)} influence`);
    openSheet(() => artworkSheet(id), { wide: true });
    renderView();
  },
  follow: (el) => {
    const id = el.dataset.id;
    const tally = COMMUNITY && me ? (state.community.followerDeltas[id] ||= emptyRoleCounts()) : null;
    if (state.follows[id]) {
      if (tally) tally[state.follows[id]] = Math.max(0, (tally[state.follows[id]] || 0) - 1);
      delete state.follows[id];
    } else {
      state.followMeta[id] = { at: Date.now(), followersAt: followersTotal(id) };
      state.follows[id] = state.user.role;
      if (tally) tally[state.user.role]++;
      state.taste = { ...state.taste, artists: { ...state.taste.artists, [id]: (state.taste.artists[id] || 0) + 1.5 } };
      toast(`Following ${world.artistById[id].name}`);
      if (COMMUNITY && !me) setTimeout(() => nudgeSignIn('follows'), 2500);
    }
    commit();
    if (COMMUNITY && me && !world.artistById[id]?.isMe) remote(() => cloud.setFollow(id, Boolean(state.follows[id])));
    refresh();
  },
  sponsor: (el) => {
    if (world.artistById[el.dataset.id]?.sample) return toast('Sample artists can’t be sponsored.');
    if (COMMUNITY) return openInquiry({ artistId: el.dataset.id, kind: 'sponsorship' });
    state.messages.push({ artistId: el.dataset.id, text: '[sponsorship request]', at: Date.now() });
    commit();
    updateNotificationDot();
    toast(`Sponsorship request sent to ${world.artistById[el.dataset.id].name}`);
  },
  'send-message': (el) => {
    const text = $('#msg').value.trim();
    if (!text) return toast('Write a message first.');
    const artistId = el.dataset.artist || world.artworkById[el.dataset.id].artistId;
    state.messages.push({ artistId, artworkId: el.dataset.id || null, text: text.slice(0, 1000), at: Date.now() });
    commit();
    updateNotificationDot();
    toast(`Message sent to ${world.artistById[artistId].name}`);
    closeSheet();
  },
  purchase: (el) => {
    const w = world.artworkById[el.dataset.id];
    const b = checkoutBreakdown(w.price);
    state.purchases.push({ artworkId: w.id, price: b.price, fee: b.fee, at: Date.now() });
    setReaction(w, 'super');
    toast(`“${w.title}” is now in your collection`);
    refresh();
  },
  vote: (el) => vote(Number(el.dataset.i)),
  'chart-tab': (el) => { Object.assign(charts, { tab: el.dataset.v, expanded: '', country: '' }); renderView(); },
  'chart-cat': (el) => { charts.category = el.dataset.v; charts.expanded = ''; renderView(); },
  'home-cat': (el) => { homeFeed.category = el.dataset.v; renderView(); },
  'home-mode': (el) => { homeFeed.mode = el.dataset.v; renderView(); },
  'explore-cat': (el) => { explore.category = el.dataset.v; explore.limit = 24; renderView(); },
  'explore-clear': (el) => { explore[el.dataset.v] = ''; renderView(); },
  'explore-more': () => { explore.limit += 24; renderView(); },
  'artists-cat': (el) => { artistsView.category = el.dataset.v; artistsView.limit = artistsPage(); renderView(); },
  'artists-more': () => { artistsView.limit += artistsPage(); renderView(); },
  'open-collection': (el) => openSheet(() => collectionSheet(el.dataset.v), { wide: true }),
  'open-style': (el) => { Object.assign(explore, { style: el.dataset.v, country: '', category: '', limit: 24 }); location.hash = 'explore'; },
  'open-country': (el) => { Object.assign(explore, { country: el.dataset.v, style: '', category: '', limit: 24 }); location.hash = 'explore'; },
  'set-role': (el) => {
    const next = el.dataset.v;
    if (next === state.user.role) return;
    if (COMMUNITY) {
      if (!me) return openSignIn();
      if (next === 'critic' || next === 'collector') return openSheet(() => applySheet(next));
      const before = state.user.role;
      state.user.role = next;
      commit();
      renderView();
      pendingWrites++;
      cloud.updateProfile({ role: next })
        .then(() => toast(`You’re now ${/^[AEIOU]/.test(role().label) ? 'an' : 'a'} ${role().label}. Your votes count ×${role().weight}.`))
        .catch((e) => { state.user.role = before; commit(); renderView(); toast(e?.message || 'Could not change your role.'); })
        .finally(() => { pendingWrites--; });
      return;
    }
    state.user.role = next;
    commit();
    toast(`You’re now ${/^[AEIOU]/.test(role().label) ? 'an' : 'a'} ${role().label}. Your votes count ×${role().weight}.`);
    renderView();
  },
  'scan-sample': () => scanSample(),
  'original-inquire': (el) => {
    const w = el.dataset.id ? world.artworkById[el.dataset.id] : null;
    openSheet(() => originalInquirySheet(w));
    if (COMMUNITY && !contact.loaded) loadContact().then(() => { if (sheetRenderer) refreshSheet(); });
  },
  about: () => openSheet(aboutSheet),
  reset: () => {
    if (!confirm(COMMUNITY ? 'Clear the data stored on this device? Your account is not affected.' : 'Reset all demo data on this device?')) return;
    const community = state.community;
    state = resetState();
    if (COMMUNITY) state.community = community || emptyCommunity();
    battlePair = null; battleOutcome = null; lastBattle = null; lastScan = null;
    Object.assign(friendLink, { code: '', joined: 0, error: '' });
    if (me) return resync().then(renderView);
    commit();
    renderView();
  },
  'sign-in': () => openSignIn(),
  'delete-artwork': (el) => deleteArtwork(el.dataset.id),
  'pwa-install': async () => {
    closePopovers();
    const result = await pwa.install();
    if (result === 'ios') openSheet(iosInstallSheet);
    else if (result === 'unavailable') toast('Use your browser’s menu and choose “Install app” or “Add to Home Screen”.', { duration: 4000 });
  },
  'pwa-update': () => pwa.applyUpdate(),
  'send-link': () => sendLink(),
  'verify-code': () => verifyCode(),
  'confirm-link': () => confirmLink(),
  'auth-back': () => { Object.assign(auth, { stage: 'email', error: '' }); refreshSheet(); },
  'auth-password': () => { Object.assign(auth, { stage: 'password', error: '', busy: false }); refreshSheet(); },
  'password-sign-in': () => passwordSignIn(),
  'sign-out': () => signOut(),
  'close-sheet': () => closeSheet(),
  'close-sheet-go': (el) => { closeSheet(); location.hash = el.dataset.href || '#plans'; },
  // ——— 0036: paid tiers ———
  'drop-early': async (el) => {
    try {
      const works = await cloud.earlyAccessWorks();
      openSheet(() => earlyAccessSheet(works, { image: storageImage, dropId: el.dataset.id || null }), { wide: true });
    } catch (e) { if (!e?.planRequired) toast(e?.message || 'Could not open early access.', { force: true }); }
  },
  'tier-relist': async (el) => {
    el.disabled = true;
    try {
      await cloud.setWorkListed(el.dataset.id, true);
      toast('Listed again.', { force: true });
      member.tier = await cloud.myTier().catch(() => member.tier);
      refreshCommunity().catch(() => {});
    } catch (e) { if (!e?.planRequired) toast(e?.message || 'Could not list it.', { force: true }); }
    renderView();
  },
  'image-use-open': () => {
    if (!me) return;
    const id = myArtistId();
    openSheet(() => imageUseSheet(imageUseOf(id).policy));
  },
  'image-use-set': async (el) => {
    const policy = el.dataset.v || null;
    try {
      await cloud.setImageUse(policy);
      imageUse.set(myArtistId(), { policy, loading: false, at: Date.now() });
      toast(policy ? t('Saved. It now shows on your page and under your works.') : t('Cleared.'), { force: true });
      closeSheet();
      renderView();
    } catch (e) { toast(e?.message || t('That didn’t save. Try again.'), { force: true }); }
  },
  'open-search': () => openSearch(),
  'close-search': () => closeSearch(),
  'search-term': (el) => { const i = $('#search-input'); i.value = el.dataset.v; i.dispatchEvent(new Event('input')); i.focus(); },
  'search-open': (el) => {
    closeSearch();
    if (el.dataset.kind === 'artist') openArtist(el.dataset.id);
    else openSheet(() => artworkSheet(el.dataset.id), { wide: true });
  },
  'toggle-notifications': (el) => togglePopover('notifications', el),
  'toggle-menu': (el) => togglePopover('menu', el),
  'toggle-lang': (el) => togglePopover('lang-menu', el),
};

// Forms here are driven by their buttons' actions; pressing Enter must never reload the page.
// (Inline onsubmit handlers are blocked by the Content-Security-Policy, so this lives here.)
document.addEventListener('submit', (e) => e.preventDefault());

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (e.target.closest('button, [data-act]')) lastActAt = Date.now(); // a press: a paid-tier refusal may open its wall
  if (!e.target.closest('.popover-wrap')) closePopovers();
  if (e.target.closest('.popover a')) closePopovers();
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el, e);
});

document.addEventListener('change', (e) => {
  // Shop filter panel: each tick updates the real count on "Show N artworks" without redrawing the panel.
  const group = e.target.dataset?.filterGroup;
  if (group && e.target.closest('#shop-filters')) {
    if (group === 'sort') shop.draftSort = e.target.value;
    else shop.draft = toggleFilter(shop.draft, group, e.target.value);
    const n = filterWorks(shopBase(), shop.draft, listedPrice).length;
    const apply = $('[data-act="shop-filters-apply"]');
    if (apply) { apply.disabled = !n; apply.textContent = n ? tn(n, 'Show {n} artwork', 'Show {n} artworks') : t('No artworks match'); }
    return;
  }
  if (e.target.id === 'comp-kind') { arena.adminKind = e.target.value; renderView(); return; }
  if (e.target.id === 'member-photo-file' || e.target.id === 'member-cover-file') {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) return toast('Choose a photo.', { force: true });
    const url = URL.createObjectURL(file);
    if (e.target.id === 'member-photo-file') { memberPhotoChoice = file; $('#member-photo-preview').innerHTML = `<span class="avatar avatar-xl has-photo"><img src="${url}" alt=""></span>`; }
    else { memberCoverChoice = file; $('#member-cover-preview').innerHTML = `<img src="${url}" alt="">`; }
    return;
  }
  if (e.target.id !== 'portrait-file') return;
  const file = e.target.files?.[0];
  if (!file) return;
  if (!/^image\//.test(file.type)) return toast('Choose a photo.', { force: true });
  portraitChoice = file;
  const url = URL.createObjectURL(file);
  $('#portrait-preview').innerHTML = `<span class="avatar avatar-xl has-photo"><img src="${url}" alt=""></span>`;
});
function batchField(e) {
  const k = e.target.dataset?.k;
  const where = e.target.dataset?.batch;
  if (!k || where == null) return;
  if (where === 'all') batch.defaults[k] = e.target.value;
  else if (batch.items[Number(where)]) { batch.items[Number(where)][k] = e.target.value; batch.items[Number(where)].error = ''; }
}
document.addEventListener('change', (e) => {
  batchField(e);
  if (e.target.id === 'batch-files' && e.target.files?.length) batchAddFiles(e.target.files);
  if (e.target.id === 'batch-own') batch.own = e.target.checked;
});
document.addEventListener('input', (e) => {
  batchField(e);
  const count = e.target.id ? document.getElementById(`${e.target.id}-count`) : null;
  if (count?.dataset.max) count.textContent = `${e.target.value.length} / ${count.dataset.max}`;
  if (e.target.id === 'apply-statement') $('#apply-count').textContent = `${e.target.value.trim().length} / 1500`;
  if (e.target.id === 'show-search') showSearch(e.target.value);
});

// The Guide: count what people do with its suggestions (before the action runs), and grow the text box.
$('#guide')?.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  const card = e.target.closest('[data-guide-ref], .guide-search-row, .guide-text');
  if (!el || !card) return;
  const id = el.dataset.id || el.dataset.v;
  const act = el.dataset.act;
  if (act === 'artwork') guideEvent('artwork_click', id);
  else if (act === 'artist') guideEvent('artist_visit', id);
  else if (act === 'follow' && !state.follows[id]) guideEvent('follow', id);
  else if (act === 'guide-search') guideEvent('search', id);
  else if (act === 'add-to-collection') guide.pendingAdd = id;
}, true);
$('#guide')?.addEventListener('input', (e) => {
  if (e.target.id !== 'guide-input') return;
  guide.input = e.target.value;
  e.target.style.height = 'auto';
  e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
});

document.addEventListener('keydown', (e) => {
  const typing = e.target.matches('input, textarea, select');
  if (e.key === 'Escape') {
    if (!$('#search').hidden) return closeSearch();
    if (sheetRenderer) return closeSheet();
    if (guide.open) return closeGuide();
    return closePopovers();
  }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'guide-input') { e.preventDefault(); return guideSend(e.target.value); }
  if (typing) return;
  if (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); return openSearch(); }
  // Artwork page upgrade: the arrow keys go through the artist's works.
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && featureOn('artwork_details') && $('#search').hidden
    && ((sheetRenderer && sheetArtworkId) || (!sheetRenderer && currentView() === 'art'))) { e.preventDefault(); return artStepBy(e.key === 'ArrowLeft' ? -1 : 1); }
  if (sheetRenderer || !$('#search').hidden) return;
  const view = currentView();
  if (view === 'show' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); return showGo(e.key === 'ArrowLeft' ? -1 : 1); }
  if (view === 'battle') {
    if (e.key === 'ArrowLeft') vote(0);
    if (e.key === 'ArrowRight') vote(1);
  }
  if (view === 'hall' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); hallGo(e.key === 'ArrowLeft' ? -1 : 1); }
  if (view === 'swipe') {
    const kind = { ArrowLeft: 'pass', ArrowRight: 'like', ArrowUp: 'super' }[e.key];
    if (kind) { e.preventDefault(); swipeCommit(kind); }
    if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); swipeUndo(); }
  }
});

// Keep focus inside an open modal.
document.addEventListener('focusin', (e) => {
  const open = !$('#search').hidden ? $('#search') : sheetRenderer ? $('#sheet') : null;
  if (open && !open.contains(e.target)) $('button, input', open)?.focus({ preventScroll: true });
});

window.addEventListener('scroll', () => $('#nav').classList.toggle('is-scrolled', window.scrollY > 8), { passive: true });
window.addEventListener('hashchange', navigate);
// Artwork page upgrade: swipe the picture left or right for the artist's next or previous work.
let artSwipe = null;
document.addEventListener('touchstart', (e) => {
  const p = e.touches[0];
  artSwipe = e.touches.length === 1 && featureOn('artwork_details') && e.target.closest?.('.detail-art') && p.clientX > 24 ? { x: p.clientX, y: p.clientY } : null;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!artSwipe) return;
  const p = e.changedTouches[0], dx = p.clientX - artSwipe.x;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(p.clientY - artSwipe.y)) artStepBy(dx < 0 ? 1 : -1);
  artSwipe = null;
}, { passive: true });
// Exhibitions: swipe the wall left or right to move through the show.
let showSwipe = null;
document.addEventListener('touchstart', (e) => {
  const p = e.touches[0];
  showSwipe = e.touches.length === 1 && e.target.closest?.('.show-room .show-wall') && p.clientX > 24 ? { x: p.clientX, y: p.clientY } : null;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!showSwipe) return;
  const p = e.changedTouches[0], dx = p.clientX - showSwipe.x;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(p.clientY - showSwipe.y)) showGo(dx < 0 ? 1 : -1);
  showSwipe = null;
}, { passive: true });
// Installed app: there is no browser Back, so a swipe in from the left edge goes back.
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let swipeStart = null;
if (standalone) {
  document.addEventListener('touchstart', (e) => { const p = e.touches[0]; swipeStart = e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const p = e.changedTouches[0];
    if (isBackSwipe(swipeStart, { x: p.clientX, y: p.clientY }) && (sheetRenderer || subPage(route().name, route().param))) goBack();
    swipeStart = null;
  }, { passive: true });
}
// Tapping the tab you are already on (or the Abremi logo on the home page) goes back to the top of it.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('.tabbar a, .nav-links a, .nav .brand');
  if (a && a.getAttribute('href') === (location.hash || (pathView() ? null : '#home'))) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' }); }
});
// Daily Masterpiece countdowns tick each second; at midnight the next masterpiece is revealed.
setInterval(() => {
  const els = document.querySelectorAll('[data-countdown]');
  for (const el of els) {
    const left = Number(el.dataset.countdown) - Date.now();
    el.textContent = formatCountdown(left);
    if (left <= 0 && !sheetRenderer) { renderView(); break; }
  }
}, 1000);
/** Opens an app link's target: a view ('#art/…'), a path page ('/privacy') or Home (''). */
function openAppLink(target) {
  if (target.startsWith('/')) { if (location.pathname !== target) location.assign(target); return; }
  const hash = target || '#home';
  if (pathView()) { location.assign(`/${hash}`); return; } // leave /privacy etc. for the view
  if (location.hash !== hash) location.hash = hash.slice(1); else renderView();
}
initNative();
onPushTap((link) => { location.hash = link; });
// An abremi.app link opened the app (version 1.1+), e.g. from an email: show it here, not in Safari.
onAppLink((hash) => {
  if (!/^#signin\?/.test(hash)) return openAppLink(hash);
  history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`);
  takeSignInLink();
  if (auth.stage !== 'link') return;
  if (me) { Object.assign(auth, { stage: 'email', tokenHash: '' }); return toast(t('You’re already signed in.'), { force: true }); }
  if (cloud) openSheet(signInSheet); // otherwise start-up opens it once connected
});
pwa = initPWA({
  toast,
  report: (message) => reportError(message, 'pwa'),
  onChange: () => {
    const view = currentView();
    if (!sheetRenderer && (view === 'home' || view === 'profile')) renderView();
    else { const m = $('#menu-install'); if (m) m.hidden = !pwa.status().available; }
  },
});
// Load the visitor's language before the first page is drawn.
try { await setLang(detectLang()); } catch { await setLang('en'); }
applyStaticText();
takeSignInLink();
if (history.state?.abremiDepth === undefined) history.replaceState({ ...(history.state || {}), abremiDepth: 0 }, '');
lastDepth = navDepth();
renderView();
connectCommunity();
