"""Curated public-domain painting reproductions from Wikimedia Commons."""
import csv
import hashlib
import io
import time
from pathlib import Path
from urllib.parse import quote

import requests
from PIL import Image, ImageOps

from bulk import ROOT

MANIFEST = Path(__file__).with_name("europe.csv")
HEADERS = {"User-Agent": "IrisMuseumScanner/0.1 (local public-domain artwork indexing; https://github.com/meyhadmozaffar/iris)"}


def records():
    with MANIFEST.open(encoding="utf-8") as stream:
        for row in csv.DictReader(stream):
            row["objectID"] = int(row["objectID"])
            row["thumbnail"] = f"{row['source']}-{row['objectID']}.jpg"
            yield row


def fetch():
    ROOT.mkdir(parents=True, exist_ok=True)
    with requests.Session() as session:
        for row in records():
            path = ROOT / row["thumbnail"]
            if path.exists():
                continue
            name = row["commons"]
            # Commons routes files by the first two digits of the filename hash.
            key = hashlib.md5(name.encode(), usedforsecurity=False).hexdigest()
            file = quote(name)
            url = f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{key[0]}/{key[:2]}/{file}/500px-{file}"
            time.sleep(0.55)
            try:
                response = session.get(url, headers=HEADERS, timeout=25)
                if response.status_code in (403, 429):
                    raise SystemExit(f"Paused by Commons: {response.status_code}")
                response.raise_for_status()
                with Image.open(io.BytesIO(response.content)) as image:
                    photo = ImageOps.exif_transpose(image).convert("RGB")
                    photo.thumbnail((512, 512))
                    photo.save(path, quality=90)
            except (requests.RequestException, OSError) as error:
                print(f"Skipped {name}: {error}", flush=True)


if __name__ == "__main__":
    fetch()
