import io
import json
import sqlite3
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch

import numpy as np
from PIL import Image

import gallery_vectors
from gallery_vectors import Gallery, DIM
from gallery_shows import extract

gallery_vectors.DELAY = 0


class GalleryTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.policy = self.root / "rules.json"
        self.host = "example.org"
        self.rule = dict(basis="Fixture", shows=["a"], until="2099-01-01", imageHosts=[])
        self.update()
        self.store = Gallery(self.root / "vectors.sqlite3", self.policy)
        self.row = dict(page="https://example.org/exhibitions/1/works/abc/",
                        image="https://example.org/sample.jpg", title="Sunrise", artist="A B", year="2024")
        self.vector = np.eye(1, DIM, dtype=np.float32)

    def update(self):
        self.policy.write_text(json.dumps({self.host: self.rule}))

    def test_extract(self):
        html = """<li data-record-type="artworks"><a href="/exhibitions/1/works/abc/">
          <img src="data:image/gif;base64,not-an-image" data-responsive-src="{'750':'https://example.org/sample.jpg'}">
          <div class="artist">A B</div><span class="title_and_year_title">Sunrise</span>
          <span class="title_and_year_year">2024</span></a></li>"""
        self.assertEqual(extract(html, "1", {"a b"}, self.host, self.rule), [self.row])
        self.assertNotIn("image", extract(html, "1", {"a b"})[0])
        self.assertNotIn("image", extract(html.replace("example.org", "other.org"), "1",
                                          {"a b"}, self.host, self.rule)[0])

    @patch("gallery_vectors.requests.get")
    def test_no_pixels_and_revocation(self, get):
        buf = io.BytesIO()
        Image.new("RGB", (300, 300), "yellow").save(buf, "JPEG")
        response = get.return_value.__enter__.return_value
        response.status_code = 200
        response.headers = {"Content-Type": "image/jpeg"}
        response.iter_content.return_value = [buf.getvalue()]
        encoder = MagicMock()
        encoder.encode.return_value = self.vector
        for _ in range(2):
            self.assertEqual(self.store.sync("a", self.host, [self.row], lambda: encoder), 1)
        get.assert_called_once()
        self.assertFalse(get.call_args.kwargs["allow_redirects"])
        self.assertFalse(self.store.matches("b", self.vector, .85))
        hit, = self.store.matches("a", self.vector, .85)
        self.assertEqual(hit["artworkURL"], self.row["page"])
        self.assertEqual(hit["thumbnail"], "")
        self.assertNotIn(buf.getvalue(), self.store.path.read_bytes())
        self.assertNotIn(self.row["image"].encode(), self.store.path.read_bytes())
        self.assertEqual(len(list(self.root.iterdir())), 2)
        self.rule["exclude"] = [self.row["page"]]
        self.update()
        self.assertFalse(self.store.matches("a", self.vector, .85))
        with closing(sqlite3.connect(self.store.path)) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM gallery").fetchone()[0], 0)

    @patch("gallery_vectors.requests.get")
    def test_unapproved(self, get):
        self.store.sync("b", self.host, [self.row], None)
        self.rule["until"] = "2020-01-01"
        self.update()
        self.store.sync("a", self.host, [self.row], None)
        self.policy.write_text("{}")
        self.store.sync("a", self.host, [self.row], None)
        get.assert_not_called()
