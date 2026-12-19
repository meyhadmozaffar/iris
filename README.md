# Iris

A social app for logging the art you see at museums and galleries — think Letterboxd, for exhibitions.

## Try the beta

**[Open Iris in your browser →](https://meyhadmozaffar.github.io/iris/)** Works best on a phone. Nothing to install: sign in with your email, make a profile, and follow your friends.

Found a bug, got confused, or have an idea? **[Send beta feedback](https://github.com/meyhadmozaffar/iris/issues/new?template=beta-feedback.yml)** (needs a free GitHub account), or use Settings → Send feedback in the app.

<p>
  <img src="docs/screenshots/home.jpg" width="180" alt="Home: friends' visits, featured and picked shows">
  <img src="docs/screenshots/search.jpg" width="180" alt="Search with the On view map">
  <img src="docs/screenshots/log.jpg" width="180" alt="Log a visit">
  <img src="docs/screenshots/profile.jpg" width="180" alt="Profile with gallery wall">
  <img src="docs/screenshots/post.jpg" width="180" alt="A visit post">
</p>

### What to try

- **Accounts** — sign in with an emailed link, pick a name and @handle, then find and follow friends from Search or send them an invite link.
- **Home** — what the people you follow saw, featured shows near you and matched to your taste, and editorial picks. Shows closing within 21 days get a gold frame.
- **Search** — recent and suggested searches, live typeahead, and an On view widget with a map and a date-range calendar.
- **Log a visit** (the + button) — find a show (or add one), add photos, the artwork and artist for each, the date, a heart, a review with undo/redo, who you went with, and tags. Drafts save automatically.
- **Profile** — change the banner, then tap **Arrange wall** to resize and reorder your gallery wall.

### Known limits of this beta

- Everything you post is visible to every signed-in member; there are no private accounts or blocking yet.
- Sign-in links open the web version. The phone app can't finish an email sign-in yet.
- On the web, the map is a simplified drawing (the phone app uses real maps), there's no haptic feedback, and drafts don't keep their photos.

## Run it

```bash
npm install
npm run emulators       # local Firebase (auth, database, photo storage); needs Java 21+
npx expo start          # in a second terminal; press i for the iOS simulator, w for web
npm run typecheck
npm run test:rules      # security rules tests, with the emulators running
```

Until `FIREBASE_CONFIG` in [`src/config.ts`](src/config.ts) is filled in, the app talks to the local emulators. Sign-in emails aren't really sent there: open the link from the emulator log, or from `http://127.0.0.1:9099/emulator/v1/projects/demo-iris/oobCodes`.

## Firebase setup (once)

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) and switch it to the **Blaze** plan (needed for photo storage). Set a budget alert under Billing.
2. **Authentication → Sign-in method**: enable **Email/Password**, then turn on **Email link (passwordless sign-in)**.
3. **Authentication → Settings → Authorized domains**: add `meyhadmozaffar.github.io`.
4. Create a **Firestore database** and **Storage** (production mode).
5. **Project settings → Your apps**: add a web app and copy its config into `FIREBASE_CONFIG` in `src/config.ts`. These values identify the project and are safe to commit; the security rules are what protect the data.
6. Publish the rules: `npx firebase login`, then `npm run rules:deploy -- --project <your-project-id>` (or paste [`firestore.rules`](firestore.rules) and [`storage.rules`](storage.rules) into the console).

Some features (maps, haptics, image picker) need a development build rather than Expo Go:
`npx eas-cli@latest build --profile development --platform ios`.

## How the web beta is published

Every push to `main` runs [`.github/workflows/beta.yml`](.github/workflows/beta.yml): typecheck, build the web app, publish to GitHub Pages. Pull requests get the typecheck and build only. The site lives under `/iris`, set by `experiments.baseUrl` in `app.json`.

## Ship a TestFlight build

One-time setup:

1. Join the [Apple Developer Program](https://developer.apple.com/programs/) ($99/year).
2. Create a free [Expo account](https://expo.dev/signup), then `npx eas-cli@latest login`.
3. In `app.json`, check `ios.bundleIdentifier` (`com.irisart.app`) — it must be unique on the App Store and can't change after the first upload.
4. Run `npx eas-cli@latest init` to link the project (adds `extra.eas.projectId` to `app.json`).

Each build:

```bash
npx eas-cli@latest build --platform ios --profile production   # signs with your Apple account; EAS creates certificates
npx eas-cli@latest submit --platform ios --latest              # uploads to App Store Connect
```

The build number increments automatically. After Apple finishes processing (about 10–30 minutes), add testers in App Store Connect → TestFlight. Internal testers (up to 100 people on your team) can install right away; external testers need a short Beta App Review, plus a privacy policy URL — link to [`PRIVACY.md`](PRIVACY.md) on GitHub.

## Project layout

```
src/app/          routes (Expo Router): tabs, post, exhibition, user, browse, edit, settings, privacy
src/components/   UI pieces (PostCard, GalleryWall, LogForm, OnViewWidget, VenueMap…)
src/data/         types and the bundled catalog (venues, artworks, exhibitions)
src/firebase/     Firebase setup and photo uploads
src/store.tsx     app state, synced live with Firestore
firestore.rules   who can read and write what; storage.rules for photos
tests/            security rules tests
assets/art/       public-domain paintings
```
