# Abremi on Google Play: step by step

The Android app is the same idea as the iPhone app: it opens abremi.app inside the app, with
Abremi's icon, splash screen and offline page. Codemagic builds it in the cloud, so you don't
need Android Studio.

The Android app works like the iPhone app:
- Paid plans aren't sold, and Auctions are hidden. Google's rules for digital subscriptions are
  like Apple's.
- Push notifications aren't in the Android app yet. They need a separate Google setup
  (Firebase), which we can add later.
- Sharing uses Android's share menu.

Google is slow for new accounts, so **start steps 1 and 2 first**.

---

## 1. Make a Google Play developer account (you, once)

1. Go to **play.google.com/console** and sign in with the Google account you want to own the app.
2. Choose **Yourself** (a personal account), unless Abremi is a registered company with a
   D-U-N-S number.
3. Pay the **$25 one-time** fee.
4. Google checks your ID and may ask you to confirm your phone number. It may also ask you to
   sign in to the Play Console app on an Android phone. This can take a few days.

## 2. Find 12 testers (you, start now)

Google has a rule for new personal accounts: before an app can go public, **at least 12 people
must be in a closed test for 14 days in a row**.
- Testers need an Android phone and a Google account (a Gmail address).
- Family, friends and Abremi members all count.
- Make a list of their Gmail addresses. You'll add them in step 7.

## 3. Make the upload key in Codemagic (you, once)

The upload key proves that new versions really come from you. It stays in Codemagic and never
goes in the code or in a chat.

1. Codemagic → **Team settings** → **Code signing identities** → **Android keystores**.
2. Create (generate) a new keystore, or upload one. Set the **Reference name** to exactly
   `abremi_upload`.
3. Save the passwords somewhere safe, like your password manager.

Google re-signs the app with its own key ("Play App Signing", on by default). So if the upload
key is ever lost, Google can reset it.

## 4. Build the app (Codemagic)

1. Codemagic → **Abremo** → **Start new build**.
2. Branch: `main`. Workflow: **Android app → Google Play file (.aab)**.
3. When it's done, download the **.aab** file from the build's **Artifacts**.

## 5. Create the app in Play Console

**Create app** →
- App name: **Abremi**
- Default language: **English (United States)**
- App or game: **App**
- Free or paid: **Free**
- Tick the declarations.

## 6. Fill in "App content" (Play Console → Policy → App content)

| Section | Answer |
|---|---|
| Privacy policy | https://abremi.app/privacy |
| App access | **All or some functionality is restricted.** Add the review account: the same sign-in steps as Apple's (see `docs/app-store-listing.md` section 5). Never paste the password anywhere else. |
| Ads | **No ads** |
| Content rating | Fill in the questionnaire (email: your support email). Category **Social / communication**. Answer **Yes** to user-generated content and to users talking to each other, and **Yes** to (non-sexual) artistic nudity. Answer **No** to violence, gambling, drugs, and to sharing location. |
| Target audience | **18 and over** (members talk to each other and fine-art nudes are allowed). |
| News app | **No** |
| Data safety | See the table below. |
| Government app, financial features, health | **No** |
| Account deletion | In the app: **Me → Delete account**. Web link: **https://abremi.app/privacy** (it explains how to delete your account). |

### Data safety

- "Does your app collect or share any of the required user data types?" → **Yes**.
- "Is all of the user data collected by your app encrypted in transit?" → **Yes** (https only).
- "Do you provide a way for users to request that their data is deleted?" → **Yes**.
- Shared with third parties: **No** for every type. Abremi has no ads and sells no data.

| Google's data type | What it is in Abremi | Collected | Purpose |
|---|---|---|---|
| Personal info → **Email address** | the sign-in email (never shown to others) | Yes, required | Account management, App functionality |
| Personal info → **Name** | the display name on your profile | Yes, required | App functionality |
| Personal info → **User IDs** | the account id | Yes, required | Account management |
| Photos and videos → **Photos** | artworks and photos members publish | Yes, optional | App functionality |
| Messages → **Other in-app messages** | messages and offers between members | Yes, optional | App functionality |
| App activity → **App interactions** | admirations, treasures, votes, follows, views for artists' statistics | Yes, required | App functionality, Analytics, Personalization |
| App activity → **Other user-generated content** | posts, comments, reviews, collections, feedback | Yes, optional | App functionality |
| App info and performance → **Crash logs** | app error reports (no name or email; deleted after 30 days) | Yes, required | App functionality |

Not collected: location, financial info, contacts, health, web browsing, files, calendar, audio,
device IDs. Scan reads photos on the phone and never uploads them.
**Update this before sales open** (add Purchase history and Address) **and before push
notifications are added to Android** (add Device or other IDs).

## 7. Closed test with your 12 testers

1. Play Console → **Test and release → Testing → Closed testing** → **Create track** (or use
   "Alpha").
2. **Testers** → create an email list with your testers' Gmail addresses → **Save**.
3. **Create new release** → upload the **.aab** from step 4. Release name: `1.0 (1)`.
   Release notes: "First test of Abremi on Android."
4. **Review release** → **Start rollout**. Google checks it, usually within a few days.
5. Copy the **"Join on the web"** link and send it to your testers. Each one opens it, taps
   **Become a tester**, then installs Abremi from Google Play.
6. Leave the test running **14 days**. Ask testers to open the app a few times. Google asks how
   the test went when you apply for production.

## 8. Store listing (Play Console → Grow users → Store presence → Main store listing)

| Field | Value |
|---|---|
| App name (30) | **Abremi** |
| Short description (80) | `Discover and rank art you love. Rankings from people, never money.` |
| Full description (4000) | The English **Description** from `docs/app-store-listing.md` section 2 |
| App icon (512×512) | `brand/play-icon-512.png` |
| Feature graphic (1024×500) | `brand/play-feature-graphic.png` |
| Phone screenshots (2 to 8) | Screenshots from an Android phone during the closed test (or the iPhone ones, if Google accepts the size) |
| Category | **Lifestyle** |
| Contact email | your support email |
| Website | https://abremi.app |

Add Spanish, French, Portuguese and Chinese later with **Translations → Add your own**. The text
for each language is in `docs/app-store-listing.md` section 2.

## 9. Go public

After 14 days: Play Console → **Dashboard** → **Apply for production** → answer the questions
about your test. When Google says yes: **Production → Create new release** → upload the newest
.aab → **Start rollout**.

---

## Each new version

1. Codemagic: **Start new build** with the Android workflow. Each build gets a higher number by
   itself.
2. Play Console: upload the new .aab to the track you want (closed testing or production).

Most changes don't need a new version, because the app shows abremi.app live. A new build is only
needed when the Android project itself changes (icon, plugins, settings).

## Before Google's review

- Password sign-in must stay **On** until Google has finished reviewing. Only turn it off after
  both Apple and Google have approved.
- Admin → New features: **Block and delete account** is **On**.
