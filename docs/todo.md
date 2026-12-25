# Abremi to-do list

Planned work, in rough order. Every new feature ships behind an Admin switch (off by default),
in all 5 languages, with tests, and with a preview before it goes live.

## Waiting on Apple
- [ ] **App Store 1.0 review** (submitted Dec 17, 2026). When approved: tap **Release**,
      change the review account's password, turn off **Password sign-in** in Admin.
- [ ] **Version 1.1 with push notifications**: the version is already raised to 1.1 (step-by-step and
      "What's New" text in 5 languages: docs/app-store-listing.md, section 7). Start a Codemagic build,
      submit it. When it is live, turn on **push_notifications** in Admin.
      (Already done: the Apple push key is in Vercel, migration 0045 has been run.)
      **Before that build**: developer.apple.com → Identifiers → app.abremi → tick
      **Associated Domains** → Save. Without it the 1.1 build fails to sign.
      1.1 also brings: links in Abremi emails open the app, not Safari. That covers the sign-in
      button, alert and weekly email links, and shared artwork and artist links. Unsubscribe
      links still open in the browser. The app also keeps its files between launches, so it
      opens faster.
      **With 1.1, also**: App Store Connect → Product Page Information → Header and Search
      Results → upload `brand/app-store-header-1280x720.png` (or the 5244×2950 version).
      Not while 1.0 is waiting for review. Uses Abremi Originals only, no member art.

## On hold until Apple decides on 1.0 (nothing merges until then)
- [ ] **PR #107**: phone fixes (alerts list fits the screen, search Cancel button). Ready, waiting.

## Anyone can post their own art
- [ ] **Option 1 (do first, after Apple decides, plan for review before building)**: a
      **"Post your art"** button for every signed-in member, behind its own switch (off). A Fan who
      taps it gets one question, "Post as an artist? Your work shows under your name.", then goes
      straight to the upload form (uses today's Artist role; no database change). A Collector or
      Critic sees a short note that posting means switching to Artist (their votes would count 3
      instead of 9 or 5, and a Critic loses verified status); nothing changes unless they choose.
      Rankings math unchanged. Five languages, tests.
- [ ] **Option 2 (later, when there are more people)**: everyone can post and keep their role (a
      Collector who paints stays a Collector). Needs a change to who the database lets upload
      (security rules, RLS), so it's a separate plan with Manny's clear approval.
- Not planned: posting art by other people (copyright). Maybe later as "Show off my collection"
  for works people own, with the artist's name, no selling, no ranking.

## Community: from feed to forum (later)
Today (works): members post text + a photo, others like and comment; Everyone / Following tabs;
report, block and delete. Ideas to grow it:
- [ ] **Topics**: posts sorted into rooms like "Critique my work", "Techniques", "Collecting",
      "Studio life", "Events". Members pick one when posting; tabs to filter.
- [ ] **Threads**: replies to comments, so conversations can go back and forth.
- [ ] **Ask for critique**: a post type where the artist asks for feedback; replies from Critics
      are marked (verified role).
- [ ] **Pinned posts** by moderators (welcome post, rules, weekly theme).
- [ ] **Weekly theme**: e.g. "Paint your window" — members post, the best get featured (chosen
      by moderators or real votes; never fake counts).
- [ ] **Tag a work**: link a post to one of your artworks so readers can open it.
- [ ] Small fix: the "Ask Abremi" button covers the right side of the Everyone / Following tabs on
      phones (seen Dec 20). Move it or hide it while those tabs are on screen.

## Keep people coming back (engagement + belonging, combined order; one PR at a time, each behind its own switch, off)
Nothing starts until Apple decides and Manny reviews the plan. Real numbers only; colour is never
used for taste (medium and movement only). The biggest lever is still more real artists and real work.
1. [ ] **Taste Map talks back + first portrait**: after every 10 picks, one true observation with
       real counts, then a "test" pair. At pick 10 a guest sees their first Taste Map, a shareable
       Taste card (picture to post), and only then "Keep your Taste Map" (sign up). One switch.
       Plan: `docs/plans/taste-voice.md` (to be updated with the portrait, card and sign-up ask).
2. [ ] **Follows create news**: new works, rank moves and milestones from artists you follow, in
       the app (alerts already exist), plus the "New from our artists" row on Discover.
3. [ ] **Rotating game formats + no repeats**: classic, blind (titles hidden until you pick),
       lightning round (60 seconds), "which would you live with?" (all art until the shop has more).
       Picks save exactly as today. Always a way back to classic.
4. [ ] **Collections as exhibitions + "Your Abremi"**: title, statement, order, public page with
       admirations. "Your Abremi" lives on the member page (`#member/me`): Taste Map over time,
       collections, artists followed, battle record, "treasured before her first 10 followers"
       (only when true). Founding artist marker (already exists) shown in more places.
5. [ ] **Later, when more people join**:
       - Battle stakes: time left, real vote split, "early voting" under 5 votes, in-app result.
       - Weekly digest (email alerts already exist).
       - "Oscar's Note": one work + one critique a week, written by Oscar with his agreement,
         never by AI. Another name if he says no.
       - Founding artists' wall.
       - Simple count: people who made a choice this week and came back (from data we already store).
6. [ ] **Skip for now** (need thousands of users or paid tiers on): split tests, big analytics
       dashboards (Day 1/7/30, DAU/MAU, segments), subscription tuning.

## Google Play (Android app)
- [ ] **Play Console account** (Manny): play.google.com/console, $25 once, ID check. Steps in
      `docs/android.md` step 1.
- [ ] **12 testers for 14 days** (Manny): Google's rule for new accounts before going public.
      Collect their Gmail addresses (`docs/android.md` step 2).
- [ ] **Upload key, build, closed test, listing, go public**: `docs/android.md` steps 3 to 9.
- [ ] **Push notifications on Android** (later): needs a Firebase project and a sender for it.

## Next
- [ ] **Member-to-member messaging**: collectors can message each other. Same safety as
      artist messages: blocking, reporting, 3-day wait for new accounts.

## AI helpers (each one drafts or suggests; Manny approves before anything happens)
Start now:
- [ ] **Safety checker**: once a day, reads new reports, blocks and flagged works and sends a short
      summary ("3 reports, 1 looks serious: hide it?"). Never hides or deletes on its own.
- [ ] **Social media helper**: drafts Instagram Reel scripts and captions (new member works with the
      artist's permission, the week's Art Battles). Never claims buying works while sales are off.
Soon, as members grow:
- [ ] **Artist welcome helper**: a personal welcome for each new artist, and a nudge to finish their
      page and publish a first work.
- [ ] **Weekly report**: every Monday, new members, uploads, votes and what's trending. Real
      numbers only, never invented.
Later:
- [ ] **Sales and orders helper**: only once sales are on; answers buyer questions, follows shipping.
- [ ] **Press helper**: finds art blogs and magazines that might write about Abremi (the path to
      bigger Google results and, one day, Wikipedia).

## Discover
- [ ] **"New from our artists" row** near the top of Discover: real members' newest works first,
      ahead of the Abremi Originals (today they're mixed into style rows with ~600 Originals, so
      they rarely show). Fair daily rotation, never changes rankings. Behind an Admin switch.

## Shopping experience (ideas from Saatchi Art screenshots, Dec 18; in Abremi's own look)
- [ ] **Welcome offer after sign-in**: a one-time screen after a member signs in (for example a
      welcome perk, "Have you bought original art before? Yes / No" to tailor their feed). No real
      discount until sales and pricing are reviewed.
- [ ] **Filter panel**: slide-in panel with Sort, Category (Painting, Photography, Sculpture,
      Drawing, Mixed Media…), Style (Contemporary, Figurative, Realism…), Clear, and
      "Show N artworks" with the real count.
- [ ] **Artwork page details**: breadcrumb (All artworks / Paintings / Artist's works), swipe
      through several photos of the work (with dots), admirations count, "Find similar",
      title, artist and country, medium, size in inches/cm, how it ships, price.
- [ ] **Add to cart** and **Make an offer**. Built behind a switch; they only take money once
      sales are turned on (taxes, refunds and the payment provider reviewed first).

## Getting found (Google and Wikipedia)
- [x] Google can read Abremi's name and logo (structured data on the home page); sitemap is live.
- [x] **Google Search Console**: abremi.app verified; sitemap submitted Dec 7, read by Google Dec 18.
      Google decides on its own when to show the larger result with links underneath
      ("sitelinks"); it usually comes as more people search for "Abremi".
- [ ] **Wikipedia**: only possible once independent press (newspapers, art magazines) has
      written about Abremi. Wikipedia doesn't allow founders to write their own page; collect
      press articles first, then a neutral editor can create it.

## When we start getting users (outside tools, all free at our size)
- [ ] **Sentry (error alarm)**: tells us when the app crashes or shows an error on someone's
      phone, so we fix it before they notice. Manny creates the free account; no secret keys in chat.
- [ ] **PostHog (visitor counter)**: how many people visit, what they tap, where they give up.
      Needs a line in the privacy policy and an opt-out first. Never shows private collector info.
- [ ] **Pinecone ("find similar" brain)**: powers "more paintings like this one" suggestions.
      Suggestions only; it must never change the rankings, Elo or the Index.

## Museum mode (a luxurious digital museum, like the promo posters)
- [ ] **Phase 1**
  - *Gallery Hall*: a dark museum corridor with warm spotlights, thin gold frames and soft floor
    reflections; swipe from work to work; rooms named by style (Abstract Hall, Portrait Room,
    Dominican Masters…).
  - *Viewing Room*: tap a work to see it full-screen on a dark wall under a spotlight, with gold
    specks drifting in the light and a museum wall label (title, artist, year, medium, story).
  - *Luxury details*: slower fades, a warm glow behind artwork cards, gold hairline dividers.
  - Keep: the home hero (Chichigua scene), rankings, calmer motion for "Reduce Motion".
- [ ] **Phase 2**: optional ambient sound (quiet museum or soft music), off unless turned on.
- [ ] **Phase 3**: *Exhibitions*, curated rooms around a theme, opened like a show.

## Smaller ideas
- [ ] "I'm 13 or older" check at sign-up.
- [ ] App Store listing in Spanish, French, Portuguese and Chinese.
- [ ] "Contains nudity" checkbox in batch upload.
