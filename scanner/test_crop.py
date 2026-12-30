import unittest

import numpy as np
from PIL import Image, ImageDraw

from artwork_crop import search_views
from recognize import Catalog


class TestArtworkCrop(unittest.TestCase):
    def test_no_frame_keeps_original(self):
        image = Image.new("RGB", (500, 380), "white")
        self.assertEqual(search_views(image), [image])

    def test_skewed_canvas(self):
        image = Image.new("RGB", (640, 480), "white")
        ImageDraw.Draw(image).polygon([(110, 90), (550, 55), (545, 423), (100, 390)], fill="navy")
        original, canvas, inset = search_views(image)
        self.assertIs(original, image)
        self.assertAlmostEqual(canvas.width, 445, delta=12)
        self.assertAlmostEqual(canvas.height, 368, delta=12)
        self.assertGreater(np.mean(np.asarray(inset)[:, :, 0] == 0), 0.99)
        self.assertLess(inset.width, canvas.width)

    def test_broad_frame(self):
        image = Image.new("RGB", (600, 600), "white")
        draw = ImageDraw.Draw(image)
        draw.rectangle((60, 60, 540, 540), fill="black")
        for edge in range(140, 160, 4):
            draw.rectangle((edge, edge, 600-edge, 600-edge), outline="white", width=2)
        views = search_views(image)
        self.assertTrue(len(views) >= 3)
        self.assertLess(min(view.width for view in views), 360)

    def test_stripes_and_barrier(self):
        """A stripe is not the edge of the painting, and a rope is not part of it."""
        image = Image.new("RGB", (768, 576), "#ddd")
        draw = ImageDraw.Draw(image)
        draw.rectangle((104, 161, 670, 412), fill="#c22")
        draw.rectangle((256, 161, 259, 412), fill="white")
        draw.rectangle((512, 161, 516, 412), fill="#411")
        draw.line((0, 440, 390, 413, 767, 440), fill="black", width=2)
        widths = [view.width for view in search_views(image)]
        self.assertTrue(any(abs(width - 566) < 12 for width in widths), widths)

    def test_search_can_recover_from_either_view(self):
        rows = [dict(source="artic", objectID=1), dict(source="vgm", objectID=2)]
        catalog = Catalog(np.eye(2), rows)
        self.assertEqual(catalog.matches(np.array([[0.2, 0.3], [0.1, 0.98]])), [rows[1]])
        self.assertEqual(catalog.matches(np.array([[0.98, 0.1], [0.2, 0.3]])), [rows[0]])
