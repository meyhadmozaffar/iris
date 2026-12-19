# Iris

A social app for logging the art you see at museums and galleries — think Letterboxd, for exhibitions.

- **Home** — what your friends saw, featured shows near you and matched to your taste, and editorial picks. Shows closing within 21 days get a gold frame.
- **Search** — recent and suggested searches, live typeahead, and an On view widget with a map and a date-range calendar.
- **Log a visit** — find a show (or add one), up to 10 photos, artwork and artist per photo, visit date, a heart, a review with undo/redo, who you went with, tags. Drafts save automatically.
- **Profile** — an artwork banner and a gallery wall you can arrange (resize and reorder), then badges and stats.

This beta has no backend: sample people and shows are bundled, and everything you add is saved on the device.

## Local data

Iris encrypts app records with AES-GCM. Native builds keep the key in Expo SecureStore. Web builds require HTTPS or localhost and keep a non-exportable key in IndexedDB. The web key does not protect against scripts running on the same origin. Photo files remain under device storage controls.

The first launch migrates the previous plaintext records and removes device coordinates from custom venues. New venues without coordinates remain searchable and do not receive map pins. Reset removes Iris records and the key. There is no server recovery for a lost key. Install a new native build for this change.

## Run it

Use Node 24 for Expo and the storage tests.

```bash
npm install
npx expo start          # press i for the iOS simulator, w for web
npm run typecheck
npm run lint
npm test
```

Some features (maps, haptics, image picker) need a development build rather than Expo Go:
`npx eas-cli@latest build --profile development --platform ios`.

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
src/data/         types and bundled sample data
src/store.tsx     app state, saved to the device with AsyncStorage
assets/art/       public-domain paintings; assets/avatars/ sample profile photos (Tabler, MIT)
```
