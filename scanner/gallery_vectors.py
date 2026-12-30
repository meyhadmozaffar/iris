"""Exhibition-only visual references with no stored pixels or image URLs."""
import hashlib
import io
import json
import os
import re
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

import numpy as np
import requests
from PIL import Image, ImageOps

from met_giant import DIM, MODEL

HERE = Path(__file__).resolve().parent
POLICY = Path(os.getenv("IRIS_GALLERY_POLICY") or HERE / "gallery_permissions.json")
DB = HERE / "data" / "gallery-vectors.sqlite3"
MAX_SIZE = 8_000_000
DELAY = 10  # Seconds between pictures, as the galleries' shared picture host asks in robots.txt.


def permissions(path=POLICY):
    today = datetime.now(timezone.utc).date().isoformat()
    try:
        rules = json.loads(path.read_text())
        if not isinstance(rules, dict):
            return {}
        return {host: rule for host, rule in rules.items()
                if isinstance(rule, dict) and isinstance(rule.get("basis"), str) and rule["basis"].strip()
                and isinstance(rule.get("shows"), list) and isinstance(rule.get("imageHosts"), list)
                and isinstance(rule.get("until"), str)
                and datetime.strptime(rule["until"], "%Y-%m-%d").date().isoformat() >= today
                and isinstance(rule.get("exclude", []), list)}
    except (OSError, ValueError):
        return {}


def granted(rules, host, show):
    rule = rules.get(host, {})
    return show in rule.get("shows", []) or "*" in rule.get("shows", [])


def image_url(item, host, rule):
    """Read Artlogic's responsive variants without evaluating page code."""
    image = item.select_one("img")
    if not image:
        return
    variants = re.findall(r"""['"](\d+)['"]\s*:\s*['"](https://[^'"\s]+)['"]""",
                          image.get("data-responsive-src", ""))
    choices = [url for _, url in sorted(variants, key=lambda v: abs(int(v[0]) - 768))]
    choices.extend([image.get("data-src", ""), image.get("src", "")])
    for url in choices:
        if not url.startswith("https://") or "\\" in url:
            continue
        try:
            origin = urlsplit(url).netloc
        except ValueError:
            continue
        if origin == host or (origin == "static-assets.artlogic.net" and origin in rule["imageHosts"]):
            return url


def encode_url(url, encoder):
    with requests.get(url, stream=True, timeout=15, allow_redirects=False,
                      headers={"Cache-Control": "no-store", "Accept": "image/jpeg,image/png,image/webp"}) as response:
        if response.status_code != 200 or not response.headers.get("Content-Type", "").startswith("image/"):
            raise ValueError("Unexpected image response")
        with io.BytesIO() as buffer:
            for chunk in response.iter_content(65536):
                if buffer.tell() + len(chunk) > MAX_SIZE:
                    raise ValueError("Oversize artwork")
                buffer.write(chunk)
            with Image.open(buffer, formats=("JPEG", "PNG", "WEBP")) as source:
                if source.width * source.height > 16_000_000 or min(source.size) < 128:
                    raise ValueError("Unsuitable image dimensions")
                with ImageOps.exif_transpose(source) as upright, upright.convert("RGB") as rgb:
                    vector = np.asarray(encoder.encode([rgb])[0], dtype="<f4")
    if vector.shape != (DIM,) or not np.isclose(np.linalg.norm(vector), 1, atol=1e-4):
        raise ValueError("Invalid embedding")
    return vector.tobytes()


class Gallery:
    def __init__(self, path=DB, policy=POLICY):
        self.path, self.policy = path, policy
        path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as db, db:
            db.execute("PRAGMA secure_delete=ON")
            db.execute("""CREATE TABLE IF NOT EXISTS gallery (
                id INTEGER PRIMARY KEY, show TEXT, host TEXT, page TEXT, artist TEXT,
                title TEXT, year TEXT, fingerprint TEXT, model TEXT, vector BLOB,
                UNIQUE(show, page))""")
        self.prune()

    def connect(self):
        db = sqlite3.connect(self.path)
        db.row_factory = sqlite3.Row
        return db

    def prune(self, active=None):
        rules = permissions(self.policy)
        with closing(self.connect()) as db, db:
            db.execute("PRAGMA secure_delete=ON")
            stale = []
            for row in db.execute("SELECT id, show, host, page, model FROM gallery"):
                host, show = row["host"], row["show"]
                if (not granted(rules, host, show) or row["page"] in rules[host].get("exclude", [])
                        or row["model"] != MODEL or (active is not None and active.get(show) != host)):
                    stale.append((row["id"],))
            db.executemany("DELETE FROM gallery WHERE id=?", stale)
            return len(stale)

    def sync(self, show, host, rows, factory):
        rules = permissions(self.policy)
        if not granted(rules, host, show):
            self.prune()
            return 0
        rule = rules[host]
        with closing(self.connect()) as db:
            cache = {r["page"]: r for r in db.execute("SELECT * FROM gallery WHERE show=?", (show,))}
            ready = []
            for row in rows:
                page, url = row.get("page", ""), row.get("image", "")
                if not page.startswith(f"https://{host}/exhibitions/") or page in rule.get("exclude", []):
                    continue
                if not url or not url.startswith("https://") or urlsplit(url).netloc not in (
                        host, *[h for h in rule["imageHosts"] if h == "static-assets.artlogic.net"]):
                    continue
                digest = hashlib.sha256(url.encode()).hexdigest()
                old = cache.get(page)
                if old and old["fingerprint"] == digest and old["model"] == MODEL:
                    vector = old["vector"]
                else:
                    if permissions(self.policy).get(host) != rule:
                        self.prune()
                        return 0
                    time.sleep(DELAY)
                    try:
                        vector = encode_url(url, factory())
                    except (requests.RequestException, ValueError, OSError, Image.DecompressionBombError):
                        print("Skipped unavailable artwork", page)
                        continue
                ready.append((show, host, page, row["artist"], row["title"], row["year"], digest, MODEL, vector))
            with db:
                db.execute("DELETE FROM gallery WHERE show=?", (show,))
                if permissions(self.policy).get(host) == rule:
                    db.executemany("""INSERT INTO gallery(show,host,page,artist,title,year,fingerprint,model,vector)
                                      VALUES(?,?,?,?,?,?,?,?,?)""", ready)
                    return len(ready)
        return 0

    def matches(self, show, query, cutoff):
        self.prune()
        with closing(self.connect()) as db:
            rows = db.execute("SELECT * FROM gallery WHERE show=?", (show,))
            hits = []
            for row in rows:
                score = float((np.frombuffer(row["vector"], dtype="<f4") @ query.T).max())
                if score >= cutoff:
                    hits.append((score, row))
        hits.sort(key=lambda hit: -hit[0])
        if len(hits) > 1 and np.isclose(hits[0][0], hits[1][0]):
            return []
        return [dict(source="gallery", objectID=r["id"], artistDisplayName=r["artist"],
                     title=r["title"], objectDate=r["year"], thumbnail="", artworkURL=r["page"])
                for score, r in hits[:3] if hits[0][0] - score <= .03]


if __name__ == "__main__":
    store = Gallery()
    with closing(store.connect()) as db:
        print(db.execute("SELECT count(*) FROM gallery").fetchone()[0], "active gallery embeddings")
