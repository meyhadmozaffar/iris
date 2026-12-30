"""Detect framed, roughly rectangular artworks and rectify perspective for retrieval."""
import cv2
import numpy as np
from PIL import Image


def rectangle(contour, width, height):
    """The contour's share of the photo and its corners, if it could be a hanging canvas."""
    area = cv2.contourArea(contour)
    fraction = area / (width * height)
    if not 0.14 < fraction < 0.95:
        return None
    quad = cv2.approxPolyDP(contour, 0.025 * cv2.arcLength(contour, True), True)
    if len(quad) != 4 or not cv2.isContourConvex(quad):
        return None
    if abs(cv2.contourArea(quad) / area - 1) > 0.09:
        return None
    pts = quad.reshape(4, 2).astype(np.float32)
    if cv2.pointPolygonTest(pts, (width / 2, height / 2), False) <= 0:
        return None
    top, bottom = np.split(pts[pts[:, 1].argsort()], 2)
    tl, tr = top[top[:, 0].argsort()]
    bl, br = bottom[bottom[:, 0].argsort()]
    corners = np.array([tl, tr, br, bl])
    sides = np.roll(corners, -1, 0) - corners
    lengths = np.linalg.norm(sides, axis=1)
    if min(lengths) < min(width, height) * 0.28:
        return None
    unit = sides / lengths[:, None]
    if np.max(abs((unit * np.roll(unit, 1, 0)).sum(axis=1))) > 0.38:
        return None
    return fraction, corners


def without_ropes(mask):
    """Fill every outline, then drop thin things joined to the work, such as barrier ropes and shadows."""
    outlines, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = cv2.drawContours(np.zeros_like(mask), outlines, -1, 255, cv2.FILLED)
    size = min(mask.shape) // 12
    return cv2.morphologyEx(filled, cv2.MORPH_OPEN, np.ones((size, size), np.uint8))


def find_bounds(rgb):
    """Corners of the likely canvas, and of the whole work when that is clearly bigger."""
    height, width = rgb.shape[:2]
    smooth = cv2.GaussianBlur(rgb, (5, 5), 0)
    candidates, whole = [], []
    for low in (18, 50):
        edges = cv2.Canny(smooth, low, low * 3)
        for size in (1, 5, 11):
            mask = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((size, size), np.uint8))
            for found, shape in ((candidates, mask), (whole, without_ropes(mask))):
                contours, _ = cv2.findContours(shape, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
                found += filter(None, (rectangle(c, width, height) for c in contours))
    if not candidates:
        return None, None
    # Prefer a nested canvas over the outer frame. Avoid smaller rectangles inside the art.
    largest = max(area for area, _ in candidates)
    area, canvas = min((c for c in candidates if c[0] >= largest * 0.44), key=lambda c: c[0])
    # Bold stripes can pass for the edges of a canvas, so keep the whole work too.
    outer_area, outer = max(candidates + whole, key=lambda c: c[0])
    return canvas, outer if area < outer_area * 0.7 else None


def straighten(photo, corners):
    rgb = np.asarray(photo.convert("RGB"))
    top, right, bottom, left = np.linalg.norm(np.roll(corners, -1, 0) - corners, axis=1)
    w, h = round(max(top, bottom)), round(max(left, right))
    target = np.float32([[0, 0], [w-1, 0], [w-1, h-1], [0, h-1]])
    transform = cv2.getPerspectiveTransform(corners, target)
    return Image.fromarray(cv2.warpPerspective(rgb, transform, (w, h)))


def crop_artwork(photo):
    corners, _ = find_bounds(np.asarray(photo.convert("RGB")))
    return None if corners is None else straighten(photo, corners)


def search_views(photo):
    """Keep the original for borderless works, plus the rectified view and a frame inset."""
    corners, outer = find_bounds(np.asarray(photo.convert("RGB")))
    if corners is None:
        return [photo]
    cropped = straighten(photo, corners)
    w, h = cropped.size
    short = min(w, h)
    inset = round(short * 0.12)
    views = [photo, cropped, cropped.crop((inset, inset, w - inset, h - inset))]
    if outer is not None:
        views.append(straighten(photo, outer))
    # A broad frame has long parallel edges well inside the outer rectangle.
    # Require evidence on three sides before adding a more aggressive crop.
    rgb = np.asarray(cropped, dtype=np.float32)
    vertical = rgb.transpose(1, 0, 2)
    strong = 0
    for side in (rgb, rgb[::-1], vertical, vertical[::-1]):
        middle = side[int(short * 0.16):int(short * 0.25), side.shape[1] // 4:3 * side.shape[1] // 4]
        if len(middle) < 2:
            continue
        gradient = np.linalg.norm(np.diff(middle, axis=0), axis=-1)
        strength = np.minimum(gradient, 50).mean(axis=1)
        if cv2.blur(strength, (1, 7)).max() > 24:
            strong += 1
    if strong >= 3:
        inset = round(short * 0.20)
        views.append(cropped.crop((inset, inset, w - inset, h - inset)))
    return views
