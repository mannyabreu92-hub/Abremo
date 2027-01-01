# Plan: "Your Abremi" welcome + "Feature me" (Artist Spotlight)

Status: **built on the branch, switches off.** Named "Artist Spotlight" because Home already has a ranking-based "Rising artists" section. Branch `claude/your-abremi`. Both features stay behind default-off
switches and merge only after Apple approves 1.0. No production migrations or switch flips.

---

## Part 1: "Your Abremi" welcome (switch `onboarding_flow`, default off)

What new users see, once, skippable at every step:

1. **Arrival**: the Night Room, with the line *"The next great artist could be you."*
2. **Your door**: "I make art" / "I collect art". This only changes the order of the benefits. No role is set or locked.
3. **Your taste**: pick a few works you love. These are saved as normal admirations and interests, so the
   existing **"Picked for you"** row in Discover already uses them. No new ranking or taste logic.
4. **First moves**: one Art Battle pick, one treasure, one follow. Each uses the existing actions and counts
   exactly as it does today. Guests keep them on the device, and the existing sign-in import moves them over.
5. **Your room**: *"Your room is ready"* (artists, with a link to post a first work) / *"Your collection has begun"*
   (collectors). Then the user lands in Discover.

Rules: no prices, no plan names, no "beta" or "test" wording, no counts or testimonials. Oscar gets at most one
quiet mention. Reduced motion is respected. Images load lazily. EN/ES/FR/PT/ZH.

### Files
| File | Change |
|---|---|
| `src/ui/views/onboarding.js` | **new**: the five screens (pure HTML builders) |
| `src/ui/app.js` | show it once for new visitors when the switch is on; step actions; it replaces the old welcome card and tour for them |
| `src/ui/views/launch.js` | hide the old welcome card when the new flow runs (switch off = unchanged) |
| `src/ui/styles.css` | Night Room styles for the flow (existing colours, Fraunces, brass hairlines) |
| `src/ui/views/admin.js` | switch label |
| `src/i18n/{es,fr,pt,zh}.js` | every new string |
| `supabase/migrations/0061_your_abremi.sql` + `down/` | adds the two switches (off). The "seen" flag lives on the device, so no new table for this part |
| `tests/onboarding.test.js`, `tests/e2e/onboarding.e2e.cjs` | **new** (see Tests) |
| `tests/e2e/mock-cloud.js` | switch support only |

Open question: PR #123 (Welcome screen, on hold) overlaps. Plan: this flow replaces it for new users, and #123
is closed or folded in. Manny to decide.

---

## Part 2: "Feature me" → Artist Spotlight (switch `artist_spotlight`, default off)

1. On their own page, an artist taps **"Feature me"** (they can turn it off any time).
2. The **database** checks the rules automatically (never the phone):
   - profile photo and a short bio
   - at least 3 published works
   - account at least 7 days old
   - no open reports on them or their works, not removed by moderators
3. If everything passes, they appear **right away** in a new **"Artist Spotlight"** row on Home, next to
   Founding artists, and on the Featured page. **No moderator approval.**
4. If reports come in (3 reports already auto-hide content), they drop out automatically until it's cleared.
   Moderators can still remove someone from Admin.
5. The order is fair: it rotates daily. It is **never paid**, it never touches rankings, Elo or the Index, and
   it is labelled "Artist Spotlight", not "Featured" or "Founding". Oscar's section and the 84 featured artists stay
   exactly as they are.

### Files
| File | Change |
|---|---|
| `supabase/migrations/0061_your_abremi.sql` + `down/` | **new table** `spotlight_optins` (artist, opted_in_at, removed_at); RPCs `set_feature_me(on)`, `feature_me_status()` (which rules pass), `artist_spotlight()` (checks rules live, daily rotation), `admin_set_spotlight(artist, removed)`; RLS: own row only |
| `src/ui/cloud.js` | the four RPC calls |
| `src/ui/app.js` | "Feature me" toggle + checklist sheet; load and show the row |
| `src/ui/views/member.js` | toggle on your own page |
| `src/ui/views/featured.js` | **additive** "Artist Spotlight" section (a protected page; Manny approved adding a row only) |
| Home (Founding artists area in `app.js`) | Artist Spotlight row beside Founding artists |
| `src/ui/views/admin.js` | switch label + "Remove from Spotlight" button |
| `src/ui/styles.css`, `src/i18n/*` | styles + strings |
| `tests/db.test.js`, `tests/your-abremi.test.js`, `tests/e2e/spotlight.e2e.cjs`, `tests/e2e/your-abremi.e2e.cjs` | see Tests |

Relation to on-hold PR #65 (Apply to be featured, moderator approval): this replaces the moderator step.
Manny to decide whether #65 is closed.

---

## No-touch
Rankings, Elo, Index, battle scoring, Taste Map logic, sales/Stripe, auctions, auth, RLS on existing tables,
share pages, sitemap/robots, Foundations/Museo/legal text, Oscar's featured pages, service worker (version bump only).

## Tests (acceptance)
1. Switches off: Home, Discover, welcome and Featured pages identical to today (e2e).
2. Guest completes **and** skips every step and lands in Discover; it never shows again; existing accounts never see it.
3. A battle pick, treasure and follow made in onboarding are in the account after sign-in.
4. The door changes copy order only; no role is set.
5. No price, plan name, count, testimonial, "beta" or "test" string in any language.
6. Feature me: an artist missing a rule is told what is missing and does not appear; once all pass, they appear
   at once; 3 reports remove them; opting out removes them; a guest can't call the RPCs.
7. The Spotlight row never changes ranking results (DB test compares rankings with and without opt-ins).
8. Full unit, DB and e2e suites pass; five languages render.

## Rollback
Turn the switch off in Admin. Full removal: revert the PR and run the down script.
