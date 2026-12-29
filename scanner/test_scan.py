"""Integration tests against the running loopback server and local Met cache."""
import base64
import io
import unittest
from collections import Counter

import numpy as np
import requests
from PIL import Image, ImageEnhance, ImageOps

from bulk import ROOT
from recognize import Catalog, metadata, DIM, MODEL
from met_giant import read_vectors, MET_ROOT

URL = "http://127.0.0.1:8765"


def post(body):
    return requests.post(URL + "/scan", data=body, timeout=20,
                         headers={"Content-Type": "application/octet-stream"})


def scan(image):
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=70)
    response = post(base64.b64encode(buffer.getvalue()))
    response.raise_for_status()
    return response.json()["matches"]


class ScanTest(unittest.TestCase):
    def test_sources_and_ties(self):
        rows = [dict(source=source, objectID=1) for source in ["met", "met", "artic"]]
        catalog = Catalog(np.eye(3), rows)
        self.assertEqual(catalog.stats["works"], 2)
        self.assertEqual(catalog.matches(np.array([[1, 1, .98]])), [rows[0], rows[2]])
        self.assertEqual(catalog.matches(np.array([[1, 1, .9]])), [rows[0]])
        self.assertEqual(catalog.matches(np.array([[1, .9, 1]])), [])
        self.assertIsNone(metadata("artic", {"metadata": '{"is_public_domain":false}'}))
        self.assertIsNone(metadata("met", {"isPublicDomain": False}))

    def test_published_vector_join(self):
        catalog = Catalog.load()
        self.assertEqual(requests.get(URL + "/health", timeout=5).json(), catalog.stats)
        self.assertEqual(catalog.stats["model"], MODEL)
        self.assertEqual(catalog.stats["dimensions"], DIM)
        self.assertGreater(catalog.stats["collections"]["met"], 250_000)
        ids, vectors = read_vectors(MET_ROOT / "dinov2-giant-00034-of-00052.parquet")
        matches = catalog.matches(vectors[[ids.index(436535)]])
        self.assertEqual(matches[0]["title"], "Wheat Field with Cypresses")
        self.assertEqual(matches[0]["source"], "met")

    def test_references(self):
        catalog = Catalog.load()
        for source in ("met", "artic", "cma", "nga"):
            if source in ("cma", "nga") and source not in catalog.stats["collections"]:
                continue
            records = [r for r in catalog.records if r["source"] == source
                       and r["thumbnail"].startswith(source + "-")]
            if not records and source == "met":
                # A fresh install has no local Met images. Check a known public reference.
                import server
                record = next(r for r in catalog.records if r["objectID"] == 436535 and r["source"] == "met")
                uri = server.preview(record["thumbnail"])
                self.assertTrue(uri)
                with Image.open(io.BytesIO(base64.b64decode(uri.split(",")[1]))) as image:
                    self.assertEqual(scan(image)[0]["objectID"], 436535)
                continue
            self.assertTrue(records)
            results = Counter()
            sample = records[::max(1, len(records) // 12)][:12]
            for record in sample:
                with Image.open(ROOT / record["thumbnail"]) as image:
                    photo = ImageEnhance.Brightness(image.convert("RGB")).enhance(0.8)
                    photo.thumbnail((480, 480))
                    photo = ImageOps.expand(photo, border=12, fill="gray")
                matches = scan(photo)
                if not matches:
                    results["unmatched"] += 1
                    continue
                keys = [(r["source"], r["objectID"]) for r in matches]
                self.assertEqual(len(set(keys)), len(keys))
                results["correct" if keys[0] == (source, record["objectID"]) else "wrong"] += 1
            print(source, results, flush=True)
            self.assertGreater(results["correct"], len(sample) * 0.7)
            self.assertLessEqual(results["wrong"], len(sample) * 0.05)

    def test_blank(self):
        self.assertEqual(scan(Image.new("RGB", (400, 400), "white")), [])

    def test_invalid_input(self):
        self.assertEqual(post(b"invalid!").status_code, 400)
        self.assertEqual(post(b"a" * 1_500_001).status_code, 413)
        self.assertEqual(requests.post(URL + "/scan", timeout=5).status_code, 415)


if __name__ == "__main__":
    unittest.main()
