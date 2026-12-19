# Iris

A social app for logging the art you see at museums and galleries — think Letterboxd, for exhibitions.

## Try the beta

**[Open Iris in your browser →](https://meyhadmozaffar.github.io/iris/)** Works best on a phone. Nothing to install, and nothing you add leaves your browser.

Found a bug, got confused, or have an idea? **[Send beta feedback](https://github.com/meyhadmozaffar/iris/issues/new?template=beta-feedback.yml)** (needs a free GitHub account), or use Settings → Send feedback in the app.

<p>
  <img src="docs/screenshots/home.jpg" width="180" alt="Home: friends' visits, featured and picked shows">
  <img src="docs/screenshots/search.jpg" width="180" alt="Search with the On view map">
  <img src="docs/screenshots/log.jpg" width="180" alt="Log a visit">
  <img src="docs/screenshots/profile.jpg" width="180" alt="Profile with gallery wall">
  <img src="docs/screenshots/post.jpg" width="180" alt="A visit post">
</p>

### What to try

- **Home** — what your friends saw, featured shows near you and matched to your taste, and editorial picks. Shows closing within 21 days get a gold frame.
- **Search** — recent and suggested searches, live typeahead, and an On view widget with a map and a date-range calendar.
- **Log a visit** (the + button) — find a show (or add one), add photos, the artwork and artist for each, the date, a heart, a review with undo/redo, who you went with, and tags. Drafts save automatically.
- **Profile** — change the banner, then tap **Arrange wall** to resize and reorder your gallery wall.

### Known limits of this beta

- Other people, shows and posts are **sample content**; there are no accounts yet.
- Your visits are saved **only in the browser you use** — they don't carry over between devices, and clearing site data erases them. Settings → Reset demo data starts over.
- On the web, the map is a simplified drawing (the phone app uses real maps), there's no haptic feedback, and drafts don't keep their photos.

## Run it

```bash
npm install
npx expo start          # press i for the iOS simulator, w for web
npm run typecheck
```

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
src/data/         types and bundled sample data
src/store.tsx     app state, saved to the device with AsyncStorage
assets/art/       public-domain paintings; assets/avatars/ sample profile photos (Tabler, MIT)
```
