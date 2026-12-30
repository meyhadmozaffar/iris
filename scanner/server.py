"""Artwork scanner. Searches are transient. Only explicit submissions create references."""
import base64
import binascii
import io
import os
from contextlib import asynccontextmanager
from threading import BoundedSemaphore, Lock
from urllib.parse import urlsplit
from functools import lru_cache

import cv2
import requests

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from pydantic import ValidationError
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps
from starlette.concurrency import run_in_threadpool

from access import Usage, member
from artwork_crop import search_views
from verification import aligned, corroborate, features
from bulk import ROOT
from recognize import Catalog, Encoder, MIN_SIMILARITY
from references import Contribution, ReferenceConflict, References, SHOW_ID, seed
from exhibitions import Shows, listings
from gallery_vectors import Gallery

MAX_BYTES = 1_500_000
SUBMISSIONS = os.getenv("IRIS_SUBMISSIONS") == "1"
busy = Lock()
# Allow a new photo to encode while the previous query is being verified.
# Bound CPU, subprocess and preview work independently of the model lock.
search_slots = BoundedSemaphore(2)


@asynccontextmanager
async def lifespan(app):
    app.state.references = References()
    app.state.usage = Usage()
    app.state.catalog = Catalog.load()
    app.state.encoder = Encoder()
    shows = listings()
    app.state.shows = Shows.load(shows, app.state.catalog)
    app.state.gallery = Gallery()
    app.state.gallery.prune({s["id"]: urlsplit(s.get("imageLink") or "").netloc for s in shows})
    seed(app.state.references, shows, app.state.encoder)
    # Load the model and index from disk now, so the first visitor does not wait past the app's timeout.
    app.state.catalog.matches(app.state.encoder.encode([Image.new("RGB", (224, 224))]))
    yield


app = FastAPI(lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[
    os.getenv("IRIS_WEB_ORIGIN", "http://localhost:8081"), "http://127.0.0.1:8081"
], allow_methods=["GET", "POST"], allow_headers=["Content-Type", "Authorization"])


def decode(body):
    try:
        raw = base64.b64decode(body, validate=True)
        with Image.open(io.BytesIO(raw), formats=["JPEG"]) as photo:
            if max(photo.size) > 1600:
                raise HTTPException(413, "Image too large")
            return ImageOps.exif_transpose(photo).convert("RGB")
    except (binascii.Error, OSError, ValueError, Image.DecompressionBombError) as error:
        raise HTTPException(400, "Expected a base64 JPEG") from error


MET_IMAGES = ("https://images.metmuseum.org/CRDImages/", "https://images2.metmuseum.org/CRDImages/")


def fetch_met(location):
    """The Met moves pictures between its image hosts. Follow one step, and only to another of them."""
    response = requests.get(location, timeout=2, allow_redirects=False, stream=True)
    moved = response.headers.get("location", "") if response.is_redirect else ""
    if moved.startswith(MET_IMAGES):
        response.close()
        response = requests.get(moved, timeout=2, allow_redirects=False, stream=True)
    return response


@lru_cache(maxsize=128)
def preview_bytes(location):
    if location.startswith(MET_IMAGES):
        # Only request a public thumbnail. No query pixels or user headers leave this server.
        try:
            with fetch_met(location) as response:
                if response.status_code != 200:
                    return b""
                data = response.raw.read(2_000_001)
            if len(data) > 2_000_000:
                return b""
            with Image.open(io.BytesIO(data), formats=["JPEG"]) as image:
                image.thumbnail((320, 320))
                buffer = io.BytesIO()
                image.convert("RGB").save(buffer, "JPEG", quality=80)
                data = buffer.getvalue()
        except (requests.RequestException, OSError, ValueError, Image.DecompressionBombError):
            return b""
    elif location.startswith(("world-", "met-", "artic-", "vgm-", "orsay-", "pompidou-", "thyssen-", "cma-", "nga-", "moma-")) and "/" not in location:
        try:
            data = (ROOT / location).read_bytes()
        except OSError:
            return b""
    else:
        return b""
    return data


def preview(location):
    if location.startswith("moma-"):
        return ""  # Kept only to compare against. MoMA's pictures are not ours to show.
    data = preview_bytes(location)
    return "data:image/jpeg;base64," + base64.b64encode(data).decode("ascii") if data else ""


def reference_image(record, allow_remote):
    location = record["thumbnail"]
    if not allow_remote and location.startswith("https://"):
        return None
    try:
        data = preview_bytes(location)
        if data:
            with Image.open(io.BytesIO(data)) as image:
                return image.convert("RGB")
    except (OSError, ValueError, Image.DecompressionBombError):
        pass
    return None


def lines_up(views, record):
    """Whether the photo shows the same picture as the match, not just a similar one."""
    reference = reference_image(record, True)
    try:
        return reference is not None and bool(aligned(features(views[1] if len(views) > 1 else views[0]), features(reference)))
    except cv2.error:
        return False


def museum_matches(catalog, views, query, ranks=None, scores=None):
    def verify(candidates):
        # Prefer the entire straightened artwork. Insets often cut off signatures.
        art = views[1] if len(views) > 1 else views[0]
        first = candidates[0][1]
        return corroborate(art, candidates, lambda r: reference_image(r, r is first))

    return catalog.matches(query, ranks, verify, scores)


def identify(body, exhibition=None):
    """Matches, and whether the first is certain. When there are none, perhaps works to ask about, or a lookalike artist."""
    with busy:
        image = decode(body)
        views = search_views(image)
        query = app.state.encoder.encode(views)
        if exhibition:
            local = app.state.references.matches(exhibition, query, MIN_SIMILARITY)
            if local:
                return {"matches": local, "maybe": [], "sure": False, "artist": None}
            gallery = app.state.gallery.matches(exhibition, query, MIN_SIMILARITY)
            if gallery:
                return {"matches": gallery, "maybe": [], "sure": False, "artist": None}

    with search_slots:
        scores = app.state.catalog.scores(query)
        matches = museum_matches(app.state.catalog, views, query, app.state.shows.ranks.get(exhibition), scores)
        maybe = [] if matches else app.state.catalog.maybe(scores)

        def shown(record):
            return dict(record, thumbnail=preview(record["thumbnail"]))

        return {"matches": [shown(record) for record in matches], "maybe": [shown(record) for record in maybe],
                "sure": bool(matches) and lines_up(views, matches[0]),
                "artist": None if matches else app.state.catalog.similar_artist(scores)}


@app.get("/health")
def health():
    return app.state.catalog.stats


@app.get("/exhibitions")
def coverage():
    return app.state.shows.stats()


@app.get("/exhibitions/{exhibition}/works")
def works(exhibition: str, uid=Depends(member)):
    return {"works": app.state.shows.works.get(exhibition, [])}


async def read_body(request, content_type, limit):
    if request.headers.get("content-type", "").split(";")[0] != content_type:
        raise HTTPException(415)
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > limit:
            raise HTTPException(413)
        body.extend(chunk)
    return body


@app.post("/scan")
async def scan(request: Request, exhibition: str | None = Query(None, max_length=160, pattern=SHOW_ID),
               uid=Depends(member)):
    body = await read_body(request, "application/octet-stream", MAX_BYTES)
    await run_in_threadpool(app.state.usage.count, uid, "scan")
    return await run_in_threadpool(identify, body, exhibition)


def contribute(item):
    with busy:
        image = decode(item.image.encode())
        vectors = app.state.encoder.encode(search_views(image))
        return app.state.references.add(item, image, vectors)


@app.post("/references")
async def submit_reference(request: Request, uid=Depends(member)):
    if not SUBMISSIONS:
        raise HTTPException(403, "Submissions are off")
    body = await read_body(request, "application/json", MAX_BYTES + 8192)
    try:
        item = Contribution.model_validate_json(body)
    except ValidationError as error:
        # Do not echo the submitted photo or label in a validation response.
        raise HTTPException(422, "Invalid reference details") from error
    if not item.permission:
        raise HTTPException(422, "Confirmation required")
    await run_in_threadpool(app.state.usage.count, uid, "submit")
    try:
        return await run_in_threadpool(contribute, item)
    except ReferenceConflict as error:
        raise HTTPException(409, "This photo already has a different label") from error
