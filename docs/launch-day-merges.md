# Launch-day merges (after Apple approves 1.0)

This plan comes from a full practice run. Every on-hold PR was merged, in this order, on the branch
`claude/merge-rehearsal`, and each step was checked. Nothing here has gone live.

## The rule for each step
1. Merge **one** PR on GitHub.
2. Manny runs that PR's migration in the Supabase SQL editor (copy the whole file, Run).
3. Wait for Vercel to finish, then open abremi.app and check it still loads.
4. Leave the new switch **off**. Turn switches on later, one at a time, from Admin.
5. Then the next PR.

If something looks wrong after a step: Vercel → Deployments → the previous one → **Instant Rollback**.
A migration can be undone with its file in `supabase/migrations/down/`.

## Order
| # | PR | What | Migration Manny runs | Switch (stays off) |
|---|---|---|---|---|
| 0 | #125 | Role change sticks (bug fix) | none | none |
| 1 | #108 | Taste Map talks back | `0047_taste_voice.sql` | `taste_voice` |
| 2 | #109 | Find members and message them | `0048_member_messages.sql` | `member_messages` |
| 3 | #111 | Post your art | `0049_post_your_art.sql` | `post_your_art` |
| 4 | #112 | New from our artists + rank alerts | `0050_follow_news.sql` | `follow_news` |
| 5 | #113 | New Art Battle games | `0051_battle_games.sql` | `battle_games` |
| 6 | #115 | Invite friends | `0052_invite_friends.sql` | `invite_friends` |
| 7 | #116 | Shop filter panel | `0053_shop_filters.sql` | `shop_filters` |
| 8 | #117 | Museum mode | `0054_museum_mode.sql` | `museum_mode` |
| 9 | #119 | Artwork page upgrade | `0055_artwork_details.sql` | `artwork_details` |
| 10 | #120 | Exhibitions | `0056_curated_shows.sql` | `curated_shows` |
| 11 | #121 | Welcome screen | `0057_welcome_screen.sql` | `welcome_screen` |
| 12 | #123 | Museum sound (needs #120 first) | `0058_museum_sound.sql` | `museum_sound` |
| 13 | #124 | Apply to be featured | `0059_featured_applications.sql` | `featured_applications` |
| 14 | #122 | Email links open the app | none (needs the 1.1 app build) | none |
| 15 | #118 | Android app files | none | none |
| 16 | #114 | Version 1.1 | none | none |

The migrations go in number order (0047 to 0059), which is the same as the PR order.

## What clashes at each step (and the fix, already worked out)
Before each merge, the PR's branch gets the newest main merged in. These are the clashes found in
the practice run:

- **Every switch PR** (#108 to #124): the same few shared files.
  - The browser-test list in `package.json`: keep both lists.
  - The translation files: keep both sides' new lines.
  - The switch defaults in the test stand-in (`tests/e2e/mock-cloud.js`): keep all the switches.
  - `tests/db.test.js`:
    - keep both new tests;
    - the switch list gets the new name;
    - the switch count goes up by one each time, from 20 after #108 to 32 after #124. Git does not
      flag the count as a clash, so it has to be fixed by hand.
  - `supabase/setup.sql`, `sw.js` and `index.html` are generated, so rebuild them
    (`npm run gen:sql`, `npm run gen:sw`).
- **#111, #113 and later**: new CSS at the end of `styles.css` (keep both), and the translated-file
  list in `tests/i18n-keys.js` (keep both).
- **#115, #116, #117, #119, #120, #121, #124**: `src/ui/app.js` has a few spots where two features add
  code at the same place. Each time the answer is to keep both:
  - #115: import lines, and code after the plans load (invite check after the rank-news check).
  - #116: import lines.
  - #117: the page-title list (add Gallery Hall and Viewing Room).
  - #119: action buttons (add the artwork-step and breadcrumb actions).
  - #120: the page list, the tab-highlight map (add `shows`, `show`), two swipe handlers that share
    a closing line, and two backend functions.
  - #121: the welcome functions go before the newer "become an artist" function; new action
    buttons; welcome functions in the backend and the test stand-in.
  - #124: the Admin page gets both the Exhibitions and the Featured sections.
- **#122**: two edits to the same to-do note; keep the fuller one.
- **#118, #114**: no clashes.

**Shortcut on the day:** each step's finished, checked result is saved as a commit on
`claude/merge-rehearsal`. If main matches the practice run, the PR's branch can take that exact
result instead of redoing the clash by hand. Then check, build and test as usual.

## Results of the practice run (all PRs together)
- Quick checks (`npm run check`) passed after every single step: 233 tests at the start, 268 at the end.
- Build: OK.
- Database tests on the combined result: **358 pass, 0 fail** (both modes).
- Full browser tests on the combined result: **62 of 63 pass**. The one failure, `radar`, timed out
  once while waiting for the inquiry form during the long run. It then passed 9 of 9 runs on its own
  (and 3 of 3 on main), so it was a one-off timing slip, not a clash between PRs.
- The practice branch is never merged. It's a reference only.
