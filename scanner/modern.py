"""Local modern collection imports. Image permissions are source-specific."""
import argparse
import csv
from collections import defaultdict
from itertools import zip_longest
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib3.exceptions import HTTPError

import requests
from PIL import Image, ImageOps

DATA = Path(__file__).resolve().parent / "data" / "modern"
WHITNEY = "https://raw.githubusercontent.com/whitneymuseum/open-access/main/artworks.csv"
MOMA = "https://media.githubusercontent.com/media/MuseumofModernArt/collection/main/Artworks.csv"
CMA = ("https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&created_after=1900"
       "&limit=500&fields=id,title,creation_date,creation_date_earliest,creators,images,share_license_status,type")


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


def whitney(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row["artists"].strip() and row["title"].strip():
                yield dict(source="whitney", objectID=int(row["id"]), title=row["title"],
                           artistDisplayName=row["artists"], objectDate=row["display_date"], medium=row["medium"])


def cleveland():
    skip = 0
    while True:
        page = json.loads(cached(f"cma-{skip}.json", CMA + f"&skip={skip}").read_bytes())
        for row in page["data"]:
            if row["share_license_status"] != "CC0" or not row["title"]:
                continue
            url = ((row["images"] or {}).get("web") or {}).get("url", "")
            if not url.startswith("https://openaccess-cdn.clevelandart.org/"):
                continue
            artist = ", ".join(c["name"] for c in row["creators"] if c.get("name") and c.get("use_in_caption"))
            yield dict(source="cma", objectID=row["id"], title=row["title"], artistDisplayName=artist,
                       objectDate=row["creation_date"] or "", kind=row["type"], url=url)
        skip += len(page["data"])
        if skip >= page["info"]["total"]:
            break
        if not page["data"]:
            raise ValueError("Incomplete Cleveland response")


NGA = "https://raw.githubusercontent.com/NationalGalleryOfArt/opendata/main/data/"


def national_gallery(objects, images, historical=False):
    with images.open(encoding="utf-8-sig", newline="") as f:
        urls = {r["depictstmsobjectid"]: r["iiifurl"] for r in csv.DictReader(f)
                if r["openaccess"] == "1" and r["viewtype"] == "primary"
                and r["iiifurl"].startswith("https://api.nga.gov/iiif/")}
    with objects.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            key = row["objectid"]
            if not (key in urls and row["title"] and row["beginyear"].isdigit()
                    and (int(row["beginyear"]) < 1900) == historical and row["accessioned"] == "1"):
                continue
            yield dict(source="nga", objectID=int(key), title=row["title"],
                       artistDisplayName=row["attribution"], objectDate=row["displaydate"],
                       kind=row["classification"], century=int(row["beginyear"]) // 100,
                       url=urls[key] + "/full/!512,512/0/default.jpg")


def thumbnail(record):
    from bulk import ROOT
    path = ROOT / f"{record['source']}-{record['objectID']}.jpg"
    if not path.exists():
        try:
            with requests.get(record["url"], timeout=20, stream=True, allow_redirects=False) as response:
                response.raise_for_status()
                raw = response.raw.read(8_000_001)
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
    parser.add_argument("source", choices=["cma", "moma", "nga", "nga-history", "whitney"])
    parser.add_argument("--limit", type=int, default=256)
    args = parser.parse_args()
    if args.source == "whitney":
        print(sum(1 for _ in whitney(cached("whitney-artworks.csv", WHITNEY))), "catalogued records")
    elif args.source == "moma":
        print(sum(1 for _ in moma(cached("moma.csv", MOMA))), "catalogued records")
    else:
        priority = ["Painting", "Sculpture", "Drawing", "Photograph", "Print"]
        records = (cleveland() if args.source == "cma" else national_gallery(
            cached("nga-obj.csv", NGA + "objects.csv"), cached("nga-img.csv", NGA + "published_images.csv"),
            historical=args.source == "nga-history"))
        if args.source == "nga-history":
            build(balanced_history(records), args.limit, "history")
            raise SystemExit
        build(sorted(records, key=lambda r: priority.index(r["kind"]) if r["kind"] in priority else 99), args.limit)
