# Gallery and museum shows from Artforum (New York, LA, San Francisco)

## What changed

Iris now has **374 current shows at 291 galleries and museums**, from Artforum's Artguide (artguide.artforum.com):

| City | Shows |
|---|---|
| New York | 315 (Chelsea, Tribeca/SoHo, Lower East Side, Brooklyn, Uptown and more) |
| Los Angeles | 44 |
| San Francisco | 15 |

They work like the shows we already had, such as Bacon / de Kooning and Krasner and Pollock:

- **Log a visit:** you can tag any of them. The "On view now" row starts with **shows near you**. In New York you see our picks (Krasner and Pollock, Bacon / de Kooning) first, then the closest galleries. In LA you see LA galleries, and in San Francisco, SF ones. If location is off, it uses New York. Search also finds them by show, gallery, artist or neighbourhood (try "Rothko" or "Chelsea").
- **Map and timeline (Search tab):** every show is a pin on the map, and appears on the calendar for the days it's open. Your own city is listed first: someone in LA sees "Los Angeles · 43" before "New York · 317".
- **Home → Featured:** "Near you" now uses these, so an LA person sees LA shows a few blocks away.
- **Show pages** list the dates, gallery, neighbourhood and artists, plus a **Details on Artforum Artguide** link to the full listing.

## Pictures

Each show gets a picture in this order:

1. **The gallery's own image (beta only).** For **97 shows** so far, we found the show's page on the gallery's own website and use the preview image the gallery publishes there, the same one iMessage or Slack show for a link. The image loads straight from the gallery's site: we don't copy or store it. The show page credits it: "Image courtesy *gallery* · View on their site". We skip sites whose robots.txt says no. If a gallery's image won't load, the poster shows instead.
2. **Visitors' photos.** When someone logs a visit with a photo, it becomes that show's picture everywhere (Home, Search, the map list, Log a visit, plans). On the show page, visitors' photos line up after the show's own images ([screenshot](visitor-photo.png)).
3. **A plain cover.** Otherwise the show gets a single-colour cover with the **whole show title**, never cut off: the type shrinks until every word fits, even on the smallest thumbnails. Bigger covers also show the artists above the title and the gallery below it ([Search](covers-search.png), [Log a visit](covers-log.png), [a show page](show-page.png)). We tried painting backgrounds in each show's style and decided plain covers look better.

**Before the public launch:** turn off option 1 and ask galleries for permission instead. It's a one-line change, and we can write the email to galleries then. Artforum's own text and photos aren't used anywhere. We only kept facts (title, gallery, neighbourhood, map position, dates, artists).

## Keeping it fresh, automatically

A GitHub job, **Refresh shows**, runs **every Monday morning**:
- it re-pulls Artforum's current list for all three cities;
- new shows appear and closed ones are removed;
- it looks up gallery images for new shows only (and tries again after two weeks for ones it couldn't find);
- it checks the app still builds, then publishes to the beta.

Nothing to do on your side. To run it any time, go to GitHub → **Actions** → **Refresh shows** → **Run workflow**. Between runs, the app already hides shows past their closing date.

**Permission:** Artforum's site doesn't offer the list for reuse. That's fine for the beta, but worth asking them (or a listings partner) before a wide launch.

## Screenshots

[Plain covers in Search](covers-search.png) · [Plain covers in Log a visit](covers-log.png) · [A show page with a plain cover](show-page.png) · [A visitor's photo on a show page](visitor-photo.png) · [The map in Los Angeles](map-los-angeles.png)

## What I checked

- Typecheck, lint, unit tests and the iPhone build all pass.
- **Pictures, in the browser:**
  - plain covers, with full titles, on Home, Search, Log a visit and show pages;
  - a visitor's photo showing on the show page after a visit was logged with it;
  - a sample gallery image with its credit line;
  - a broken gallery image falling back to the plain cover.
- **The weekly job ran on GitHub for real:** it pulled 374 shows and found images for 103. I checked every match against its show and removed 6 weak ones (a news post, an artist page, and pages matched twice).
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

- **The real gallery images.** I can't open gallery websites from here, so I haven't seen them in the app myself. Have a look on the beta after merging. If one looks wrong, tell me the show and I'll block it.

- Scroll through the map on your phone. New York now has ~300 pins.
- The permission question above.
- No Firebase changes are needed for this one.
