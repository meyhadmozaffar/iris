"""Exhibition-scoped Iris references. Only local reviewers can approve or remove rows."""
import argparse
import base64
import hashlib
import io
import os
import sqlite3
from contextlib import closing
from pathlib import Path

import numpy as np
from PIL import Image
from pydantic import BaseModel, ConfigDict, Field, StrictBool

from met_giant import DIM, MODEL

HERE = Path(__file__).resolve().parent
DB = HERE / "data" / "references.sqlite3"
SHOW_ID = r"^[A-Za-z0-9_.:-]+$"


class ReferenceConflict(Exception):
    """This photo has already been submitted with different details."""


class Details(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    exhibition: str = Field(min_length=1, max_length=160, pattern=SHOW_ID)
    showTitle: str = Field(min_length=1, max_length=240)
    title: str = Field(min_length=1, max_length=200)
    artist: str = Field(min_length=1, max_length=160)
    year: str = Field(default="", max_length=48)
    medium: str = Field(default="", max_length=160)


class Contribution(Details):
    method: str = Field(pattern="^(ocr|transcribed)$")
    permission: StrictBool
    image: str = Field(min_length=1, max_length=1_500_000)


def preview_bytes(image):
    preview = image.copy()
    preview.thumbnail((384, 384))
    buffer = io.BytesIO()
    preview.save(buffer, "JPEG", quality=85)
    return buffer.getvalue()


class References:
    def __init__(self, path=None):
        self.path = Path(path or os.getenv("IRIS_REFERENCE_DB", DB))
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS artworks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    exhibition TEXT NOT NULL, show_title TEXT NOT NULL,
                    title TEXT NOT NULL, artist TEXT NOT NULL, year TEXT NOT NULL,
                    medium TEXT NOT NULL, method TEXT NOT NULL,
                    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, approved TEXT,
                    digest TEXT NOT NULL, model TEXT NOT NULL,
                    thumbnail BLOB NOT NULL, vectors BLOB NOT NULL,
                    UNIQUE(exhibition, digest, model)
                );
                CREATE INDEX IF NOT EXISTS by_show ON artworks(exhibition, approved);
            """)

    def connect(self):
        db = sqlite3.connect(self.path)
        db.row_factory = sqlite3.Row
        return db

    def add(self, item, image, vectors, *, bundled=False):
        if not bundled and not item.permission:
            raise ValueError("Permission is required")
        jpeg = preview_bytes(image)
        digest = hashlib.sha256(jpeg).hexdigest()
        with closing(self.connect()) as db, db:
            db.execute("""
                INSERT INTO artworks (exhibition, show_title, title, artist, year, medium,
                    method, approved, digest, model, thumbnail, vectors)
                VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? THEN CURRENT_TIMESTAMP END, ?, ?, ?, ?)
                ON CONFLICT(exhibition, digest, model) DO NOTHING
            """, (item.exhibition, item.showTitle, item.title, item.artist, item.year, item.medium,
                  "checklist" if bundled else item.method, bundled, digest, MODEL, jpeg,
                  np.asarray(vectors, dtype=np.float32).tobytes()))
            row = db.execute("SELECT * FROM artworks WHERE exhibition=? AND digest=? AND model=?",
                             (item.exhibition, digest, MODEL)).fetchone()
            if any(row[k] != getattr(item, k) for k in ("title", "artist", "year", "medium")):
                raise ReferenceConflict
            return {"id": row["id"], "status": "approved" if row["approved"] else "pending"}

    def matches(self, exhibition, query, cutoff):
        with closing(self.connect()) as db:
            rows = db.execute("""SELECT id, vectors FROM artworks
                WHERE exhibition=? AND approved IS NOT NULL AND model=?""", (exhibition, MODEL))
            scores = []
            for row in rows:
                vectors = np.frombuffer(row["vectors"], dtype=np.float32).reshape(-1, DIM)
                score = float((vectors @ query.T).max())
                if score >= cutoff:
                    scores.append((score, row["id"]))
            scores.sort(reverse=True)
            if len(scores) > 1 and np.isclose(scores[0][0], scores[1][0]):
                return []
            matches = []
            for score, key in scores[:3]:
                if scores[0][0] - score > 0.03:
                    break
                row = db.execute("SELECT * FROM artworks WHERE id=?", (key,)).fetchone()
                if row is None:
                    continue
                matches.append(dict(source="checklist" if row["method"] == "checklist" else "iris",
                                    objectID=key, title=row["title"], artistDisplayName=row["artist"],
                                    objectDate=row["year"], medium=row["medium"],
                                    thumbnail="data:image/jpeg;base64," +
                                    base64.b64encode(row["thumbnail"]).decode("ascii")))
            return matches

    def review(self, key, approve):
        with closing(self.connect()) as db, db:
            sql = ("UPDATE artworks SET approved=CURRENT_TIMESTAMP WHERE id=?"
                   if approve else "DELETE FROM artworks WHERE id=?")
            return db.execute(sql + " AND method!='checklist'", (key,)).rowcount


def seed(store, shows, encoder):
    """Sync bundled images without removing or approving visitor submissions."""
    keep = []
    with closing(store.connect()) as db:
        for show in shows:
            for work in show["works"]:
                file = work.get("file")
                if not file or not work["title"] or Path(file).name != file:
                    continue
                item = Details(exhibition=show["id"], showTitle=show["title"], title=work["title"],
                               artist=work["artist"], year=work["year"])
                with Image.open(HERE.parent / "assets" / "art" / file) as source:
                    image = source.convert("RGB")
                digest = hashlib.sha256(preview_bytes(image)).hexdigest()
                row = db.execute("""SELECT id, method FROM artworks WHERE exhibition=? AND digest=?
                                    AND model=?""", (item.exhibition, digest, MODEL)).fetchone()
                if row:
                    if row["method"] == "checklist":
                        keep.append((item, row["id"]))
                    continue
                result = store.add(item, image, encoder.encode([image]), bundled=True)
                keep.append((item, result["id"]))
        with db:
            ids = {key for _, key in keep}
            old = db.execute("SELECT id FROM artworks WHERE method='checklist' AND model=?", (MODEL,))
            stale = [(r["id"],) for r in old if r["id"] not in ids]
            db.executemany("DELETE FROM artworks WHERE id=? AND method='checklist'", stale)
            db.executemany("""UPDATE artworks SET title=?, artist=?, year=?, show_title=?
                              WHERE id=? AND method='checklist'""",
                           [(w.title, w.artist, w.year, w.showTitle, key) for w, key in keep])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["seed", "list", "preview", "approve", "remove"])
    parser.add_argument("id", nargs="?", type=int)
    args = parser.parse_args()
    store = References()
    if args.action == "seed":
        from exhibitions import listings
        from recognize import Encoder
        seed(store, listings(), Encoder())
    elif args.action == "list":
        with closing(store.connect()) as db:
            for row in db.execute("""SELECT id, exhibition, show_title, artist, title, year,
                    medium, method, created, approved FROM artworks WHERE method!='checklist'"""):
                print(dict(row))
    elif not args.id:
        parser.error("Provide a reference ID")
    elif args.action == "preview":
        with closing(store.connect()) as db:
            row = db.execute("SELECT thumbnail FROM artworks WHERE id=?", (args.id,)).fetchone()
            if not row:
                parser.error("Unknown ID")
            Image.open(io.BytesIO(row["thumbnail"])).show()
    elif not store.review(args.id, args.action == "approve"):
        parser.error("Unknown contribution")
