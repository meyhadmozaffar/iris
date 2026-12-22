# Gallery and museum shows from Artforum (New York, LA, San Francisco)

## What changed

Iris now has **394 current shows at 307 galleries and museums**, from Artforum's Artguide (artguide.artforum.com):

| City | Shows |
|---|---|
| New York | 329 (Chelsea, Tribeca/SoHo, Lower East Side, Brooklyn, Uptown and more) |
| Los Angeles | 47 |
| San Francisco | 18 |

They work like the shows we already had, such as Bacon / de Kooning and Krasner and Pollock:

- **Log a visit:** you can tag any of them. The "On view now" row starts with **shows near you**. In New York you see our picks (Krasner and Pollock, Bacon / de Kooning) first, then the closest galleries. In LA you see LA galleries, and in San Francisco, SF ones. If location is off, it uses New York. Search also finds them by show, gallery, artist or neighbourhood (try "Rothko" or "Chelsea").
- **Map and timeline (Search tab):** every show is a pin on the map, and appears on the calendar for the days it's open. Your own city is listed first: someone in LA sees "Los Angeles · 43" before "New York · 317".
- **Home → Featured:** "Near you" now uses these, so an LA person sees LA shows a few blocks away.
- **Show pages** list the dates, gallery, neighbourhood and artists, plus a **Details on Artforum Artguide** link to the full listing.

## What we copied, and what we didn't

We kept only **facts**: show title, gallery, neighbourhood, map position, dates and artist names. We **didn't copy Artforum's photos or press text**. Each show gets a plain colour block instead of a picture, and its description is a short line we write ("With Gottlieb and Rothko at 125 Newbury in Tribeca/SoHo, New York"). The link sends people to Artforum for the rest.

**Your call:** Artforum's site doesn't offer this list for reuse, so ideally ask them (or a gallery-listings partner) for permission before a wide launch. It's fine for the beta, but worth knowing.

## Keeping it fresh

This is a snapshot from Dec 22, 2026. Shows close and new ones open, so the list needs refreshing every few weeks. Ask Claude to "refresh the Artforum shows". It runs `tools/artforum_pull.py`, which re-downloads all three cities, pausing politely between requests, and then makes a PR.

## Screenshots

[A show page](show-page.png) · [Home in Los Angeles](home-los-angeles.png) · [The map in Los Angeles](map-los-angeles.png)

## What I checked

- Typecheck, lint, unit tests and the iPhone build all pass.
- **Two-person browser test**, with one person in New York (Chelsea) and one in Los Angeles:
  - each sees their own city's shows first in Log a visit;
  - the LA person tagged a show at MOCA and posted it;
  - searching "Rothko" finds the Gottlieb/Rothko show, and its page has the Artforum link;
  - the map lists each person's city first;
  - Home's Featured shows nearby LA galleries (0.3–0.7 mi).
  No page errors.
- The earlier sign-up, sign-in, typing and delete-account tests still pass.
- I fixed a small crash in Search that test data had revealed: a person with no join date. Real sign-ups always have one, so it was unlikely in real use.

## What still needs checking

- Scroll through the map on your phone. New York now has ~300 pins.
- The permission question above.
- No Firebase changes are needed for this one.
