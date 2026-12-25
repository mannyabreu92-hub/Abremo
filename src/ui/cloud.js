// Community backend (Supabase). Every call the app makes to the server goes through this
// adapter, so the UI can be tested against a stand-in with the same methods.

// supabase-js 2.45.4 (MIT), served from this site rather than a CDN so the app runs only code we ship
// (and a strict Content-Security-Policy can allow scripts from 'self' only). See src/vendor/.
const SUPABASE_JS = new URL('../vendor/supabase.js', import.meta.url).href;

/** @returns {Promise<any>} the supabase-js UMD global */
function loadSupabase() {
  const g = /** @type {any} */ (self);
  if (g.supabase?.createClient) return Promise.resolve(g.supabase);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SUPABASE_JS;
    s.onload = () => (g.supabase?.createClient ? resolve(g.supabase) : reject(new Error('Sign-in library failed to start')));
    s.onerror = () => reject(new Error('Could not load the sign-in library'));
    document.head.append(s);
  });
}

const toUser = (session) => (session?.user ? { id: session.user.id, email: session.user.email || '' } : null);

/** The server turned the sign-in away as expired (e.g. the device's clock is behind, so it never refreshed). */
export const EXPIRED_SESSION = /exp"? claim|jwt expired|token (has |is )?expired|invalid jwt/i;

let onExpired = null; // set by createSupabaseCloud: refreshes the sign-in

export function check({ data, error }) {
  if (error && EXPIRED_SESSION.test(error.message || '')) {
    onExpired?.();
    throw Object.assign(new Error('Your sign-in had expired and has been renewed. Please try again.'), { cause: error });
  }
  if (error) throw Object.assign(new Error(error.message || 'Request failed'), { cause: error, planRequired: planRequired(error) });
  return data;
}

/**
 * A paid-tier refusal from the database (0036): hint 'plan_required:<tier>:<feature>'.
 * @param {{ hint?: string } | null | undefined} error
 * @returns {{ tier: string, feature: string } | undefined}
 */
export function planRequired(error) {
  const m = /^plan_required:(pro|elite):([a-z_]+)$/.exec(error?.hint || '');
  return m ? { tier: m[1], feature: m[2] } : undefined;
}

export async function createSupabaseCloud(url, key) {
  const { createClient } = await loadSupabase();
  const sb = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
  });
  let user = null;

  // The library refreshes the sign-in by the device's clock. When the server says it has expired
  // anyway (a clock that is behind, a laptop that slept), refresh it and try once more.
  const fresh = async (run) => {
    const first = await run();
    if (!first?.error || !EXPIRED_SESSION.test(first.error.message || '')) return first;
    const { error } = await sb.auth.refreshSession();
    if (error) return { data: null, error: { message: 'Your sign-in has expired. Sign out and sign in again.' } };
    return run();
  };
  onExpired = () => { sb.auth.refreshSession().catch(() => {}); };
  const rawRpc = sb.rpc.bind(sb);
  sb.rpc = (...args) => fresh(() => rawRpc(...args));
  const rawFrom = sb.storage.from.bind(sb.storage);
  sb.storage.from = (bucketName) => {
    const b = rawFrom(bucketName);
    const rawUpload = b.upload.bind(b);
    b.upload = (...args) => fresh(() => rawUpload(...args));
    return b;
  };

  return {
    kind: 'supabase',

    async init() {
      const { data } = await sb.auth.getSession();
      user = toUser(data.session);
      return user;
    },

    onAuth(cb) {
      sb.auth.onAuthStateChange((event, session) => {
        user = toUser(session);
        cb(user, event);
      });
    },

    /** Sends the sign-in email. New accounts may need an invite code (checked by the database). */
    async sendLink(email, invite = '') {
      const emailRedirectTo = `${location.origin}${location.pathname}`;
      const options = { emailRedirectTo, shouldCreateUser: true, ...(invite ? { data: { invite: invite.trim().toUpperCase() } } : {}) };
      const { error } = await sb.auth.signInWithOtp({ email, options });
      if (error && /database error|invite/i.test(error.message || '')) throw new Error('Abremi is invite-only right now. Enter a valid invite code to join.');
      check({ data: null, error });
    },

    /** 0043: the App Store review account signs in with a password (members use the emailed code). */
    async signInWithPassword(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(/invalid|credentials|not confirmed/i.test(error.message || '') ? 'Email or password is incorrect.' : error.message || 'Could not sign in.');
      user = toUser(data.session);
      return user;
    },

    async verifyCode(email, token) {
      const data = check(await sb.auth.verifyOtp({ email, token, type: 'email' }));
      user = toUser(data.session);
      return user;
    },

    /** The email's button: a one-time hash, used only when the person taps "Sign in" on Abremi (mail scanners only open the page). */
    async verifyLink(tokenHash) {
      const data = check(await sb.auth.verifyOtp({ token_hash: tokenHash, type: 'email' }));
      user = toUser(data.session);
      return user;
    },

    async signOut() {
      check(await sb.auth.signOut());
      user = null;
    },

    // ——— Critic & Collector applications ———
    async applyForRole(role, statement, links) {
      return check(await sb.rpc('apply_for_role', { p_role: role, p_statement: statement, p_links: links }));
    },
    async withdrawApplication(id) {
      check(await sb.rpc('withdraw_role_application', { p_id: id }));
    },
    async myApplications() {
      if (!user) return [];
      return check(await sb.from('role_applications').select('id, role, status, decision_note, created_at, decided_at').order('created_at', { ascending: false }));
    },
    async isAdmin() {
      return user ? Boolean(check(await sb.rpc('is_admin'))) : false;
    },
    async adminQueue() {
      return check(await sb.rpc('admin_role_queue'));
    },
    async decideApplication(id, approve, note) {
      return check(await sb.rpc('decide_role_application', { p_id: id, p_approve: approve, p_note: note || null }));
    },
    async verifiedMembers() {
      return check(await sb.rpc('admin_verified_members'));
    },
    async revokeRole(userId, note) {
      check(await sb.rpc('revoke_role', { p_user: userId, p_note: note || null }));
    },

    /** Top Collectors, Critics and Discoverers (display names and scores only). */
    async leaderboards(country = null, { season = null, medium = null } = {}) {
      const args = { p_country: country, p_limit: 50 };
      if (season) args.p_season = season;
      if (medium) args.p_medium = medium;
      return check(await sb.rpc('member_leaderboards', args));
    },
    /** Your daily Art Battle streak: { current, best, today, grace_used }. */
    async myBattleStreak() {
      return user ? check(await sb.rpc('my_battle_streak')) : null;
    },

    async snapshot() {
      return check(await sb.rpc('community_snapshot'));
    },

    /** The earlier hourly chart to compare rankings against: { hour, taken_at, snapshot } or null. */
    async chartBaseline() {
      return check(await sb.rpc('chart_baseline'));
    },

    /**
     * Live updates: calls onChange when community totals change (the database bumps a public
     * pulse row; no individual vote is sent), and onStatus(true/false) as the connection comes and goes.
     */
    /** @param {() => void} onChange @param {(connected: boolean) => void} [onStatus] */
    onPulse(onChange, onStatus = () => {}) {
      sb.channel('abremi-pulse')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'community_pulse' }, () => onChange())
        .subscribe((status) => onStatus(status === 'SUBSCRIBED'));
    },

    async profile() {
      const row = check(await sb.rpc('ensure_profile'));
      return Array.isArray(row) ? row[0] : row;
    },

    async mine() {
      if (!user) return { reactions: [], follows: [], reviews: [] };
      const [reactions, follows, reviews] = await Promise.all([
        sb.from('reactions').select('artwork_id, kind, role'),
        sb.from('follows').select('artist_id, role'),
        sb.from('reviews').select('artwork_id, rating, body, created_at').eq('user_id', user.id),
      ]);
      return { reactions: check(reactions), follows: check(follows), reviews: check(reviews) };
    },

    async setReaction(artworkId, kind) {
      if (kind) check(await sb.from('reactions').upsert({ artwork_id: artworkId, kind }, { onConflict: 'user_id,artwork_id' }));
      else check(await sb.from('reactions').delete().eq('artwork_id', artworkId));
    },

    async setFollow(artistId, on) {
      if (on) check(await sb.from('follows').upsert({ artist_id: artistId }, { onConflict: 'user_id,artist_id', ignoreDuplicates: true }));
      else check(await sb.from('follows').delete().eq('artist_id', artistId));
    },

    async addReview(artworkId, rating, body) {
      check(await sb.from('reviews').insert({ artwork_id: artworkId, rating, body }));
    },

    async vote(winnerId, loserId) {
      const rows = check(await sb.rpc('cast_battle_vote', { p_winner: winnerId, p_loser: loserId }));
      return Array.isArray(rows) ? rows[0] : rows;
    },

    /** Feature switches (0029): { key: true/false }. Older databases have none, so everything stays off. */
    async featureFlags() {
      const { data, error } = await sb.rpc('feature_flags');
      return error ? {} : (data || {});
    },
    // ——— Discovery loop and Taste Map (0030) ———
    async recordTasteChoice(winner, loser) { return check(await sb.rpc('record_taste_choice', { p_winner: winner, p_loser: loser })); },
    async importTasteChoices(choices) { return check(await sb.rpc('import_taste_choices', { p_choices: choices })); },
    async myTasteChoices() { return check(await sb.rpc('my_taste_choices')) || []; },
    async deleteTasteChoice(id) { check(await sb.rpc('delete_taste_choice', { p_id: id })); },
    async resetTaste() { check(await sb.rpc('reset_taste')); },
    async setTasteSharing(on) { return check(await sb.rpc('set_taste_sharing', { p_on: on })); },
    async myTasteShare() { return check(await sb.rpc('my_taste_share')); },
    async publicTasteMap(shareId) { return check(await sb.rpc('public_taste_map', { p_share: shareId })); },
    // 0032: an artist's stated wish for how images of their work may be reused (credit / ask / none)
    async imageUse(artistId) { return (check(await sb.from('artist_image_use').select('policy').eq('artist_id', artistId).maybeSingle()))?.policy || null; },
    async setImageUse(policy) { return check(await sb.rpc('set_image_use', { p_policy: policy })); },
    // 0033: purchase interest (an explicit choice to let the artist see your name; also joins the waitlist)
    async setArtworkInterest(id, on) { return check(await sb.rpc('set_artwork_interest', { p_artwork: id, p_on: on })); },
    async myInterest() { if (!user) return []; const { data, error } = await sb.from('artwork_interest').select('artwork_id'); if (error) throw error; return (data || []).map((r) => r.artwork_id); },
    async artistInterest() { return check(await sb.rpc('artist_interest')) || []; },
    async writeToInterested(artworkId, userId, message) { return check(await sb.rpc('write_to_interested', { p_artwork: artworkId, p_user: userId, p_message: message })); },
    // 0031: contextual rankings (totals only; never who)
    async risingThisWeek() { return check(await sb.rpc('rising_this_week')); },
    async audienceRanking(ids) { return check(await sb.rpc('audience_ranking', { p_ids: ids })); },
    async adminFeatureFlags() { return check(await sb.rpc('admin_feature_flags')); },
    async setFeatureFlag(key, on) { check(await sb.rpc('admin_set_feature_flag', { p_key: key, p_on: on })); },

    async updateProfile(fields) {
      if (!user) throw new Error('Sign in first');
      return check(await sb.from('profiles').update(fields).eq('id', user.id).select().single());
    },

    /** Public URL prefix for images in the artworks bucket. */
    storageBase: `${url.replace(/\/+$/, '')}/storage/v1/object/public/artworks/`,

    /** Upload the full image and thumbnail into the artist's own folder, then publish. */
    async publishArtwork({ image, thumb, width, height, title, category, style, medium, year, price }) {
      if (!user) throw new Error('Sign in first');
      const bucket = sb.storage.from('artworks');
      const id = crypto.randomUUID();
      const ext = image.type === 'image/webp' ? 'webp' : 'jpg';
      const imagePath = `${user.id}/${id}.${ext}`;
      const thumbPath = `${user.id}/${id}-thumb.${ext}`;
      const opts = (blob) => ({ contentType: blob.type, cacheControl: '31536000', upsert: false });
      check(await bucket.upload(imagePath, image, opts(image)));
      try {
        check(await bucket.upload(thumbPath, thumb, opts(thumb)));
        return check(await sb.rpc('publish_artwork', {
          p_title: title, p_category: category, p_style: style, p_medium: medium || '', p_year: year, p_price: price,
          p_image_path: imagePath, p_thumb_path: thumbPath, p_width: width, p_height: height,
        }));
      } catch (e) {
        await bucket.remove([imagePath, thumbPath]).catch(() => {});
        throw e;
      }
    },

    /** Upload a portrait into the artist's own folder; returns its storage path. */
    async uploadPortrait(blob) {
      if (!user) throw new Error('Sign in first');
      const path = `${user.id}/portrait-${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
      check(await sb.storage.from('artworks').upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false }));
      return path;
    },

    // ——— Invite friends (0052; switch invite_friends): your link's code and a count of who joined (never who) ———
    async myFriendLink() { return check(await sb.rpc('my_friend_link')); },
    async claimFriendLink(code) { return user ? check(await sb.rpc('claim_friend_link', { p_code: code })) : false; },
    // ——— Exhibitions (0056; switch curated_shows) ———
    async curatedShows() { return check(await sb.rpc('curated_shows_list')) || []; },
    async saveCuratedShow({ id = null, title, intro = '', artworkIds = [], published = false }) {
      return check(await sb.rpc('admin_save_curated_show', { p_id: id, p_title: title, p_intro: intro, p_artwork_ids: artworkIds, p_published: published }));
    },
    async deleteCuratedShow(id) { check(await sb.rpc('admin_delete_curated_show', { p_id: id })); },
    // ——— Welcome screen (0057; switch welcome_screen) ———
    async welcomeDue() { return user ? Boolean(check(await sb.rpc('welcome_due'))) : false; },
    async markWelcomeSeen() { if (user) check(await sb.rpc('mark_welcome_seen')); },

    // ——— Member pages (0046; switch member_pages) ———
    async memberPage(key) { return check(await sb.rpc('member_page', { p_key: key })); },
    async myPageKey() { return user ? check(await sb.rpc('my_page_key')) : null; },
    async setMemberPage({ bio = '', avatarPath = null, coverPath = null, isPublic = true }) {
      return check(await sb.rpc('set_member_page', { p_bio: bio, p_avatar_path: avatarPath, p_cover_path: coverPath, p_public: isPublic }));
    },

    // ——— Find members and message them (0048; switch member_messages) ———
    async searchMembers(query) { return user ? check(await sb.rpc('search_members', { p_query: query })) || [] : []; },
    async messageMember(key, body) { return check(await sb.rpc('message_member', { p_key: key, p_body: body })); },
    async sendMemberMessage(threadId, body) { check(await sb.rpc('send_member_message', { p_thread: threadId, p_body: body })); },
    async memberThreads() { return user ? check(await sb.rpc('my_member_threads')) || [] : []; },
    async memberThread(threadId) { return check(await sb.rpc('member_thread', { p_thread: threadId })); },
    async blockThreadMember(threadId, on) { check(await sb.rpc('block_thread_member', { p_thread: threadId, p_block: on })); },
    async reportMemberThread(threadId, reason) { check(await sb.rpc('report_member_thread', { p_thread: threadId, p_reason: reason })); },
    async adminMemberThreadReports() { return check(await sb.rpc('admin_member_thread_reports')) || []; },
    async resolveMemberThreadReport(id, status) { check(await sb.rpc('resolve_member_thread_report', { p_id: id, p_status: status })); },

    async updateArtistProfile({ bio, statement, website, instagram, city, avatarPath }) {
      return check(await sb.rpc('update_artist_profile', {
        p_bio: bio, p_statement: statement, p_website: website, p_instagram: instagram, p_city: city, p_avatar_path: avatarPath || null,
      }));
    },

    async updateArtwork(id, { title, category, style, medium, year, price, description, dimensions, availability }) {
      return check(await sb.rpc('update_artwork', {
        p_id: id, p_title: title, p_category: category, p_style: style, p_medium: medium || '', p_year: year, p_price: price,
        p_description: description || '', p_dimensions: dimensions || '', p_availability: availability || 'available',
      }));
    },

    // ——— Collections (private unless the owner shares them) ———
    async myCollections() {
      if (!user) return { collections: [], items: [] };
      const [collections, items] = await Promise.all([
        sb.from('collections').select('id, name, description, is_private, created_at').eq('owner_id', user.id).order('created_at'),
        sb.from('collection_items').select('collection_id, artwork_id, added_at, collections!inner(owner_id)').eq('collections.owner_id', user.id),
      ]);
      return { collections: check(collections), items: check(items).map(({ collection_id, artwork_id, added_at }) => ({ collection_id, artwork_id, added_at })) };
    },
    async createCollection({ name, description = '', isPrivate = true }) {
      return check(await sb.from('collections').insert({ name, description: description || null, is_private: isPrivate }).select('id, name, description, is_private, created_at').single());
    },
    async updateCollection(id, fields) {
      const row = {};
      if ('name' in fields) row.name = fields.name;
      if ('description' in fields) row.description = fields.description || null;
      if ('isPrivate' in fields) row.is_private = fields.isPrivate;
      check(await sb.from('collections').update(row).eq('id', id));
    },
    async deleteCollection(id) {
      check(await sb.from('collections').delete().eq('id', id));
    },
    async addToCollection(id, artworkId) {
      check(await sb.from('collection_items').upsert({ collection_id: id, artwork_id: artworkId }, { onConflict: 'collection_id,artwork_id', ignoreDuplicates: true }));
    },
    async removeFromCollection(id, artworkId) {
      check(await sb.from('collection_items').delete().eq('collection_id', id).eq('artwork_id', artworkId));
    },
    /** A shared collection (or your own private one). null when it's private or doesn't exist. */
    async publicCollection(id) {
      return check(await sb.rpc('public_collection', { p_id: id }));
    },
    // ——— Phase 2A: achievements and ranking integrity ———
    async achievementDefinitions() {
      return check(await sb.from('achievement_definitions').select('code, audience, label, criteria, sort').order('sort'));
    },
    async myAchievements() {
      return user ? check(await sb.rpc('my_achievements')) : [];
    },
    async artistAchievements(artistId) {
      return check(await sb.rpc('artist_achievements', { p_artist_id: artistId }));
    },
    /** 0041: an artist's daily worldwide rank, oldest first: [{ d, r, c, s }]. */
    async rankHistory(artistId, days = 90) {
      return check(await sb.rpc('artist_rank_history', { p_artist: artistId, p_days: days })) || [];
    },
    async integrityQueue() {
      return check(await sb.rpc('admin_integrity_queue'));
    },
    async resolveFlag(id, exclude, note) {
      return check(await sb.rpc('resolve_integrity_flag', { p_id: id, p_exclude: exclude, p_note: note || null }));
    },
    // ——— Phase 2B: Artist Arena and Creative Challenges ———
    async arena() {
      return check(await sb.rpc('arena'));
    },
    async competition(id) {
      return check(await sb.rpc('competition_detail', { p_id: id }));
    },
    async createCompetition({ kind, title, brief, rules, category, country, entriesOpenAt, votingOpensAt, votingClosesAt }) {
      return check(await sb.rpc('create_competition', {
        p_kind: kind, p_title: title, p_brief: brief || '', p_rules: rules || '', p_category: category || '', p_country: country || '',
        p_entries_open_at: entriesOpenAt, p_voting_opens_at: votingOpensAt, p_voting_closes_at: votingClosesAt,
      }));
    },
    async cancelCompetition(id, note) {
      check(await sb.rpc('cancel_competition', { p_id: id, p_note: note || null }));
    },
    async enterCompetition(id, artworkId) {
      return check(await sb.rpc('enter_competition', { p_competition: id, p_artwork: artworkId }));
    },
    async withdrawEntry(id) {
      check(await sb.rpc('withdraw_entry', { p_competition: id }));
    },
    async voteCompetition(id, entryId) {
      check(await sb.rpc('cast_competition_vote', { p_competition: id, p_entry: entryId }));
    },
    /** Follows create news (0050): sends today's rank milestone alerts if no one has yet. */
    async notifyRankMoves() {
      if (!user) return 0;
      return check(await sb.rpc('notify_rank_moves'));
    },
    async notifications() {
      if (!user) return [];
      return check(await sb.from('notifications').select('id, kind, title, link, created_at, read_at').order('created_at', { ascending: false }).limit(50));
    },
    /** Which groups of alerts you get: { new_work, auctions, saved_works, social }. */
    async alertSettings() {
      return user ? check(await sb.rpc('my_alert_settings')) : null;
    },
    async setAlertSettings(changes) {
      return check(await sb.rpc('set_alert_settings', { p: changes }));
    },
    /** Push notifications in the iPhone app (0045): this phone gets the signed-in member's alerts. */
    async registerPushDevice(token) {
      return check(await sb.rpc('register_push_device', { p_token: token }));
    },
    async unregisterPushDevice(token) {
      return check(await sb.rpc('unregister_push_device', { p_token: token }));
    },
    /** The public contact address from the server's settings (0027), or null when none is set. */
    async contactEmail() {
      try { return check(await sb.rpc('public_contact'))?.email || null; } catch { return null; }
    },
    // ——— Movements (0026) ———
    /** Published founded movements: [{ slug, name, summary, founded_year, founder_artist_id, founder_name, works, artists }]. */
    async movements() {
      return check(await sb.rpc('movements_list')) || [];
    },
    /** One movement with its works, or null (unpublished ones only for moderators). */
    async movementPage(slug) {
      return check(await sb.rpc('movement_page', { p_slug: slug }));
    },
    /** [{ artwork_id, movement, name }] for every visible tagged work. */
    async movementTags() {
      return check(await sb.rpc('movement_tags')) || [];
    },
    /** Tag your own work with a published movement; null removes the tag. */
    async setArtworkMovement(artworkId, slug) {
      check(await sb.rpc('set_artwork_movement', { p_artwork: artworkId, p_movement: slug || null }));
    },
    async adminMovements() {
      return check(await sb.rpc('admin_movements')) || [];
    },
    async saveMovement({ slug, name, summary, founder, year, published }) {
      return check(await sb.rpc('admin_save_movement', { p_slug: slug, p_name: name, p_summary: summary || '', p_founder: founder || null,
        p_year: year ? Number(year) : null, p_published: Boolean(published) }));
    },
    async markNotificationsRead() {
      if (user) check(await sb.rpc('mark_notifications_read'));
    },
    // ——— Phase 3: Studio analytics ———
    /** events: [{ k, t }] (impression | artwork_view | profile_visit). Guests pass their device key. */
    async recordEvents(events, guestKey) {
      return check(await sb.rpc('record_events', { p_events: events, p_guest_key: user ? null : guestKey }));
    },
    async studio(days) {
      return check(await sb.rpc('studio_analytics', { p_days: days }));
    },
    async weeklyReports() {
      return check(await sb.rpc('my_weekly_reports'));
    },
    // ——— Phase 4: Collector Radar ———
    async sendInquiry({ artworkId = null, artistId = null, kind, message }) {
      if (kind === 'collaboration') return check(await sb.rpc('send_artist_message', { p_artist: artistId, p_message: message }));
      return check(await sb.rpc('send_inquiry', { p_artwork: artworkId, p_artist: artistId, p_kind: kind, p_message: message }));
    },
    // ——— Community (0022): posts, comments, likes, reports ———
    async socialFeed({ scope = 'all', artistId = null, before = null, limit = 20 } = {}) {
      return check(await sb.rpc('social_feed', { p_scope: scope, p_artist: artistId, p_before: before, p_limit: limit }));
    },
    async socialPost(id) {
      return check(await sb.rpc('social_post', { p_id: id }));
    },
    /** A photo (artists only) goes into the member's own folder first; it is removed again if posting fails. */
    async createPost({ body = '', image = null, artworkId = null }) {
      if (!user) throw new Error('Sign in first');
      let path = null;
      const bucket = sb.storage.from('artworks');
      if (image) {
        path = `${user.id}/post-${crypto.randomUUID()}.${image.type === 'image/webp' ? 'webp' : 'jpg'}`;
        check(await bucket.upload(path, image, { contentType: image.type, cacheControl: '31536000', upsert: false }));
      }
      try {
        return check(await sb.rpc('create_post', { p_body: body, p_image_path: path, p_artwork: artworkId || null }));
      } catch (e) {
        if (path) await bucket.remove([path]).catch(() => {});
        throw e;
      }
    },
    async deletePost(id) {
      const image = check(await sb.rpc('delete_post', { p_id: id }));
      if (image) await sb.storage.from('artworks').remove([image]).catch(() => {});
    },
    async setPostLike(id, on) {
      return check(await sb.rpc('set_post_like', { p_id: id, p_on: on }));
    },
    async comments({ postId = null, artworkId = null }) {
      return check(await sb.rpc('social_comments', { p_post: postId, p_artwork: artworkId }));
    },
    async addComment({ postId = null, artworkId = null, body }) {
      return check(await sb.rpc('add_comment', { p_post: postId, p_artwork: artworkId, p_body: body }));
    },
    async deleteComment(id) {
      check(await sb.rpc('delete_comment', { p_id: id }));
    },
    // ——— Auctions (0023), test mode only: nothing is charged ———
    async auctions({ status = 'live', artistId = null, limit = 30 } = {}) {
      return check(await sb.rpc('auctions_list', { p_status: status, p_artist: artistId, p_limit: limit }));
    },
    async auction(id) {
      return check(await sb.rpc('auction', { p_id: id }));
    },
    async createAuction({ artworkId, startCents, reserveCents = null, endsAt, currency = 'USD' }) {
      return check(await sb.rpc('create_auction', { p_artwork: artworkId, p_start_cents: startCents, p_reserve_cents: reserveCents, p_ends_at: endsAt, p_currency: currency }));
    },
    async cancelAuction(id) {
      check(await sb.rpc('cancel_auction', { p_id: id }));
    },
    async placeBid(id, amountCents) {
      return check(await sb.rpc('place_bid', { p_id: id, p_amount_cents: amountCents }));
    },
    async confirmAuctionWin(id) {
      check(await sb.rpc('confirm_auction_win', { p_id: id }));
    },
    async offerNextBidder(id) {
      return check(await sb.rpc('offer_next_bidder', { p_id: id }));
    },
    async reportContent(kind, id, reason) {
      check(await sb.rpc('report_content', { p_kind: kind, p_id: id, p_reason: reason }));
    },
    // 0034: reporting artworks and artist pages
    async reportWork(kind, id, reason, details) { check(await sb.rpc('report_work', { p_kind: kind, p_id: id, p_reason: reason, p_details: details || '' })); },
    async workReports() { return check(await sb.rpc('admin_work_reports')) || []; },
    async resolveWorkReport(kind, id, action) { check(await sb.rpc('resolve_work_report', { p_kind: kind, p_id: id, p_action: action })); },
    async contentReports() {
      return check(await sb.rpc('admin_content_reports'));
    },
    async resolveContentReport(kind, id, hide) {
      check(await sb.rpc('resolve_content_report', { p_kind: kind, p_id: id, p_hide: hide }));
    },
    async replyInquiry(id, body) {
      check(await sb.rpc('reply_inquiry', { p_id: id, p_body: body }));
    },
    async setInquiryStatus(id, status) {
      check(await sb.rpc('set_inquiry_status', { p_id: id, p_status: status }));
    },
    async markInquiryRead(id) {
      check(await sb.rpc('mark_inquiry_read', { p_id: id }));
    },
    async inquiries() {
      return user ? check(await sb.rpc('my_inquiries')) : [];
    },
    async inquiryThread(id) {
      return check(await sb.rpc('inquiry_thread', { p_id: id }));
    },
    async setBlock(inquiryId, on) {
      check(await sb.rpc('set_block', { p_inquiry: inquiryId, p_block: on }));
    },
    /** 0042: block or unblock any member; block the author of a post or comment; the people you blocked. */
    async blockMember(userId, on) {
      check(await sb.rpc('block_member', { p_user: userId, p_block: on }));
    },
    async blockAuthor(kind, id) {
      check(await sb.rpc('block_author', { p_kind: kind, p_id: id }));
    },
    async blockedMembers() {
      return user ? check(await sb.rpc('my_blocked_members')) || [] : [];
    },
    /** 0042: { blocker: null | reason } — whether this account can be deleted right now. */
    async accountDeletionCheck() {
      return check(await sb.rpc('my_account_deletion_check')) || { blocker: null };
    },
    /** 0042: delete your uploaded files (your own storage folder), then the account and everything tied to it. */
    async deleteMyAccount() {
      if (!user) throw new Error('Sign in first');
      const { blocker } = await this.accountDeletionCheck();
      if (blocker) throw Object.assign(new Error(blocker), { blocker: true });
      const bucket = sb.storage.from('artworks');
      for (;;) {
        const files = check(await bucket.list(user.id, { limit: 1000 })) || [];
        const paths = files.filter((f) => f.id).map((f) => `${user.id}/${f.name}`);
        if (!paths.length) break;
        check(await bucket.remove(paths));
        if (files.length < 1000) break;
      }
      check(await sb.rpc('delete_my_account', { p_confirm: 'DELETE' }));
      await sb.auth.signOut({ scope: 'local' }).catch(() => {});
      user = null;
    },
    async reportInquiry(id, reason) {
      check(await sb.rpc('report_inquiry', { p_id: id, p_reason: reason }));
    },
    async inquiryReports() {
      return check(await sb.rpc('admin_inquiry_reports'));
    },
    async resolveInquiryReport(id, close, note) {
      check(await sb.rpc('resolve_inquiry_report', { p_id: id, p_close: close, p_note: note || null }));
    },
    async collectorInterest() {
      return check(await sb.rpc('collector_interest'));
    },
    // ——— Phase 4: Drops ———
    async drops() {
      return check(await sb.rpc('drops_overview'));
    },
    async drop(id) {
      return check(await sb.rpc('drop_detail', { p_id: id }));
    },
    async createDrop({ title, description, releaseAt, artworkIds, palette = null }) {
      return check(await sb.rpc('create_drop', { p_title: title, p_description: description || '', p_release_at: releaseAt, p_artworks: artworkIds, p_teaser: artworkIds[0], p_teaser_palette: palette }));
    },
    async cancelDrop(id, note) {
      check(await sb.rpc('cancel_drop', { p_id: id, p_note: note || null }));
    },
    async subscribeDrop(id, on) {
      check(await sb.rpc('subscribe_drop', { p_id: id, p_on: on }));
    },
    async scheduledWorks() {
      return user ? check(await sb.rpc('my_scheduled_works')) : [];
    },
    // ——— Phase 5: Career Coach (server function api/coach.js), Passport, Opportunities ———
    async coachUsage() {
      return user ? check(await sb.rpc('coach_usage')) : null;
    },
    /** Asks the Coach (the AI runs on the server; the database checks limits). Returns { text, basedOn }. */
    async coach(tool, { artworkId = null, opportunityId = null } = {}) {
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Sign in first');
      const res = await fetch('api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ tool, artworkId, opportunityId }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'The Coach is unavailable right now.');
      return out;
    },
    async passport(artistId) {
      return check(await sb.rpc('artist_passport', { p_artist: artistId }));
    },
    async myExhibitions() {
      if (!user) return [];
      return check(await sb.from('exhibitions').select('id, kind, title, venue, city, start_date, end_date, link, status, review_note').eq('owner_id', user.id).order('start_date', { ascending: false }));
    },
    async submitExhibition({ kind, title, venue, city, country, start, end, link }) {
      return check(await sb.rpc('submit_exhibition', { p_kind: kind, p_title: title, p_venue: venue, p_city: city || null, p_country: country || null, p_start: start, p_end: end || null, p_link: link }));
    },
    async deleteExhibition(id) {
      check(await sb.rpc('delete_exhibition', { p_id: id }));
    },
    async exhibitionQueue() {
      return check(await sb.rpc('admin_exhibition_queue'));
    },
    async reviewExhibition(id, verify, note) {
      check(await sb.rpc('review_exhibition', { p_id: id, p_verify: verify, p_note: note || null }));
    },
    async opportunities() {
      return check(await sb.rpc('opportunities_list'));
    },
    async suggestOpportunity(o) {
      return check(await sb.rpc('suggest_opportunity', {
        p_kind: o.kind, p_title: o.title, p_organizer: o.organizer, p_location: o.location, p_deadline: o.deadline,
        p_eligibility: o.eligibility || '', p_description: o.description || '', p_fee: o.fee || 0, p_fee_currency: o.currency || 'USD', p_link: o.link,
      }));
    },
    async saveOpportunity(id, on) {
      check(await sb.rpc('save_opportunity', { p_id: id, p_on: on }));
    },
    async opportunityQueue() {
      return check(await sb.rpc('admin_opportunity_queue'));
    },
    async reviewOpportunity(id, approve, note) {
      check(await sb.rpc('review_opportunity', { p_id: id, p_approve: approve, p_note: note || null }));
    },
    // ——— Phase 6: plans, galleries, beta (rules in supabase/migrations/0012) ———
    async appFlags() {
      return check(await sb.rpc('app_flags'));
    },
    async myPlan() {
      return user ? check(await sb.rpc('my_plan')) : null;
    },
    // ——— 0036: paid tiers (enforced by the database; these only read and ask) ———
    async myTier() {
      return user ? check(await sb.rpc('my_tier')) : null;
    },
    async commissionRates() {
      return check(await sb.rpc('commission_rates')) || {};
    },
    async earlyAccessWorks() {
      return check(await sb.rpc('early_access_works')) || [];
    },
    async setWorkListed(id, listed) {
      check(await sb.rpc('set_work_listed', { p_id: id, p_listed: listed }));
    },
    /** Shows or hides your Pro or Elite badge on your artist page. */
    async setPlanBadge(show) {
      check(await sb.rpc('set_plan_badge', { p_show: show }));
    },
    async planBadges() {
      return check(await sb.rpc('plan_badges')) || {};
    },
    /** Starts checkout or opens the billing portal (server function api/billing.js). Returns { url }. */
    async billing(action, plan = null) {
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Sign in first');
      const res = await fetch('api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action, plan }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'Payments are unavailable right now.');
      return out;
    },
    async myGallery() {
      return user ? check(await sb.rpc('my_gallery')) : null;
    },
    async applyGallery({ name, city, country, website, bio }) {
      return check(await sb.rpc('apply_gallery', { p_name: name, p_city: city, p_country: country, p_website: website, p_bio: bio || '' }));
    },
    async galleryPage(id) {
      return check(await sb.rpc('gallery_page', { p_id: id }));
    },
    async galleryQueue() {
      return check(await sb.rpc('admin_gallery_queue'));
    },
    async reviewGallery(id, verify, note) {
      check(await sb.rpc('review_gallery', { p_id: id, p_verify: verify, p_note: note || null }));
    },
    async findMembers(query) {
      return check(await sb.rpc('admin_find_members', { p_query: query }));
    },
    async grantPlan(userId, plan, until, note) {
      check(await sb.rpc('admin_grant_plan', { p_user: userId, p_plan: plan, p_until: until, p_note: note || null }));
    },
    async revokePlan(userId, note) {
      check(await sb.rpc('admin_revoke_plan', { p_user: userId, p_note: note || null }));
    },
    async planHolders() {
      return check(await sb.rpc('admin_plan_holders'));
    },
    async checkInvite(code) {
      return check(await sb.rpc('check_invite', { p_code: code }));
    },
    async createInvite(maxUses, days, note) {
      return check(await sb.rpc('admin_create_invite', { p_max_uses: maxUses, p_days: days, p_note: note || null }));
    },
    async invites() {
      return check(await sb.rpc('admin_invites'));
    },
    async revokeInvite(code) {
      check(await sb.rpc('admin_revoke_invite', { p_code: code }));
    },
    async setInviteRequired(on) {
      check(await sb.rpc('admin_set_invite_required', { p_on: on }));
    },
    async submitFeedback(kind, message, page) {
      return check(await sb.rpc('submit_feedback', { p_kind: kind, p_message: message, p_page: page || null, p_user_agent: navigator.userAgent.slice(0, 300) }));
    },
    async feedbackQueue(status = 'open') {
      return check(await sb.rpc('admin_feedback', { p_status: status }));
    },
    async resolveFeedback(id, note) {
      check(await sb.rpc('resolve_feedback', { p_id: id, p_note: note || null }));
    },
    /** Reports an app error: message, where, which page and release. No personal data. */
    async logError({ message, source, page, release }) {
      await sb.rpc('log_client_error', { p_message: message, p_source: source || null, p_page: page || null, p_release: release || null, p_user_agent: navigator.userAgent.slice(0, 300) });
    },
    async clientErrors(days = 7) {
      return check(await sb.rpc('admin_client_errors', { p_days: days }));
    },
    // ——— Phase 7: the Abremi Guide (server function api/assistant.js; rules in migration 0013) ———
    /**
     * Asks the Guide. The reply streams in: onEvent gets { type: 'text', text } pieces, then
     * { type: 'done', usage, refs } or { type: 'error', error, retry }.
     */
    async guide({ mode, messages, page }, onEvent, signal) {
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Sign in to use the Guide');
      const res = await fetch('api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ mode, messages, page }),
        signal,
      });
      if (!res.ok || !res.body) {
        const out = await res.json().catch(() => ({}));
        throw Object.assign(new Error(out.error || 'The Guide is unavailable right now.'), { status: res.status });
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (line) onEvent(JSON.parse(line));
        }
      }
      if (buf.trim()) onEvent(JSON.parse(buf));
    },
    async guideUsage() {
      return user ? check(await sb.rpc('assistant_usage')) : null;
    },
    async guidePrefs() {
      return user ? check(await sb.rpc('assistant_preferences')) : null;
    },
    async setGuidePrefs(personalize, interests) {
      check(await sb.rpc('set_assistant_preferences', { p_personalize: personalize, p_interests: interests || '' }));
    },
    async resetGuide() {
      check(await sb.rpc('reset_assistant_personalization'));
    },
    /** Counts what someone did with a suggestion (no conversation text). */
    async guideEvent(kind, target) {
      if (!user) return;
      await sb.rpc('record_assistant_event', { p_kind: kind, p_target: target || null });
    },
    async guideMetrics(days = 30) {
      return check(await sb.rpc('admin_assistant_metrics', { p_days: days }));
    },
    // ——— Phase 8: offers, waitlists, interests (migration 0015) ———
    async sendOffer(artworkId, amount, currency, message) {
      return check(await sb.rpc('send_offer', { p_artwork: artworkId, p_amount: amount, p_currency: currency, p_message: message }));
    },
    async inquiryOffer(id) {
      return check(await sb.rpc('inquiry_offer', { p_id: id }));
    },
    async watchArtwork(id, on) {
      check(await sb.rpc('watch_artwork', { p_id: id, p_on: on }));
    },
    async myWatches() {
      return user ? check(await sb.rpc('my_watches')) || [] : [];
    },
    async setInterests({ mediums = [], regions = [], priceMax = null }) {
      check(await sb.rpc('set_discovery_interests', { p_mediums: mediums, p_regions: regions, p_price_max: priceMax }));
    },
    async myInterests() {
      return user ? check(await sb.rpc('my_discovery_interests')) : null;
    },
    // ——— The Abremi Index (migration 0016) ———
    async indexWeek(week = null, chart = 'overall') {
      return check(await sb.rpc('index_week', { p_week: week, p_chart: chart }));
    },
    /** Founding artists: [{ artist_id, since }], chosen by moderators (editorial; never ranked). */
    async foundingArtists() {
      return check(await sb.rpc('founding_artists_list'));
    },
    async setFounding(artistId, on) {
      return check(await sb.rpc('admin_set_founding', { p_artist: artistId, p_on: on }));
    },
    // ——— Apply to be featured (0059, switch featured_applications) ———
    /** { application, featured, has_work, retry_after } for the signed-in artist; null with the switch off. */
    async myFeaturedApplication() {
      return user ? check(await sb.rpc('my_featured_application')) : null;
    },
    async applyToBeFeatured(statement, links) {
      return check(await sb.rpc('apply_to_be_featured', { p_statement: statement, p_links: links }));
    },
    async withdrawFeaturedApplication() {
      return check(await sb.rpc('withdraw_featured_application'));
    },
    async adminFeaturedApplications() {
      return check(await sb.rpc('admin_featured_applications'));
    },
    async decideFeaturedApplication(id, approve, note) {
      return check(await sb.rpc('admin_decide_featured_application', { p_id: id, p_approve: approve, p_note: note || null }));
    },
    /** Artists whose identity a moderator confirmed: [{ artist_id, managed, since }]. */
    /** Years member artists' careers began: [{ artist_id, year }]. */
    async artistsActiveSince() {
      return check(await sb.rpc('artists_active_since'));
    },
    async setActiveSince(year) {
      return check(await sb.rpc('set_active_since', { p_year: year }));
    },
    async verifiedArtists() {
      return check(await sb.rpc('verified_artists'));
    },
    async setVerified(artistId, on, managed = false) {
      return check(await sb.rpc('admin_set_verified', { p_artist: artistId, p_on: on, p_managed: managed }));
    },
    /** A certificate of authenticity by its code (anyone can check one), or null. */
    async verifyCertificate(code) {
      return check(await sb.rpc('verify_certificate', { p_code: code }));
    },
    async artistIndexBadge(artistId) {
      return check(await sb.rpc('artist_index_badge', { p_artist: artistId }));
    },
    async publishIndex() {
      return check(await sb.rpc('admin_publish_index'));
    },
    // ——— Checkout (api/checkout.js; rules in migration 0017) ———
    async checkout(action, payload = {}) {
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Sign in first');
      const res = await fetch('api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action, ...payload }) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'Payments are unavailable right now.');
      return out;
    },
    async salesCatalog() {
      const [accepting, editions] = await Promise.all([
        sb.rpc('artists_accepting_payments'),
        sb.from('artworks').select('id, edition_size, editions_sold').not('edition_size', 'is', null),
      ]);
      return { accepting: check(accepting) || [], editions: check(editions) || [] };
    },
    async myPayoutStatus() {
      return user ? check(await sb.rpc('my_payout_status')) : null;
    },
    async myOrders() {
      return user ? check(await sb.rpc('my_orders')) : { sales: [], purchases: [] };
    },
    async markShipped(id, carrier, tracking) {
      check(await sb.rpc('mark_shipped', { p_order: id, p_carrier: carrier, p_tracking: tracking }));
    },
    async confirmDelivery(id) {
      check(await sb.rpc('confirm_delivery', { p_order: id }));
    },
    async openDispute(id, reason) {
      check(await sb.rpc('open_dispute', { p_order: id, p_reason: reason }));
    },
    async disputes() {
      return check(await sb.rpc('admin_disputes'));
    },
    async resolveDispute(id, refund, note) {
      check(await sb.rpc('resolve_dispute', { p_order: id, p_refund: refund, p_note: note || null }));
    },
    // ——— "Contains nudity" (0044, switch nudity_filter) ———
    async nudityIds() {
      return (check(await sb.from('artworks').select('id').eq('contains_nudity', true)) || []).map((r) => r.id);
    },
    async setNudity(id, on) {
      check(await sb.rpc('set_artwork_nudity', { p_artwork: id, p_on: Boolean(on) }));
    },
    async setEdition(id, size) {
      check(await sb.rpc('set_edition', { p_artwork: id, p_size: size }));
    },
    async auditLog() {
      return check(await sb.rpc('admin_audit_log', { p_limit: 100 }));
    },

    async deleteArtwork(id) {
      const rows = check(await sb.rpc('delete_artwork', { p_id: id }));
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (row) await sb.storage.from('artworks').remove([row.image_path, row.thumb_path].filter(Boolean)).catch(() => {});
    },

    async importGuest({ reactions, follows }) {
      if (reactions.length) check(await sb.from('reactions').upsert(reactions, { onConflict: 'user_id,artwork_id', ignoreDuplicates: true }));
      if (follows.length) check(await sb.from('follows').upsert(follows, { onConflict: 'user_id,artist_id', ignoreDuplicates: true }));
    },
  };
}
