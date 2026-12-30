# Iris

A social app for logging the art you see at museums and galleries — think Letterboxd, for exhibitions.

## Try the beta

**[Open Iris in your browser →](https://meyhadmozaffar.github.io/iris/)** Works best on a phone. Opening the link creates your profile; if you already added an email and password, tap **Log in**. For an existing device-only profile, open Settings → Save your account on the original device before switching devices.

Found a bug, got confused, or have an idea? **[Send beta feedback](https://github.com/meyhadmozaffar/iris/issues/new?template=beta-feedback.yml)** (needs a free GitHub account), or use Settings → Send feedback in the app.

<p>
  <img src="docs/screenshots/home.jpg" width="180" alt="Home: friends' visits, featured and picked shows">
  <img src="docs/screenshots/search.jpg" width="180" alt="Search with the On view map">
  <img src="docs/screenshots/log.jpg" width="180" alt="Log a visit">
  <img src="docs/screenshots/profile.jpg" width="180" alt="Profile with gallery wall">
  <img src="docs/screenshots/post.jpg" width="180" alt="A visit post">
</p>

### What to try

- **Accounts** — opening the link creates your account; pick a name and @handle, then find and follow friends from Search or send them an invite link.
- **Home** — what the people you follow saw, featured shows near you and matched to your taste, and editorial picks. Shows closing within 21 days get a gold frame.
- **Search** — recent and suggested searches, live typeahead, and an On view widget with a map and a date-range calendar.
- **Log a visit** (the + button) — find a show (or add one) and its title and location fill in; add photos, the artwork and artist for each, the date, a heart, a review with undo/redo, who you went with, and tags. Drafts save automatically.
- **Profile** — change the banner artwork, then tap **Arrange wall** to resize and reorder your gallery wall.

### Known limits of this beta

- Everything you post is visible to everyone using Iris; there are no private accounts or blocking yet.
- Until you add an email and password (Settings → Save your account), your account only opens in the browser you started in. Clearing site data loses it.
- Photos are shrunk to about 1080px so they fit the free Firebase plan.
- On the web, the map is a simplified drawing (the phone app uses real maps), there's no haptic feedback, and drafts don't keep their photos.

## Run it

Use Node 24 for Expo and the TypeScript-backed tests. To test locally, start the emulators and set `EXPO_PUBLIC_FIREBASE_EMULATORS=1` when starting Expo. Without that variable the checked-in configuration connects to the live project.

```bash
npm install
npm run emulators       # local Firebase (auth, database, photo storage); needs Java 21+
EXPO_PUBLIC_FIREBASE_EMULATORS=1 npx expo start  # in a second terminal
npm run typecheck
npm run test:rules      # security rules tests, with the emulators running
```

Before releasing the visit history and deletion changes, deploy the checked-in Firestore rules and indexes together with `npx firebase deploy --only firestore:rules,firestore:indexes --project <your-project-id>`. Wait for the posts index on `userId` and descending `createdAt` to finish building before publishing the client. The friends feed uses this index. Deletion requires the rules for removing companion tags and anonymizing catalog contributions.

Account deletion reads posts and comments in pages to find legacy reactions and comment threads. It verifies cleanup against the server before removing the authentication account. Keep the device online until deletion finishes. If interrupted, reopen Iris on the same device and retry.

## Firebase setup (once)

Iris runs on Firebase's **Blaze** plan, which the server that names artworks needs.

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) (no billing needed).
2. **Authentication → Get started → Sign-in method**: enable **Anonymous** and **Email/Password** before releasing the client. Existing anonymous users can link credentials without changing their Firebase UID.
3. **Authentication → Settings → Authorized domains**: add `meyhadmozaffar.github.io`.
4. **Firestore Database → Create database** (production mode, any location).
5. **Project settings → Your apps**: add a web app and copy its config into `FIREBASE_CONFIG` in `src/config.ts`. These values identify the project and are safe to commit; the security rules are what protect the data.
6. **Firestore → Rules**: paste in [`firestore.rules`](firestore.rules) and publish (or `npx firebase login`, then `npm run rules:deploy -- --project <your-project-id>`).

Photos are saved in Firestore too (`PHOTO_STORE = 'firestore'` in `src/config.ts`): each is shrunk to about 1080px and kept as its own document, loaded only when shown. For full-size photos later, upgrade to Blaze, create Storage, deploy [`storage.rules`](storage.rules), and set `PHOTO_STORE = 'storage'`.

Naming the art in photos is off until its server function is deployed: see [`docs/prs/name-the-artwork`](docs/prs/name-the-artwork/READ_THIS_FIRST.md). It needs the Blaze plan. To test it with the emulators, run `npm install --prefix functions` and put `ANTHROPIC_API_KEY=...` in `functions/.secret.local` (never committed; real lookups cost money). `npm test --prefix functions` needs neither.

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
