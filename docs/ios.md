# Abremi for iPhone

The iPhone app is a native shell (Capacitor 8) around **https://abremi.app**. It opens the live site in a
full-screen web view, so every website update reaches the app at once, with no App Store update.

What's different inside the app (`src/ui/native.js`, user agent `AbremiApp/1`):
- No "install the app" card.
- Plans are described but never priced, bought or managed (Apple requires its own in-app purchase for
  digital plans). Artworks are physical goods, so buying art is allowed outside Apple's system.
- Share buttons open the iPhone share sheet.
- With no connection it shows a small "You're offline / Try again" page (in five languages).
- Links to other sites (payments, email) open in Safari.

Project files: `capacitor.config.json`, `ios/` (the Xcode project), `native/www/` (the offline page),
`codemagic.yaml` (the cloud build).
None of them are deployed to the website (`.vercelignore`).

## Build in the cloud with Codemagic (no Mac needed)

The newest Xcode needs a newer Mac than the 2019 MacBook Pro, and an iPhone on iOS 27 needs the newest
Xcode. So the app is built by Codemagic on a cloud Mac and installed on the iPhone through TestFlight.
The build file is `codemagic.yaml`; it only runs when you press **Start new build**.

**A. Apple (once, after the Apple Developer Program is approved)**
1. **Register the app's ID.** Go to https://developer.apple.com/account/resources/identifiers/list and
   click **+**. Choose **App IDs**, then **App**. Description: `Abremi`. Bundle ID: **Explicit**,
   `app.abremi`. Click **Continue**, then **Register**.
2. **Create the app in App Store Connect.** Go to https://appstoreconnect.apple.com/apps and click **+** ›
   **New App**. Platform: iOS. Name: `Abremi` (if it's taken, try `Abremi Art`). Language: English (U.S.).
   Bundle ID: `app.abremi`. SKU: `abremi-ios`. Access: Full. Click **Create**.
3. **Make a key for Codemagic.** Go to https://appstoreconnect.apple.com/access/integrations/api and
   open **Team Keys** (click **Request Access** first if asked). Click **+**. Name: `Codemagic`.
   Access: **App Manager**. Click **Generate**.
   - Write down the **Issuer ID** (above the table) and the **Key ID**.
   - Click **Download** to get the `.p8` file. Apple lets you download it only once. Never paste it
     anywhere except Codemagic.

**B. Codemagic (once)**
1. Go to https://codemagic.io/teams and open your team's **Team integrations**. Choose
   **Developer Portal** › **Connect**.
   - Name the key exactly `Abremi ASC`.
   - Enter the Issuer ID and Key ID, upload the `.p8` file, and save.
2. In the same team settings, open **Code signing identities**.
   - On **iOS certificates**, choose **Generate certificate**: type **Apple Distribution**, key
     `Abremi ASC`. Save it.
   - On **iOS provisioning profiles**, choose **Fetch profiles**, key `Abremi ASC`, and pick the
     **App Store** profile for `app.abremi`. If none is listed, create one at
     https://developer.apple.com/account/resources/profiles/add (App Store Connect, app `app.abremi`,
     the new certificate), then fetch again.

**C. Each build**
1. In Codemagic, open **Abremo**. Choose the branch (`main` once the iPhone pull request is merged),
   then click **Check for configuration files**.
2. Click **Start new build** and choose **iPhone app → TestFlight**. A build takes about 15–20 minutes.
3. On the iPhone, install **TestFlight** from the App Store. In App Store Connect, open **Abremi** ›
   **TestFlight** › **Internal Testing**, make a group, and add yourself. The build appears in
   TestFlight on your phone; tap **Install**.

## Run it from a Mac with Xcode (optional)

You need a Mac that runs the current Xcode (see https://developer.apple.com/support/xcode/), your iPhone,
and a cable. An older Xcode can't install apps on an iPhone running a newer iOS.

1. **Install Xcode.** Open the App Store on the Mac, search "Xcode", click Get. It's large (about 15 GB),
   so it can take an hour. Open it once and let it finish "installing components".
2. **Install Node.js.** Go to https://nodejs.org, download the **LTS** version, open it and click through.
3. **Download Abremi.** Go to https://github.com/mannyabreu92-hub/Abremo, click the green **Code**
   button, then **Download ZIP**. Double-click the ZIP in Downloads to unzip it.
4. **Open Terminal** (press Cmd+Space, type Terminal, press Return) and paste these lines one at a time,
   pressing Return after each:
   ```
   cd ~/Downloads/Abremo-main
   npm install
   npm run ios
   ```
   Xcode opens the Abremi project. The first time, it downloads Capacitor for a minute or two
   (bottom-left shows progress).
5. **Sign the app.** In Xcode's left column click **App** (the blue icon at the top), then the
   **Signing & Capabilities** tab. Tick **Automatically manage signing**. Under **Team**, choose
   **Add an Account…** and sign in with your Apple ID, then pick your name.
   - If Xcode says the bundle identifier `app.abremi` isn't available, change it to something like
     `app.abremi.manny` for testing.
6. **Connect the iPhone** with the cable and tap **Trust** on the phone. On the iPhone, turn on
   **Settings › Privacy & Security › Developer Mode** (it restarts).
7. At the top of Xcode, pick your iPhone from the device list and press the ▶ (Run) button.
8. The first time, the iPhone asks you to trust the developer: **Settings › General › VPN & Device
   Management › your Apple ID › Trust**. Then open Abremi from the home screen.

A free Apple ID's test install expires after 7 days; press ▶ again to renew it.

## The App Review sign-in account

Members sign in with an emailed code, which Apple's reviewers can't receive. They get one account with a
password instead (migration 0043 adds the switch).

1. Run `supabase/migrations/0043_review_sign_in.sql` in the Supabase SQL editor.
2. In Supabase › **Authentication** › **Users**, click **Add user** › **Create new user**.
   - Email: `review@abremi.app`.
   - Password: a long one you make up. Type it only here and in App Store Connect, never in a chat.
   - Tick **Auto Confirm User**, then click **Create user**.
3. In Abremi › **Admin** › **New features**, turn on **Password sign-in (App Store review)**. A small
   "Sign in with a password" link appears under the email sign-in.
4. Sign in once yourself with that email and password to check it works.
5. In App Store Connect › Abremi › the version › **App Review Information**, tick **Sign-in required** and
   enter the same email and password. In **Notes**, write: "Tap Me › Sign in with email › Sign in with a
   password."

After approval you can turn the switch off. Turn it on again before each new review.

## Publish to the App Store (needs the Apple Developer Program, $99/year)

1. Join at https://developer.apple.com/programs/enroll/ (as yourself, or as the company once the LLC has
   a D-U-N-S number).
2. In https://appstoreconnect.apple.com create the app: name **Abremi**, bundle ID `app.abremi`,
   primary language English.
3. Still to prepare before submitting (we'll do these together):
   - the **review sign-in** account (above);
   - screenshots (6.9-inch iPhone), description, keywords, support and privacy-policy links
     (https://abremi.app/#contact, https://abremi.app/#privacy);
   - the privacy "nutrition label" (email address, user content, identifiers; no tracking);
   - age rating questionnaire (members can post: user-generated content with reporting and blocking).
4. Build and upload with Codemagic (above). Or, on a Mac with the current Xcode, choose
   **Any iOS Device** as the destination, then **Product › Archive** › **Distribute App** ›
   **App Store Connect** › **Upload**.
5. In App Store Connect, pick the uploaded build, fill in the listing (all the text and answers are in `docs/app-store-listing.md`) and press **Submit for Review**.

## Updating the native shell

Only needed when this folder changes (icons, permissions, plugins), not for website changes:
download the new ZIP, run `npm install` and `npm run ios`, raise **Version** or **Build** under
App › General in Xcode, then Archive and upload again.

## Push notifications (version 1.1 and later)

Members who turn on **Profile → Alerts → Push notifications on this iPhone** get the same alerts
they see under the bell on their lock screen; tapping one opens it in the app. It is off until the
`push_notifications` switch is on in Admin, and nothing is sent without the Apple key below.

1. **Turn on push for the app.** [developer.apple.com/account/resources/identifiers](https://developer.apple.com/account/resources/identifiers/list)
   → **app.abremi** → tick **Push Notifications** → **Save**.
2. **Make an Apple push key.** [developer.apple.com/account/resources/authkeys/add](https://developer.apple.com/account/resources/authkeys/add)
   → name it "Abremi push" → tick **Apple Push Notifications service (APNs)** → **Continue** → **Register**
   → **Download** (a `.p8` file, downloadable only once) and note the **Key ID**.
3. **Put the key in Vercel** (Project → Settings → Environment Variables, Production):
   `APNS_KEY` = the whole text of the `.p8` file, `APNS_KEY_ID` = the Key ID. Then redeploy.
   Never paste the key anywhere else.
4. **Run the database step**: paste `supabase/migrations/0045_push_notifications.sql` into the
   Supabase SQL editor and press **Run**. (Undo: `supabase/migrations/down/0045_down.sql`.)
5. **Build version 1.1** in Codemagic (Start new build → `ios-testflight`). The build signs the app
   with push included. Send it to App Review as usual.
6. When 1.1 is live, turn on **push_notifications** in Admin → Features.

Builds run from Xcode on a Mac use Apple's test push service: set `APNS_SANDBOX=true` in Vercel only
while testing one, then remove it.
