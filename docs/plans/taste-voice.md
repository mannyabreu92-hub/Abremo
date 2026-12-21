# System 1: The Taste Map talks back (`taste_voice` switch)

Status: **plan only, waiting for approval.** Nothing is built, merged or switched on while Apple reviews 1.0.

## What the member sees
On **Find your taste** (`#taste`), after every 10th pick, one short card appears above the next pair:

> **Your eye, so far**
> Oil painting won **8 of your last 10** picks where it was offered against something else.
> *Here's a test: one oil, one not.*  [Next pair]

The next pair is that "test": one work with the pattern, one without. The member picks as usual and the pick is saved exactly like any other pick. The card can be closed. It doesn't come back until 10 more picks.

## The only three kinds of observation (medium and movement only, never colour)
Each one counts only picks where the two works were **different** in that dimension, the same way the Taste Map already counts.

| Kind | When it shows | Example |
|---|---|---|
| **Strong pull** | a value was offered in at least 5 of the last 10 picks and won at least 70% of them | "Oil painting won 8 of your last 10 picks where it was offered." |
| **Shift** | at least 20 picks; a value's wins in the last 10 are at least 3 more than in the 10 before | "Abstract: 6 of your last 10 picks, up from 2 in the 10 before." |
| **Pass** | a value was offered at least 5 times in the last 10 and never won | "You passed on Photography all 5 times it was offered." |

- Exact numbers in every sentence, taken from the member's own picks.
- If none of the three rules is met, **nothing is shown**. No filler text and no guessing.
- Only one observation at a time, in priority order: shift, then strong pull, then pass.
- Colour, subject and mood are never mentioned (colour is assigned by formula, not measured).

## Guests
Same rules, worked out on the phone from the guest's own picks (the 100 already kept on the device). Nothing new is sent anywhere.

## Touch list (what changes)
- **New** `src/core/taste-voice.js`: pure functions `observe(choices, lookup)` and `testPair(observation, works, recent)`.
- `src/ui/app.js`: in `renderTaste` and `tastePick`, only when `featureOn('taste_voice')`: work out the observation every 10th pick, and use the test pair once. The choice is still saved through the same `cloud.recordTasteChoice` / guest storage, with no change.
- `src/ui/views/taste.js`: draws the card (only when an observation is passed in).
- `src/ui/styles.css`: card styles.
- `src/i18n/es|fr|pt|zh.js`: about 8 new phrases, in all five languages.
- **New migration** `0047_taste_voice_flag.sql`: adds **one row** to `feature_flags` (`taste_voice`, off). Down script deletes the row. Regenerate `supabase/setup.sql`; add it to the DB test's flag list.
- `tests/e2e/mock-cloud.js`: knows the new switch.
- **New tests**: `tests/taste-voice.test.js` (each rule, thin data shows nothing, counts match, colour never used); `tests/e2e/taste-voice.e2e.cjs` (switch off: page identical to today; switch on: card after 10 picks with correct numbers; the test pick saves like any pick; guests too).
- `sw.js`: version bump only.

## No-touch list (unchanged)
- `taste_choices` table, `record_taste_choice`, `import_taste_choices`, `my_taste_choices`. No new table.
- `tasteMap()` and `pickPair()` in `src/core/taste-map.js`.
- Rankings math, Index, Elo, Art Battles, sales switches, Stripe, auctions, auth, RLS, share pages (including `#tastemap/…`), sitemap, Foundations/Featured/Museo, legal pages, the language system, the service-worker mechanism.
- Picks still never feed Elo, the Index or any ranking.

## Switch
`taste_voice`, default **off**. It only works when `discovery_loop` is also on (the Find your taste page). With it off, the app is exactly as today, and the e2e test checks this.

## Rollout (after Apple decides)
1. PR with all of the above; the full e2e suite must be green, including review-signin, with no exceptions.
2. Manny reviews, says yes, then merge.
3. Manny runs migration 0047 in Supabase (it adds one switch row).
4. Manny turns on `taste_voice` in Admin when ready.

Rollback: turn the switch off (instant), or revert the PR and run the down script.
