"""Local modern collection imports. Image permissions are source-specific."""
import argparse
import csv
from collections import defaultdict
from itertools import zip_longest
import io
import json
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib3.exceptions import HTTPError

import requests
from PIL import Image, ImageOps

DATA = Path(__file__).resolve().parent / "data" / "modern"
WHITNEY = "https://raw.githubusercontent.com/whitneymuseum/open-access/main/artworks.csv"
MOMA = "https://media.githubusercontent.com/media/MuseumofModernArt/collection/main/Artworks.csv"
CMA_FIELDS = "id,title,creation_date,creation_date_earliest,creators,images,share_license_status,type"
CMA = ("https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&created_after=1900"
       f"&limit=500&fields={CMA_FIELDS}")
HEADERS = {"User-Agent": "IrisArtScanner/1.0"}


def cached(name, url):
    DATA.mkdir(parents=True, exist_ok=True)
    path = DATA / name
    if not path.exists():
        response = requests.get(url, timeout=120)
        response.raise_for_status()
        temp = path.with_suffix(".part")
        temp.write_bytes(response.content)
        temp.replace(path)
    return path


def moma(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row["Cataloged"] == "Y" and row["Artist"].strip() and row["Title"].strip():
                yield dict(source="moma", objectID=int(row["ObjectID"]), title=row["Title"],
                           artistDisplayName=row["Artist"], objectDate=row["Date"], medium=row["Medium"])


def moma_on_view(path):
    """Works on MoMA's walls now. The list is CC0 but the pictures are not, so this is for private trials only."""
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if (row["OnView"].strip() and row["Title"].strip()
                    and row["ImageURL"].startswith("https://www.moma.org/media/")):
                yield dict(source="moma", objectID=int(row["ObjectID"]), title=row["Title"],
                           artistDisplayName=row["Artist"], objectDate=row["Date"], kind=row["Classification"],
                           room=row["OnView"].strip('"'), url=row["ImageURL"])


def whitney(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row["artists"].strip() and row["title"].strip():
                yield dict(source="whitney", objectID=int(row["id"]), title=row["title"],
                           artistDisplayName=row["artists"], objectDate=row["display_date"], medium=row["medium"])


def cleveland_record(row):
    url = ((row["images"] or {}).get("web") or {}).get("url", "")
    if (row["share_license_status"] != "CC0" or not row["title"]
            or not url.startswith("https://openaccess-cdn.clevelandart.org/")):
        return None
    artist = ", ".join(c["name"] for c in row["creators"] if c.get("name") and c.get("use_in_caption"))
    return dict(source="cma", objectID=row["id"], title=row["title"], artistDisplayName=artist,
                objectDate=row["creation_date"] or "", kind=row["type"], url=url)


def cleveland():
    skip = 0
    while True:
        page = json.loads(cached(f"cma-{skip}.json", CMA + f"&skip={skip}").read_bytes())
        yield from filter(None, map(cleveland_record, page["data"]))
        skip += len(page["data"])
        if skip >= page["info"]["total"]:
            break
        if not page["data"]:
            raise ValueError("Incomplete Cleveland response")


NGA = "https://raw.githubusercontent.com/NationalGalleryOfArt/opendata/main/data/"


def national_gallery(objects, images, historical=False, on_view=False, kinds=None):
    with images.open(encoding="utf-8-sig", newline="") as f:
        urls = {r["depictstmsobjectid"]: r["iiifurl"] for r in csv.DictReader(f)
                if r["openaccess"] == "1" and r["viewtype"] == "primary"
                and r["iiifurl"].startswith("https://api.nga.gov/iiif/")}
    with objects.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            key = row["objectid"]
            if not (key in urls and row["title"] and row["beginyear"].isdigit() and row["accessioned"] == "1"):
                continue
            if on_view:
                # A location is only published for works currently in a gallery.
                wanted = row["locationid"]
            elif kinds:
                wanted = row["classification"] in kinds
            else:
                wanted = (int(row["beginyear"]) < 1900) == historical
            if not wanted:
                continue
            yield dict(source="nga", objectID=int(key), title=row["title"],
                       artistDisplayName=row["attribution"], objectDate=row["displaydate"],
                       kind=row["classification"], century=int(row["beginyear"]) // 100,
                       url=urls[key] + "/full/!512,512/0/default.jpg")


def fetch_page(url, params):
    for attempt in range(4):
        try:
            response = requests.get(url, params=params, headers=HEADERS, timeout=30)
            if response.status_code < 500:
                break
        except (requests.Timeout, requests.ConnectionError):
            if attempt == 3:
                raise
        time.sleep(2 ** attempt)
    response.raise_for_status()
    return response.json()


def cleveland_on_view(kinds=("Painting", "Sculpture"), on_view=True):
    for kind in kinds:
        skip, total = 0, 1
        while skip < total:
            page = fetch_page("https://openaccess-api.clevelandart.org/api/artworks/",
                              dict({"currently_on_view": ""} if on_view else {}, cc0=1, has_image=1, type=kind,
                                   limit=100, skip=skip, fields=CMA_FIELDS))
            if not page["data"]:
                raise ValueError("Incomplete Cleveland response")
            yield from filter(None, map(cleveland_record, page["data"]))
            skip, total = skip + len(page["data"]), page["info"]["total"]


# The search API stops at 1,000 results, so ask for each kind and period separately.
CHICAGO_PERIODS = [(None, 1500), (1500, 1700), (1700, 1800), (1800, 1850), (1850, 1880), (1880, 1900), (1900, 1920), (1920, None)]


def chicago_on_view(kinds=("Painting", "Sculpture"), on_view=True):
    for kind in kinds:
        for start, end in [(None, None)] if on_view else CHICAGO_PERIODS:
            terms = {"is_public_domain": "true", "artwork_type_title.keyword": kind}
            if on_view:
                terms["is_on_view"] = "true"
            query = {f"query[bool][must][{i}][term][{k}]": v for i, (k, v) in enumerate(terms.items())}
            for edge, year in (("gte", start), ("lt", end)):
                if year is not None:
                    query[f"query[bool][must][{len(terms)}][range][date_start][{edge}]"] = year
            page, pages = 1, 1
            while page <= pages:
                data = fetch_page("https://api.artic.edu/api/v1/artworks/search",
                                  dict(query, limit=100, page=page, fields="id,title,artist_title,date_display,image_id"))
                if data["pagination"].get("total", 0) > 1000:
                    print("Only the first 1,000 of", data["pagination"]["total"], kind, start, end, flush=True)
                for row in data["data"]:
                    if row["image_id"] and row["title"]:
                        yield dict(source="artic", objectID=row["id"], title=row["title"],
                                   artistDisplayName=row["artist_title"] or "", objectDate=row["date_display"] or "",
                                   kind=kind, url=f"https://www.artic.edu/iiif/2/{row['image_id']}/full/843,/0/default.jpg")
                pages = min(data["pagination"]["total_pages"], 10)
                page += 1
                time.sleep(1)


def download(url):
    with requests.get(url, headers=HEADERS, timeout=20, stream=True, allow_redirects=False) as response:
        # Chicago refuses to enlarge, so a picture narrower than the size asked for needs a smaller one.
        if response.status_code == 403 and "/full/843,/" in url:
            return download(url.replace("/full/843,/", "/full/400,/"))
        response.raise_for_status()
        return response.raw.read(8_000_001)


def thumbnail(record):
    from bulk import ROOT
    path = ROOT / f"{record['source']}-{record['objectID']}.jpg"
    if not path.exists():
        try:
            if record["source"] == "moma":
                time.sleep(1)
            raw = download(record["url"])
            if len(raw) > 8_000_000:
                raise ValueError("Oversize preview")
            with Image.open(io.BytesIO(raw)) as im:
                im.thumbnail((512, 512))
                temp = path.with_suffix(".part")
                ImageOps.exif_transpose(im).convert("RGB").save(temp, "JPEG", quality=85)
                temp.replace(path)
        except (OSError, ValueError, Image.DecompressionBombError, requests.RequestException, HTTPError) as error:
            print("Skipped", path.name, error, flush=True)
            return None
    return dict(record, thumbnail=path.name)


def balanced_history(records):
    """Interleave centuries and media so small imports cover more than the first run of IDs."""
    groups = defaultdict(list)
    for row in records:
        groups[row["century"], row["kind"]].append(row)
    for batch in zip_longest(*(groups[key] for key in sorted(groups))):
        yield from (row for row in batch if row is not None)


def by_kind(records):
    priority = ["Painting", "Sculpture", "Drawing", "Photograph", "Print"]
    return sorted(records, key=lambda r: priority.index(r["kind"]) if r["kind"] in priority else 99)


def indexed(source):
    """Works already in the library, so a repeat import only adds what is new on display."""
    from index_cache import INDEX, cached_records
    return {r["objectID"] for path in INDEX.glob(f"{source}-*.npz") for r in cached_records(path)}


def build_on_view(records, limit, workers=4):
    from index_cache import INDEX
    INDEX.mkdir(parents=True, exist_ok=True)
    rows = list({r["objectID"]: r for r in records}.values())[:limit]
    if not rows:
        return
    source = rows[0]["source"]
    done = indexed(source)
    todo = [r for r in rows if r["objectID"] not in done]
    print(source, len(rows), "works,", len(todo), "to add", flush=True)
    encoder = None
    with ThreadPoolExecutor(workers) as pool:
        for start in range(0, len(todo), 64):
            ready = list(filter(None, pool.map(thumbnail, todo[start:start + 64])))
            if ready:
                from recognize import Encoder, write_index
                encoder = encoder or Encoder()
                write_index(encoder, ready, INDEX / f"{source}-view-{ready[0]['objectID']}.npz")


def build(records, limit, series="modern"):
    from index_cache import INDEX, cached_records
    INDEX.mkdir(parents=True, exist_ok=True)
    rows = list({r["objectID"]: r for r in records}.values())
    print(len(rows), "eligible", flush=True)
    encoder = None
    with ThreadPoolExecutor(4) as pool:
        for start in range(0, min(limit, len(rows)), 64):
            batch = rows[start:min(start + 64, limit)]
            output = INDEX / f"{batch[0]['source']}-{series}-{start}.npz"
            previous = cached_records(output)
            if previous and [r["objectID"] for r in previous][:len(batch)] == [r["objectID"] for r in batch]:
                continue
            ready = list(filter(None, pool.map(thumbnail, batch)))
            if ready:
                from recognize import Encoder, write_index
                encoder = encoder or Encoder()
                write_index(encoder, ready, output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", choices=["all", "cma", "moma", "moma-on-view", "nga", "nga-history", "on-view", "whitney"])
    parser.add_argument("--limit", type=int, default=256, help="Most works to import (per museum for on-view and all)")
    parser.add_argument("--museum", choices=["artic", "cma", "nga"], action="append", help="on-view and all: only this museum")
    parser.add_argument("--kind", choices=["Painting", "Sculpture"], action="append", help="all: only this kind")
    args = parser.parse_args()

    def nga(**options):
        return national_gallery(cached("nga-obj.csv", NGA + "objects.csv"),
                                cached("nga-img.csv", NGA + "published_images.csv"), **options)

    if args.source == "whitney":
        print(sum(1 for _ in whitney(cached("whitney-artworks.csv", WHITNEY))), "catalogued records")
    elif args.source == "moma":
        print(sum(1 for _ in moma(cached("moma.csv", MOMA))), "catalogued records")
    elif args.source == "moma-on-view":
        build_on_view(by_kind(moma_on_view(cached("moma.csv", MOMA))), args.limit, workers=1)
    elif args.source in ("on-view", "all"):
        now = args.source == "on-view"
        kinds = args.kind or ["Painting", "Sculpture"]
        museums = {"nga": lambda: nga(on_view=now, kinds=None if now else kinds),
                   "artic": lambda: chicago_on_view(kinds, now), "cma": lambda: cleveland_on_view(kinds, now)}
        failed = []
        for name in args.museum or museums:
            try:
                build_on_view(by_kind(museums[name]()), args.limit)
            except (requests.RequestException, ValueError) as error:
                print("Skipped", name, error, flush=True)
                failed.append(name)
        raise SystemExit(1 if failed else 0)
    elif args.source == "nga-history":
        build(balanced_history(nga(historical=True)), args.limit, "history")
    else:
        build(by_kind(cleveland() if args.source == "cma" else nga()), args.limit)
