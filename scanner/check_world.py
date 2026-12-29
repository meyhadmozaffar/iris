"""Exercise the running scanner with one transformed reference per collection country."""
from collections import Counter

import cv2
import numpy as np
import requests
from PIL import Image

import world
from scan_client import URL, scan


def angled_photo(image):
    w, h = image.size
    src = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    dst = np.float32([[.06, .02], [.94, .08], [.97, .94], [.05, .98]]) * np.float32([w, h])
    transform = cv2.getPerspectiveTransform(src, dst)
    pixels = cv2.warpPerspective(np.asarray(image), transform, (w, h), borderValue=(160, 160, 160))
    return Image.fromarray((pixels * .9).astype("uint8"))


def check():
    rows = list(world.records())
    samples = {r["country"]: r for r in rows}
    response = requests.get(URL + "/health", timeout=5)
    response.raise_for_status()
    health = response.json()
    print(health, flush=True)
    expected = {"collections": len({r["museumID"] for r in rows}), "countries": sorted(samples)}
    if health.get("world") != expected or health["collections"].get("world") != len(rows):
        raise RuntimeError("Rebuild the international index and restart the scanner first")
    counts = Counter()
    for country, row in samples.items():
        with Image.open(world.ROOT / world.filename(row)) as image:
            hits = scan(angled_photo(image.convert("RGB")))
        if not hits:
            status = "unknown"
        elif hits[0]["source"] == "world" and hits[0]["objectID"] == row["objectID"]:
            hit = hits[0]
            if (hit["collection"] != row["collection"] or hit["country"] != country
                    or not hit["thumbnail"].startswith("data:image/jpeg;base64,")):
                raise ValueError(f"Wrong source or missing preview for {row['objectID']}")
            status = "correct"
        else:
            status = "other"
        counts[status] += 1
        print(country, row["objectID"], status, [(h["source"], h["objectID"]) for h in hits], flush=True)
    print(counts)


if __name__ == "__main__":
    check()
