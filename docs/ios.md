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

Project files: `capacitor.config.json`, `ios/` (the Xcode project), `native/www/` (the offline page).
None of them are deployed to the website (`.vercelignore`).

## Run it on your iPhone (free, about 45 minutes the first time)

You need: the Mac (macOS Sequoia 15.6 or newer), your iPhone, and a cable.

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

## Publish to the App Store (needs the Apple Developer Program, $99/year)

1. Join at https://developer.apple.com/programs/enroll/ (as yourself, or as the company once the LLC has
   a D-U-N-S number).
2. In https://appstoreconnect.apple.com create the app: name **Abremi**, bundle ID `app.abremi`,
   primary language English.
3. Still to prepare before submitting (we'll do these together):
   - a **review sign-in** that works without an email inbox (sign-in uses an emailed code);
   - screenshots (6.9-inch iPhone), description, keywords, support and privacy-policy links
     (https://abremi.app/#contact, https://abremi.app/#privacy);
   - the privacy "nutrition label" (email address, user content, identifiers; no tracking);
   - age rating questionnaire (members can post: user-generated content with reporting and blocking).
4. In Xcode: choose **Any iOS Device** as the destination, then **Product › Archive**. When it finishes,
   click **Distribute App › App Store Connect › Upload**.
5. In App Store Connect, pick the uploaded build, fill in the listing and press **Submit for Review**.

## Updating the native shell

Only needed when this folder changes (icons, permissions, plugins), not for website changes:
download the new ZIP, run `npm install` and `npm run ios`, raise **Version** or **Build** under
App › General in Xcode, then Archive and upload again.
