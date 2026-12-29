"""Detect framed, roughly rectangular artworks and rectify perspective for retrieval."""
import cv2
import numpy as np
from PIL import Image


def find_bounds(rgb):
    height, width = rgb.shape[:2]
    smooth = cv2.GaussianBlur(rgb, (5, 5), 0)
    candidates = []
    for low in (18, 50):
        edges = cv2.Canny(smooth, low, low * 3)
        for size in (1, 5, 11):
            mask = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((size, size), np.uint8))
            contours, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
            for contour in contours:
                area = cv2.contourArea(contour)
                fraction = area / (width * height)
                if not 0.14 < fraction < 0.95:
                    continue
                quad = cv2.approxPolyDP(contour, 0.025 * cv2.arcLength(contour, True), True)
                if len(quad) != 4 or not cv2.isContourConvex(quad):
                    continue
                if abs(cv2.contourArea(quad) / area - 1) > 0.09:
                    continue
                pts = quad.reshape(4, 2).astype(np.float32)
                if cv2.pointPolygonTest(pts, (width / 2, height / 2), False) <= 0:
                    continue
                top, bottom = np.split(pts[pts[:, 1].argsort()], 2)
                tl, tr = top[top[:, 0].argsort()]
                bl, br = bottom[bottom[:, 0].argsort()]
                corners = np.array([tl, tr, br, bl])
                sides = np.roll(corners, -1, 0) - corners
                lengths = np.linalg.norm(sides, axis=1)
                if min(lengths) < min(width, height) * 0.28:
                    continue
                unit = sides / lengths[:, None]
                if np.max(abs((unit * np.roll(unit, 1, 0)).sum(axis=1))) > 0.38:
                    continue
                candidates.append((fraction, corners))
    if not candidates:
        return None
    # Prefer a nested canvas over the outer frame. Avoid smaller rectangles inside the art.
    largest = max(area for area, _ in candidates)
    return min((c for c in candidates if c[0] >= largest * 0.44), key=lambda c: c[0])[1]


def crop_artwork(photo):
    rgb = np.asarray(photo.convert("RGB"))
    corners = find_bounds(rgb)
    if corners is None:
        return None
    top, right, bottom, left = np.linalg.norm(np.roll(corners, -1, 0) - corners, axis=1)
    w, h = round(max(top, bottom)), round(max(left, right))
    target = np.float32([[0, 0], [w-1, 0], [w-1, h-1], [0, h-1]])
    transform = cv2.getPerspectiveTransform(corners, target)
    return Image.fromarray(cv2.warpPerspective(rgb, transform, (w, h)))


def search_views(photo):
    """Keep the original for borderless works, plus the rectified view and a frame inset."""
    cropped = crop_artwork(photo)
    if cropped is None:
        return [photo]
    w, h = cropped.size
    short = min(w, h)
    inset = round(short * 0.12)
    views = [photo, cropped, cropped.crop((inset, inset, w - inset, h - inset))]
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
