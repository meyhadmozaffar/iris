"""Who may use the scanner, and how often. Local mode is for one developer's own computer."""
import os
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock

import requests
from fastapi import HTTPException, Request
from google.auth import exceptions, jwt
from starlette.concurrency import run_in_threadpool

PROJECT = os.getenv("IRIS_FIREBASE_PROJECT", "iris-251ca")
CERTS = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
CERTS_LAST = 3600
# Per UTC day: one member, then everyone together. Guests can make new accounts, so the second one matters.
LIMITS = {"scan": (50, 2000), "submit": (10, 200)}

certs_lock = Lock()
certs = {"keys": None, "until": 0.0}


def is_local():
    return os.getenv("IRIS_LOCAL") == "1"


def google_certs():
    """Google's public signing keys, refreshed hourly. Old ones are kept if a refresh fails."""
    with certs_lock:
        if time.monotonic() >= certs["until"]:
            try:
                response = requests.get(CERTS, timeout=5)
                response.raise_for_status()
                certs.update(keys=response.json(), until=time.monotonic() + CERTS_LAST)
            except (requests.RequestException, ValueError) as error:
                if not certs["keys"]:
                    raise HTTPException(503, "Sign-in check unavailable") from error
                certs["until"] = time.monotonic() + 60
        return certs["keys"]


def member_id(header):
    """The Firebase account behind an Authorization header, or a 401."""
    scheme, _, token = (header or "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Sign in first")
    keys = google_certs()
    try:
        claims = jwt.decode(token, certs=keys, audience=PROJECT, clock_skew_in_seconds=10)
    except (ValueError, exceptions.GoogleAuthError) as error:
        raise HTTPException(401, "Sign in again") from error
    uid = claims.get("sub")
    if claims.get("iss") != "https://securetoken.google.com/" + PROJECT or not isinstance(uid, str) or not uid:
        raise HTTPException(401, "Sign in again")
    return uid


async def member(request: Request):
    """FastAPI dependency. Runs before the photo is read."""
    if is_local():
        # A mistakenly exposed local-mode server must not serve other computers.
        if request.client is None or request.client.host not in ("127.0.0.1", "::1"):
            raise HTTPException(403, "Local use only")
        return None
    return await run_in_threadpool(member_id, request.headers.get("authorization"))


class Usage:
    """Daily counts only: no photos, results or shows. Earlier days are removed on the next use."""

    def __init__(self, path=None):
        default = Path(__file__).resolve().parent / "data" / "usage.sqlite3"
        self.path = Path(path or os.getenv("IRIS_USAGE_DB", default))
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as db, db:
            db.execute("""CREATE TABLE IF NOT EXISTS usage (day TEXT NOT NULL, kind TEXT NOT NULL,
                          uid TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, kind, uid))""")

    def connect(self):
        return sqlite3.connect(self.path, timeout=10, isolation_level=None)

    def count(self, uid, kind):
        """Count one use, or refuse with a 429."""
        if uid is None:
            return
        day = datetime.now(timezone.utc).date().isoformat()
        mine, everyone = LIMITS[kind]
        with closing(self.connect()) as db:
            # Take the write lock first so simultaneous requests cannot pass the limit together.
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM usage WHERE day<>?", (day,))
            used, total = db.execute("""SELECT COALESCE(SUM(count) FILTER (WHERE uid=?), 0), COALESCE(SUM(count), 0)
                                        FROM usage WHERE day=? AND kind=?""", (uid, day, kind)).fetchone()
            allowed = used < mine and total < everyone
            if allowed:
                db.execute("""INSERT INTO usage VALUES (?, ?, ?, 1)
                              ON CONFLICT(day, kind, uid) DO UPDATE SET count=count+1""", (day, kind, uid))
            db.execute("COMMIT")
        if not allowed:
            raise HTTPException(429, "Daily limit reached")
