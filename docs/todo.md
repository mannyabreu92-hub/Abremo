# Abremi to-do list

Planned work, in rough order. Every new feature ships behind an Admin switch (off by default),
in all 5 languages, with tests, and with a preview before it goes live.

## Waiting on Apple
- [ ] **App Store 1.0 review** (submitted Dec 17, 2026). When approved: tap **Release**,
      change the review account's password, turn off **Password sign-in** in Admin.
- [ ] **Version 1.1 with push notifications**: raise the version to 1.1, start a Codemagic build,
      submit it. When it is live, turn on **push_notifications** in Admin.
      (Already done: the Apple push key is in Vercel, migration 0045 has been run.)
      **Before that build**: developer.apple.com → Identifiers → app.abremi → tick
      **Associated Domains** → Save. Without it the 1.1 build fails to sign.
      1.1 also brings: the sign-in email's button opens the app (not Safari), and the app keeps
      its files between launches, so it opens faster.

## Next
- [ ] **Member-to-member messaging**: collectors can message each other. Same safety as
      artist messages: blocking, reporting, 3-day wait for new accounts.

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
