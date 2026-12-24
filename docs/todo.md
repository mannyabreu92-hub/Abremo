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
- [ ] **Google Search Console** (Manny, 5 minutes): search.google.com/search-console → add
      abremi.app → verify with the DNS record Google gives (added in Vercel) → submit
      abremi.app/sitemap.xml. Google decides on its own when to show the larger result with
      links underneath ("sitelinks"); it usually comes as more people search for "Abremi".
- [ ] **Wikipedia**: only possible once independent press (newspapers, art magazines) has
      written about Abremi. Wikipedia doesn't allow founders to write their own page; collect
      press articles first, then a neutral editor can create it.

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
