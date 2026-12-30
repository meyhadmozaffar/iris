# Museum artwork search with DINOv2 Giant

In the visit form, take or add a photo, tap **Scan artwork**, then **Search**. Tap a candidate to fill the title and artist. Both remain editable. Dismiss leaves your fields unchanged. Only newly picked photos are eligible. Select a show to search its checklist and approved visitor references before the general collection. The app uses the selected show ID, including for a past visit. It does not infer location or use today's date. On a global fallback the app uses artist and title matches from the checklist to order close suggestions.

## Photograph the artwork

A single photo is enough to search. Include as much of the work as possible. For the museum search, Iris checks the full photograph and automatic crops. It uses the straightened canvas when available for detail matching and reading inscriptions. A separate label photo is optional.

Install Tesseract 5 on the scanner host for sparse text recognition (on macOS run `brew install tesseract`). Check `tesseract --list-langs` and set `IRIS_OCR_LANG` to installed languages such as `eng+fra` if needed. The default is English. If the executable or language is missing, or reading takes over two seconds, the visual search continues. No OCR model ships with the app.

A single unambiguous match at or above 0.85 skips verification. For weak or competing museum candidates, OpenCV checks up to six works. It compares SIFT features using a ratio test and RANSAC homography. Recovery below 0.85 requires a score of at least 0.72 and at least 12 geometrically consistent points distributed across both images. These thresholds are provisional. Above the standard cutoff, geometry helps order alternatives. A failed geometry check does not veto a strong visual result, since sculptures and flat colors may have few corresponding points. When nothing passes, the response can carry `maybe`: a work scoring at least 0.65 and at least 0.10 ahead of every other work, or up to three works within 0.10 when they are all by the same named artist. The app asks "Is it this?" or "Is it one of these?" and never fills one in by itself. Only the leading candidate may fetch a remote Met preview for verification. Other candidates need local images for this check.

When several candidates compete, Tesseract reads the full artwork and enlarged lower corners in memory. Matching artist words or multiple title words help order visually eligible works after geometry and exhibition context. A text match alone never identifies a work. Stylized handwriting can be missed. Exhibition references and gallery vectors keep their existing matching path.

## Pairing and review

Submissions are switched off for the first release. Without them the web app has no **Pair wall label** button, because the title and artist boxes are already on the card, and the phone app only fills in the title and artist. To work on submissions, start the server with IRIS_SUBMISSIONS=1 and the app with EXPO_PUBLIC_SCAN_SUBMISSIONS=1. Before releasing them, add reviewing, deletion on request and a privacy section about what is stored to PRIVACY.md and src/app/privacy.tsx. The steps below describe the full flow.

1. In a visit, pick an exhibition and attach an artwork photo. On its card choose **Pair wall label**. Use the camera, select a label photo, or type from the label. Reading label images requires an iOS or Android build with IrisLabel. The web version supports typing.
2. Correct the title, artist, year and medium. **Use for visit only** fills the title and artist on that photo. Posting a visit never contributes a reference by itself.
3. If you have permission to share, **Review contribution** shows the selected exhibition and details. **Submit for review** sends a reduced artwork photo and confirmed fields independently of saving the visit. The label photo and raw OCR text stay on device. Retain the receipt number.
4. The local scanner stores a small preview and Giant vectors for each view in SQLite, along with the label fields, show ID and name, method and submission time. Pending records cannot appear in search. When reviewing, compare the thumbnail and entered details against a trusted exhibition checklist and verify permission. Remove uncertain entries.
5. From scanner/ in the activated environment run `python references.py list`, then `python references.py preview 23` with the actual receipt number. Use `python references.py approve 23` to make it searchable in that show or `python references.py remove 23` to remove a pending or approved contribution. There are no network moderation endpoints. Updates are visible on the next scan without restarting.

For example, a scan of the bundled starry.jpg for Starry Nights should return **The Starry Night** from the exhibition checklist. A visitor's new work will only become a show-specific result after review. Submitting the same exact thumbnail for that show twice returns the same receipt. Conflicting labels require reviewer removal before resubmitting.

The default database is scanner/data/references.sqlite3. Set IRIS_REFERENCE_DB consistently for both server and reviewer to use a different database. Back it up separately from the replaceable model cache. The service is not hosted publicly yet. Shared production use still needs moderation staffing, backups and a user-facing removal channel.

## Local setup

Use Python 3.13 and Node with the app dependencies installed, including TypeScript. From the repository root, keep the environment outside Metro's project tree.

```sh
python3 -m venv ../iris-scan-env
source ../iris-scan-env/bin/activate
cd scanner
python -m pip install -r requirements.txt
python recognize.py
IRIS_LOCAL=1 OMP_NUM_THREADS=2 python -m uvicorn server:app --host 127.0.0.1 --port 8765 --limit-concurrency 8 --no-access-log
```

The first build downloads about 6.3 GB including the model, The Met's embeddings, metadata and one Chicago batch. Reserve at least 10 GB for the model, cached inputs, memory-mapped index and temporary files. Keep scanner/data outside source control. Set IRIS_MODEL_PATH to a local copy of the pinned Giant checkpoint for offline model loading. The encoder uses Apple Metal with half precision when available and CPU float32 otherwise. Set IRIS_DEVICE=cpu to force CPU inference.

In another terminal start Expo from the repository root with `npx expo start`. Development defaults point to the local service on iOS Simulator and web, and the host alias on Android Emulator. Open web at localhost:8081 or set IRIS_WEB_ORIGIN on the server to the exact browser origin. For a physical phone configure EXPO_PUBLIC_SCAN_URL with a reachable trusted HTTPS base URL and restart Expo. Production builds hide the control unless an HTTPS endpoint is configured. With IRIS_LOCAL=1 the server asks for no login and only answers this computer. A hosted server still needs transport security and a request logging policy.

## Sign-in and daily limits

Without IRIS_LOCAL=1, scans, title lookups and submissions need the Firebase login of an Iris account. The app sends it automatically. The server checks Google's signature, the project and the expiry before it reads the photo. Set IRIS_FIREBASE_PROJECT to use another Firebase project.

Each account gets 50 scans and 10 submissions per UTC day. Everyone together gets 2,000 scans and 200 submissions, because guest accounts are free to create. Change LIMITS in access.py. The counts live in data/usage.sqlite3 (IRIS_USAGE_DB). They hold the account ID and a number, never the photo, result or show, and earlier days are removed on the next use. This file belongs to one server. Running several copies of the server needs a shared store.

Never set IRIS_LOCAL on a hosted server. Behind a proxy on the same machine every visitor can look local.

Run `python -m pip install httpx` once, then `python -m unittest test_access`, for offline checks.

## Setting up a server

[deploy/setup.sh](deploy/setup.sh) turns a new Ubuntu 24.04 server into the scanner. It needs at least 8 GB of memory, 40 GB of disk and a web address that already points at the server. Copy the script to the server and run:

```sh
sudo bash setup.sh scan.example.com
```

It installs the programs, downloads the model, builds the artwork library, gets an https certificate and keeps the scanner running after a restart. The first run takes a few hours, mostly for the artwork library. Run it again to update to the newest version, pick up new shows or fill gaps after a museum website was down. Set IRIS_BRANCH to use a branch other than main. Read problems with `journalctl -u iris-scanner -n 50`.

Then build the app with EXPO_PUBLIC_SCAN_URL=https://scan.example.com. Until that is set, released builds hide the scan button.

## Data and verification

The Met provides [precomputed vectors](https://huggingface.co/datasets/metmuseum/openaccess-embeddings-dinov2-giant) for [Open Access works](https://huggingface.co/datasets/metmuseum/openaccess). The importer joins all 52 vector files to the compressed public-domain catalog by objectID. It validates model, dimension and unit length, then writes a memory-mapped float32 matrix alongside ordered metadata. Unmatched records and duplicate IDs are skipped. The server can fetch a public Met JPEG for a result if no local preview exists. Matching does not require a thumbnail download.

The default Chicago batch is shard 0, group 0 of the [LINKS Foundation dataset](https://huggingface.co/datasets/links-ads/artic-dataset). Only public-domain records with embedded images are indexed. An existing Small installation can reuse local JPEGs and metadata. Small vectors are never loaded. New builds and queries both use the [Giant checkpoint](https://huggingface.co/facebook/dinov2-giant), a 224px center crop, and L2-normalized 1,536-dimensional CLS features. Retrieval compares cosine scores from both collections, deduplicates views by museum and object ID, and abstains on exact top ties. The 0.85 cutoff is provisional. See [credits](../CREDITS.md).

To reproduce the additional Chicago and National Gallery batches, run these commands one at a time and restart the service.

```sh
python recognize.py --group artic 0 1
python modern.py nga-history --limit 256
python -m unittest test_verification
```

The historical import interleaves media and century groups from dated, accessioned, pre-1900 National Gallery objects with a primary open-access image. It keeps its own checkpoints alongside the modern index. Increase the limit in multiples of 64 for broader coverage.

Add Chicago groups with `python recognize.py --group artic 0 1` or process all Chicago shards with `python recognize.py --all` (about 18.6 GB additional transfer and substantial compute). Each finished group is checkpointed. Restart the server after adding groups. Use one importer at a time. For a fresh cache after changing the pinned sources or preprocessing, move the old scanner/data directory aside before rebuilding.

With the environment active in scanner/, check `curl http://127.0.0.1:8765/health` and run `python -m unittest -v test_scan`. Tests verify the published vector for Van Gogh’s *Wheat Field with Cypresses* and exercise sample photographs from both sources. They do not measure accuracy on independent visitor photos.

## International collections

Run `python world.py build` from the activated scanner environment, then restart the scanner. This recreates the international supplement from [world.csv](world.csv). The server downloads missing previews and generates its own DINOv2 Giant vectors in batches of 48. The app downloads neither the index nor the model. With the server running, check `/health` for the number of distinct works in `collections.world`, the number of collection IDs in `world.collections` and the country labels in `world.countries`.

A Wikidata collection can represent an institution, a department or a historical collection. Its country describes the collection. It does not establish where a work was made or where it is currently displayed. The result card links to the artwork’s Wikidata entry. Use that record to check attribution and alternate titles. Dates are the year from Wikidata and may be approximate.

### Resource use

The Met matrix stays memory-mapped. Supplementary batches stay in separate arrays so startup avoids another full copy. Search is exact and linear in the number of indexed views. Each extra image uses 6,144 bytes of float32 vector data, plus its metadata and preview. A larger deployment should measure query latency, memory and concurrency at the intended traffic level before adding more replicas. The local service uses one encoder at a time and allows up to two searches to verify matches or fetch previews concurrently. The server caches up to 128 reference previews. Visitor scans do not enter this cache.

### Growing the index

[collections.csv](collections.csv) is the discovery list. Only works in the separate image manifest become searchable. To add a collection, append its Wikidata QID, display name and country. Run these steps sequentially with a single importer.

```sh
python world.py discover --depth 8
python world.py gather --per-collection 1 --country-target 5
python world.py build
```

- Discovery samples up to eight Wikidata rows per collection by default, limited to paintings dated before 1900 with an image and creator statement. Query results are cached under data/world. Increasing depth requests a larger sample. The service does not guarantee stable ordering. For a deeper pass on uncovered collections alone, use `python world.py discover --missing-only --depth 32` before repeating the gather and build steps.
- Gathering tries every collection, then fills countries with fewer references where possible. Raise the per-collection target to add more works, subject to image availability. The operation appends to the manifest. Inspect metadata and rights before publishing changes. Repeated runs skip previously selected artwork IDs and original file hashes, and exclude existing European supplement filenames.
- The importer accepts JPEG or PNG references only when Commons explicitly reports public domain or CC0 and marks the image uncopyrighted. It checks the original file identifier and rights again when restoring missing previews. If a file changes, review it before updating the manifest. Temporary failures or missing rights information can leave gaps. Resume interrupted runs with the same commands.
- Keep scanner/data out of Git. For a manual removal, stop the server, retire the corresponding world index batches and cached thumbnail, update the manifest and rebuild. Keep approved visitor data separate. No paid API key is involved. Network transfer, hosting and embedding compute still use resources.

### Checking the loaded images

Run `python -m unittest test_world` for offline checks. With the scanner running, use `python check_world.py` to compare the manifest to the live service and rescan one perspective-distorted, darkened, JPEG-compressed reference per country. This checks retrieval and source display data. It cannot establish accuracy on independent visitor photos.

## Automatic artwork cropping and European references

The server preserves the original query and searches two more views when OpenCV finds a large, nearly rectangular contour around the center of the photo. A perspective transform straightens the detected canvas. An inset view trims possible frame material. The scanner uses the best similarity per reference across views before grouping by museum and artwork. If strong edges persist on at least three sides inside a broad frame, the scanner also checks a deeper inset. Alternatives must score within 0.03 of the best match. Bold stripes can pass for the edges of a canvas, so when a clearly larger rectangle is found once thin shapes such as barrier ropes are removed, that whole view is searched too. A missing boundary falls back to the original. This runs in memory and does not change the saved visit photo. The detector assumes a single centered work and may include a frame, miss a rotated painting or select a rectangular detail.

The European supplement uses independent Wikimedia Commons reproductions listed in [europe.csv](europe.csv). The manifest contains local identifiers scoped to a collection, not museum accession numbers. The importer caches thumbnails and creates a separate Giant index. Run `python recognize.py --europe` to add it to an existing build or refresh after missing downloads, and restart the server. See [credits](../CREDITS.md).

Run `python -m unittest -v test_references test_crop test_scan` with the service running. To compare the original, auto-cropped and verified results, run `python compare_scans.py photo1.jpg photo2.jpg` from this directory. The comparison uses the same catalog for all three searches and does not save queries or add them to the index. Do not treat a candidate as a verified identity without checking the reference.

## Modern collections and show catalogues

Run these optional imports from scanner/ after installing requirements and building the base index. Restart the local scanner afterwards.

```sh
python modern.py on-view --limit 1500
python modern.py cma --limit 384
python modern.py nga --limit 256
python modern.py moma
python modern.py whitney
python whitney_shows.py
python gallery_shows.py
```

`on-view` imports open-access works that the National Gallery, Chicago and Cleveland list as on display, paintings first, up to the limit for each museum. These are the works visitors are most likely to scan. Run it again to add works that have gone on display since. Works that have come down stay in the library. Add `--museum nga` (or `artic`, `cma`) to import one museum. Chicago and Cleveland imports cover paintings and sculpture.

`python modern.py all --kind Painting --limit 5000` adds every open-access painting these three museums hold, on display or not. Leave out `--kind` to include sculpture. Allow about 2–3 seconds per work on a computer without a graphics card. It can be stopped and run again.

Cleveland and the National Gallery provide visual references. The `cma` and `nga` commands prioritize paintings and sculpture from 1900 onward and require CC0 or an explicit open-access flag. Raise the limits to expand in 64-image batches. Run one import at a time. Completed batches are reused. A smaller limit does not remove older batches. The source snapshots live in data/modern. To rebuild a museum from newer data, move aside its source files, thumbnails and corresponding modern index batches together before reimporting. Keep data/references.sqlite3 separate.

`python modern.py moma-on-view --limit 2000` adds the works MoMA lists as on its walls, paintings and sculpture first. MoMA's list is CC0 but its pictures are not included in that license. Use this for private trials only, and get permission before running it on a public server. The pictures are kept to compare against and never sent to the app.

MoMA and Whitney supply catalogue metadata. Iris filters MoMA to catalogued records and skips missing artists or titles. It joins the files to listed artists by normalized full name. Single names and generic group labels are skipped for this join. Name collisions remain possible. Related works are labelled separately. Only close visual candidates can change rank. Checklist data cannot rescue a weak visual match or break an exact visual tie.

On startup, export-shows.cjs reads the same seed and Artguide listings as the app. Illustrated checklist entries are synchronized from bundled JPEGs. The previous checklist.csv is a snapshot for comparison only. Removed bundled works are retired without touching visitor records. Rerun the two show importers after updating Artguide, then restart. The Whitney importer checks the venue, exhibition title and number of linked works against the museum's collection pages. The gallery importer checks supported exhibition links, artwork paths and artist credits, skipping unmatched captions. These pages can be partial. The importers retain the last successful result if a page becomes unavailable. The server ignores saved lists when the show title, ID or gallery link changes. Whitney and gallery credits are text-only by default.

To try it, open a visit at Roy Lichtenstein’s Like New, add a photo and tap **Scan artwork**. Choose **Choose from this show’s titles**, then search for Little Big Painting. Check the label before selecting. This also works after an unsuccessful scan. The phone searches the downloaded list locally. The server endpoints are GET /exhibitions for coverage, GET /exhibitions/{id}/works for titles and GET /health for the independent visual index. Counts for related works include repeated artists across shows.

Run `python -m unittest -v test_exhibitions test_references test_crop test_scan` with the server running. These tests use fixtures and altered copies of reference images. They do not measure accuracy on visitor photos.

## Gallery recognition without saved images

Gallery image imports start disabled. The domain list in gallery_shows.py supports reading public credits. It does not grant permission to index images. Record an approved scope in gallery_permissions.json. Use the exact gallery hostname and the Iris show IDs covered by the agreement. This example uses an inactive domain.

```json
{
  "gallery.example": {
    "basis": "Internal reference to permission for visual search",
    "shows": ["e_af_123"],
    "until": "2027-06-30",
    "imageHosts": ["static-assets.artlogic.net"],
    "exclude": ["https://gallery.example/exhibitions/123/works/42/"]
  }
}
```

Set IRIS_GALLERY_POLICY to use a policy file kept elsewhere, for example a time-limited beta trial. Set it for the server as well as the import, since both remove works the current policy does not cover. State the real basis in the file: a trial is not a permission. The import waits 10 seconds between pictures, as the shared picture host asks.

Keep private agreements outside the repository. The gallery must be supported by gallery_shows.py. Same-host images are accepted. The only additional supported image host is the Artlogic CDN shown above, which you can omit by setting imageHosts to an empty list. Use a single "*" entry in shows only for gallery-wide permission. The review deadline is inclusive in UTC. Exclusions are exact artwork page URLs.

With the scanner Python environment active, run `python gallery_shows.py`. The normal Artguide import also runs this step when permissions are configured, unless you pass --no-images. It only fetches image candidates attached to a matching artwork credit in the show. Unavailable pages can leave previously indexed works in place, so explicitly exclude any withdrawn work. A changed image URL triggers re-encoding. For a replacement at an unchanged URL, exclude that page, run the purge command, then reauthorize it and refresh.

The importer decodes images in memory and stores the Giant vector, model ID, artwork credit, exhibition, originating host, gallery page and a fingerprint of the image URL in data/gallery-vectors.sqlite3. It never writes image files, thumbnails or image URLs to that database. Existing museum, visitor and show cover workflows are separate. A match is scoped to its show and links to the original page. New vectors are visible immediately. Restart the scanner to reload title lists.

Remove a host or show grant, or add excluded artwork URLs, and run `python gallery_vectors.py` to purge and count retained vectors immediately. The scanner also applies revocations and expiry at startup and before gallery searches. Missing or invalid permission data disables access and can purge existing entries. The gallery database is separate from visitor submissions. Run `python -m unittest -v test_gallery_vectors` for offline checks.

## Mobile backlog

- [ ] Meyhad — [Evaluate hosted artwork recognition for unmatched mobile scans](../docs/hosted-artwork-recognition.md).
- [ ] Meyhad — [Optional SearchAPI test for the 20 visitor photos](../docs/hosted-artwork-recognition.md#optional-searchapi-test).
