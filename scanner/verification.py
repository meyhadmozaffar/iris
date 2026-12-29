"""Local evidence from the artwork itself. Never persist query descriptors or text."""
import io
import os
import re
import subprocess
import unicodedata

import cv2
import numpy as np
from PIL import Image, ImageOps

MAX_CHECKS = 6
RECOVERY_FLOOR = 0.72


def features(image):
    gray = ImageOps.grayscale(image)
    gray.thumbnail((720, 720))
    points, descriptors = cv2.SIFT_create(nfeatures=900).detectAndCompute(np.asarray(gray), None)
    return np.float32([p.pt for p in points]), descriptors, gray.size


def aligned(query, reference):
    """Require independent correspondences spread across a plausible planar projection."""
    q, qd, (qw, qh) = query
    r, rd, (rw, rh) = reference
    if min(len(q), len(r)) < 12:
        return False
    pairs = cv2.BFMatcher().knnMatch(rd, qd, k=2)
    good = [a for a, b in pairs if a.distance < .72 * b.distance]
    # A repeated pattern can map many reference points to one detail.
    unique = {}
    for m in sorted(good, key=lambda m: m.distance):
        unique.setdefault(tuple(q[m.trainIdx]), r[m.queryIdx])
    if len(unique) < 12:
        return False
    src, dst = np.float32(list(unique.values())), np.float32(list(unique))
    matrix, mask = cv2.findHomography(src, dst, cv2.RANSAC, 4.0, maxIters=1000)
    if matrix is None or mask.sum() < max(12, .5 * len(src)):
        return False
    keep = mask.ravel().astype(bool)
    if (cv2.contourArea(cv2.convexHull(src[keep])) < .12 * rw * rh or
            cv2.contourArea(cv2.convexHull(dst[keep])) < .06 * qw * qh):
        return False
    corners = np.float32([[[0, 0], [rw, 0], [rw, rh], [0, rh]]])
    quad = cv2.perspectiveTransform(corners, matrix)[0]
    return cv2.isContourConvex(quad) and .12 < cv2.contourArea(quad, oriented=True) / (qw * qh) < 4


def read_artwork(image):
    """Read sparse lettering, including printed signatures. No external OCR service."""
    gray = ImageOps.grayscale(image)
    gray.thumbnail((768, 768))
    w, h = gray.size
    if min(w, h) < 32:
        return ""
    # Keep the full work and enlarge both lower corners for small printed credits.
    # One in-memory page shares one timeout across all three regions.
    page = Image.new("L", (2 * w, 4 * h), 255)
    page.paste(ImageOps.autocontrast(gray).resize((2 * w, 2 * h)))
    for side in range(2):
        x = side * (w // 2)
        corner = gray.crop((x, h * 4 // 5, x + w // 2, h))
        enlarged = ImageOps.autocontrast(corner).resize((4 * corner.width, 4 * corner.height))
        page.paste(enlarged, (0, (2 + side) * h + min(12, h // 10)))
    buf = io.BytesIO()
    page.save(buf, format="PNG", compress_level=1)
    try:
        result = subprocess.run(
            ["tesseract", "stdin", "stdout", "-l", os.getenv("IRIS_OCR_LANG", "eng"), "--psm", "11"],
            input=buf.getvalue(), capture_output=True, timeout=2, check=True,
            env={**os.environ, "OMP_THREAD_LIMIT": "1"})
    except (OSError, subprocess.SubprocessError):
        return ""
    return result.stdout.decode("utf-8", errors="replace")


def tokens(text):
    plain = unicodedata.normalize("NFKD", text or "").casefold()
    plain = "".join(c for c in plain if not unicodedata.combining(c))
    return set(re.findall(r"[^\W\d_]{4,}", plain)) - {
        "unknown", "anonymous", "untitled", "artist", "after", "school", "workshop", "with", "from"}


def text_support(words, record):
    artist = tokens(record.get("artistDisplayName"))
    title = tokens(record.get("title"))
    return bool(words & artist) + int(len(words & title) >= 2)


def corroborate(art, candidates, load_image):
    """Return geometry and OCR evidence keyed by candidate index, strongest cue first."""
    evidence = {}
    query = features(art)
    words = tokens(read_artwork(art)) if len(candidates) > 1 else set()
    for i, record in candidates:
        ref = load_image(record)
        try:
            verified = ref is not None and aligned(query, features(ref))
        except cv2.error:
            verified = False
        evidence[i] = (verified, text_support(words, record))
    return evidence
