"""Discover public-domain paintings across collections, then build local Giant batches."""
import argparse
import csv
import io
import json
import re
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from itertools import zip_longest
from pathlib import Path
from threading import local
from urllib.parse import unquote

import requests
from PIL import Image, ImageOps
from urllib3.exceptions import HTTPError

from bulk import ROOT
from europe import HEADERS

HERE = Path(__file__).parent
CACHE = ROOT.parent / "world"
FIELDS = ["objectID", "museumID", "collection", "country", "title", "artistDisplayName",
          "objectDate", "commons", "license", "sha1"]


def interleave(rows, key):
    groups = defaultdict(list)
    for row in rows:
        groups[row[key]].append(row)
    for batch in zip_longest(*groups.values()):
        yield from (row for row in batch if row)


def fetch_json(url, params):
    for attempt in range(3):
        time.sleep((4 if "wikidata.org" in url else 1) + attempt * 3)
        try:
            response = requests.get(url, params=params, headers=HEADERS, timeout=65)
        except (requests.Timeout, requests.ConnectionError):
            if attempt == 2:
                raise
            continue
        if response.status_code == 429:
            delay = response.headers.get("Retry-After", "90")
            if attempt == 2 or not delay.isdigit() or int(delay) > 300:
                raise RuntimeError(f"Rate limit reached. Retry-After: {delay}")
            time.sleep(max(60, int(delay)))
            continue
        if response.status_code < 500:
            break
    response.raise_for_status()
    data = response.json()
    if "error" in data:
        raise RuntimeError(data["error"])
    return data


def paintings(museums, depth):
    parts = []
    for mid in museums:
        if not re.fullmatch(r"Q[1-9]\d*", mid):
            raise ValueError(mid)
        parts.append("""{ SELECT ?item ?image ?artist ?date (wd:%s AS ?museum) WHERE {
          ?item wdt:P195 wd:%s; wdt:P31 wd:Q3305213; wdt:P18 ?image;
                wdt:P170 ?artist; wdt:P571 ?date.
          FILTER(YEAR(?date) < 1900)
        } LIMIT %d }""" % (mid, mid, depth))
    query = """SELECT ?item ?itemLabel ?artistLabel ?date ?image ?museum WHERE {
      { %s }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,fr,de,es,it,pt,nl,ja,zh,ru,pl". }
    }""" % " UNION ".join(parts)
    data = fetch_json("https://query.wikidata.org/sparql", {"format": "json", "query": query})
    for binding in data["results"]["bindings"]:
        r = {k: v["value"] for k,v in binding.items()}
        mid = r["museum"].split("/")[-1]
        if re.fullmatch(r"Q\d+", r["itemLabel"]) or "Special:FilePath/" not in r["image"]:
            continue
        if not re.fullmatch(r"Q[1-9]\d*", r["item"].split("/")[-1]):
            continue
        yield dict(objectID=int(r["item"].split("/Q")[-1]), museumID=mid,
                   collection=museums[mid]["collection"], country=museums[mid]["country"],
                   title=r["itemLabel"], artistDisplayName=r["artistLabel"], objectDate=r["date"].split("-")[0],
                   commons=unquote(r["image"].split("Special:FilePath/")[-1]).replace(" ", "_"))


def discover(depth, missing_only=False):
    with (HERE / "collections.csv").open(encoding="utf8") as f:
        rows = list(csv.DictReader(f))
    if missing_only:
        covered = {r["museumID"] for r in records()}
        rows = [r for r in rows if r["id"] not in covered]
    CACHE.mkdir(exist_ok=True)
    for start in range(0, len(rows), 6):
        group = {r["id"]: r for r in rows[start:start+6]}
        out = CACHE / ("-".join(group) + f"-{depth}.json")
        if out.exists():
            continue
        result = list(paintings(group, depth))
        print(start, len(result), flush=True)
        temp = out.with_suffix(".part")
        temp.write_text(json.dumps(result))
        temp.replace(out)


def public_image(info):
    meta = info.get("extmetadata", {})
    license_id = meta.get("License", {}).get("value")
    url = info.get("thumburl", "")
    if (license_id not in ("pd", "cc-zero") or meta.get("Copyrighted", {}).get("value") != "False"
            or not url.startswith("https://thumb.wikimedia.org/wikipedia/commons/thumb/")
            or not info.get("sha1")):
        return None
    return dict(sha1=info["sha1"], license=license_id, url=url)


def check_images(rows):
    params = dict(action="query", format="json", prop="imageinfo", iiprop="extmetadata|url|sha1",
                  iiextmetadatafilter="Copyrighted|License", iiurlwidth=500, iilimit=1,
                  titles="|".join("File:" + r["commons"] for r in rows))
    pages = fetch_json("https://commons.wikimedia.org/w/api.php", params)["query"]["pages"]
    accepted = {}
    for page in pages.values():
        if page.get("imageinfo"):
            image = public_image(page["imageinfo"][0])
            if image:
                accepted[page["title"][5:].replace(" ", "_")] = image
    return accepted


def candidates():
    with (HERE / "europe.csv").open(encoding="utf8") as f:
        seen = {r["commons"] for r in csv.DictReader(f)}
    rows = []
    for path in sorted(CACHE.glob("Q*.json")):
        for row in json.loads(path.read_text()):
            if row["commons"] in seen or not row["commons"].lower().endswith((".jpg", ".jpeg", ".png")):
                continue
            if row["artistDisplayName"].startswith("http") or re.fullmatch(r"Q\d+", row["artistDisplayName"]):
                row["artistDisplayName"] = ""
            seen.add(row["commons"])
            rows.append(row)
    rows.sort(key=lambda r: (not r["artistDisplayName"], r["objectID"]))
    return list(interleave(rows, "museumID"))


def filename(row):
    if not re.fullmatch(r"[0-9a-f]{40}", row["sha1"]):
        raise ValueError("Invalid Commons file identifier")
    return f"world-{int(row['objectID'])}-{row['sha1']}.jpg"


worker = local()


def download(row, info):
    path = ROOT / filename(dict(row, sha1=info["sha1"]))
    if not path.exists():
        if not hasattr(worker, "session"):
            worker.session = requests.Session()
        time.sleep(.35)
        with worker.session.get(info["url"], headers=HEADERS, timeout=18, stream=True, allow_redirects=False) as response:
            if response.status_code in (403, 429):
                raise RuntimeError(f"Commons paused downloads: {response.status_code}")
            response.raise_for_status()
            data = response.raw.read(5_000_001)
        if len(data) > 5_000_000:
            return False
        with Image.open(io.BytesIO(data), formats=["JPEG", "PNG"]) as image:
            if min(image.size) < 80 or max(image.size) > 4096:
                return False
            rgb = ImageOps.exif_transpose(image).convert("RGB")
            rgb.thumbnail((512, 512))
            temp = path.with_suffix(".part")
            rgb.save(temp, "JPEG", quality=90)
            temp.replace(path)
    return True


def retrieve(pair):
    row, info = pair
    try:
        return download(row, info)
    except (OSError, ValueError, Image.DecompressionBombError, HTTPError) as error:
        print("Skipped", row["objectID"], type(error).__name__, flush=True)
        return False


MANIFEST = HERE / "world.csv"


def records():
    if MANIFEST.exists():
        with MANIFEST.open(encoding="utf8") as f:
            for row in csv.DictReader(f):
                if row["license"] not in ("pd", "cc-zero"):
                    raise ValueError("Unexpected rights status")
                row["objectID"] = int(row["objectID"])
                yield row


def gather(limit, country_target=0):
    ROOT.mkdir(parents=True, exist_ok=True)
    previous = list(records())
    counts = Counter(r["museumID"] for r in previous)
    ids = {r["objectID"] for r in previous}
    hashes = {r["sha1"] for r in previous}
    countries = Counter(r["country"] for r in previous)

    def needed(row):
        # Always try every collection, even when its country already has many images.
        return row["objectID"] not in ids and (counts[row["museumID"]] < limit
                                              or countries[row["country"]] < country_target)

    rows = [r for r in candidates() if needed(r)]
    print(len(rows), "candidates", flush=True)
    with MANIFEST.open("a", encoding="utf8") as f, ThreadPoolExecutor(2) as pool:
        writer = csv.DictWriter(f, FIELDS, lineterminator="\n")
        if not previous:
            writer.writeheader()
        for start in range(0, len(rows), 24):
            group = [r for r in rows[start:start+24] if needed(r)]
            if not group:
                continue
            accepted = check_images(group)
            pairs = [(r, accepted[r["commons"]]) for r in group if r["commons"] in accepted
                     and accepted[r["commons"]]["sha1"] not in hashes]
            # Do not enqueue a whole page of requests after a download is rate-limited.
            for offset in range(0, len(pairs), 2):
                pending = [(r, info) for r, info in pairs[offset:offset+2]
                           if needed(r) and info["sha1"] not in hashes]
                for (r, info), ok in zip(pending, pool.map(retrieve, pending)):
                    if not ok or info["sha1"] in hashes or not needed(r):
                        continue
                    writer.writerow(dict(r, sha1=info["sha1"], license=info["license"]))
                    f.flush()
                    ids.add(r["objectID"])
                    hashes.add(info["sha1"])
                    counts[r["museumID"]] += 1
                    countries[r["country"]] += 1
            print(start, len(ids), "images across", len(counts), "collections", flush=True)


def build():
    from index_cache import INDEX, cached_records
    ROOT.mkdir(parents=True, exist_ok=True)
    INDEX.mkdir(exist_ok=True)
    encoder = None
    rows = list(records())
    if not rows:
        raise ValueError("No world.csv records")
    for start in range(0, len(rows), 48):
        batch = rows[start:start+48]
        out = INDEX / f"world-{start}.npz"
        ready = [dict(r, source="world", thumbnail=filename(r)) for r in batch]
        if cached_records(out) == ready:
            continue
        for offset in range(0, len(batch), 24):
            missing = [r for r in batch[offset:offset+24] if not (ROOT / filename(r)).exists()]
            if not missing:
                continue
            available = check_images(missing)
            for row in missing:
                info = available.get(row["commons"])
                if not info or info["sha1"] != row["sha1"] or info["license"] != row["license"]:
                    raise ValueError(f"Check changed Commons file for Q{row['objectID']}")
                if not download(row, info):
                    raise ValueError(f"Cannot load Q{row['objectID']}")
        from recognize import Encoder, write_index
        encoder = encoder or Encoder()
        write_index(encoder, ready, out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["discover", "gather", "build"])
    parser.add_argument("--missing-only", action="store_true", help="Discover only collections absent from world.csv")
    parser.add_argument("--depth", type=int, default=8)
    parser.add_argument("--per-collection", type=int, default=1)
    parser.add_argument("--country-target", type=int, default=0)
    args = parser.parse_args()
    if args.depth < 1 or args.per_collection < 1 or args.country_target < 0:
        parser.error("Limits must be positive")
    if args.action == "discover":
        discover(args.depth, args.missing_only)
    elif args.action == "gather":
        gather(args.per_collection, args.country_target)
    else:
        build()
