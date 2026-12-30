"""Independent checks for visual verification, sparse text and historical imports."""
import shutil
import unittest
from unittest.mock import patch
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np
from PIL import Image

from modern import balanced_history, national_gallery
from recognize import Catalog
from server import museum_matches
from verification import aligned, features, read_artwork, text_support, tokens


def texture(seed):
    rng = np.random.default_rng(seed)
    canvas = np.full((400, 480), 250, np.uint8)
    for x, y, radius, shade in rng.integers([0, 0, 3, 0], [480, 400, 19, 210], (140, 4)):
        cv2.circle(canvas, (int(x), int(y)), int(radius), int(shade), -1)
    return Image.fromarray(canvas)


class VerificationTest(unittest.TestCase):
    def test_perspective_and_unrelated(self):
        art = texture(0)
        src = np.float32([[0, 0], [480, 0], [480, 400], [0, 400]])
        dst = np.float32([[30, 70], [450, 10], [460, 350], [30, 380]])
        warped = cv2.warpPerspective(np.asarray(art), cv2.getPerspectiveTransform(src, dst), art.size)
        query = features(Image.fromarray(warped))
        self.assertTrue(aligned(query, features(art)))
        self.assertFalse(aligned(query, features(texture(1))))
        self.assertFalse(aligned(query, features(Image.new("L", art.size))))
        # Sharing only a logo or signature must not establish identity.
        other = texture(2)
        other.paste(art.crop((0, 0, 110, 100)), (0, 0))
        self.assertFalse(aligned(features(other), features(art)))

    def test_recovery_and_ties(self):
        rows = [dict(source="nga", objectID=i) for i in range(2)]
        catalog = Catalog(np.eye(2), rows)
        text = lambda candidates: {0: (False, 0), 1: (False, 2)}
        geometry = lambda candidates: {0: (False, 2), 1: (True, 0)}
        def search(scores, verify):
            return catalog.matches(np.array([scores]), verify=verify)
        self.assertEqual(search([.84, .8], text), [])
        self.assertEqual(search([.84, .8], geometry), [rows[1]])
        self.assertEqual(search([.89, .88], text)[0], rows[1])
        self.assertEqual(search([.89, .88], geometry)[0], rows[1])
        self.assertEqual(search([.9, .9], geometry), [])
        self.assertEqual(search([.7, .65], geometry), [])

    def test_maybe(self):
        def ask(scores, *artists):
            # The first two rows are two pictures of one work.
            rows = [dict(source="moma", objectID=i, artistDisplayName=a) for i, a in zip((1, 1, 2, 3, 4), artists)]
            return [r["objectID"] for r in Catalog(np.eye(len(rows)), rows).maybe(np.array(scores))]
        self.assertEqual(ask([.71, .68, .56], "A", "A", "B"), [1])
        self.assertEqual(ask([.6, .3, .2], "A", "A", "B"), [])   # Nothing looks enough alike.
        self.assertEqual(ask([.71, .3, .65], "A", "A", "B"), [])  # Two artists are too close.
        self.assertEqual(ask([.65, .3, .71], "A", "A", "A"), [2, 1])  # Versions by one artist, best first.
        self.assertEqual(ask([.71, .3, .65], *["Unknown"] * 3), [])
        self.assertEqual(ask([.71, .3, .65], *[""] * 3), [])
        self.assertEqual(ask([.71, .3, .7, .69, .68], *["A"] * 5), [])  # Too many to choose from.

    def test_single_artwork_photo(self):
        art = texture(1)
        rows = [dict(source="nga", objectID=i, artistDisplayName=name)
                for i, name in enumerate(["Other", "Example"])]
        catalog = Catalog(np.eye(2), rows)
        with patch("server.reference_image", side_effect=[texture(2), art]), \
                patch("verification.read_artwork", return_value="OTHER") as ocr:
            result = museum_matches(catalog, [texture(0), art], np.array([[.82, .79]]))
            self.assertEqual(result, [rows[1]])
            ocr.assert_called_once_with(art)
        with patch("server.reference_image", return_value=None), \
                patch("verification.read_artwork", return_value="EXAMPLE"):
            self.assertEqual(museum_matches(catalog, [art], np.array([[.91, .89]]))[0], rows[1])
            self.assertFalse(museum_matches(catalog, [art], np.array([[.82, .79]])))

    def test_text(self):
        record = dict(artistDisplayName="René Éxample", title="Green landscape")
        self.assertEqual(text_support(tokens("EXAMPLE 1926"), record), 1)
        self.assertEqual(text_support(tokens("Green 1926"), record), 0)
        self.assertEqual(text_support(tokens("Green Landscape"), record), 1)
        with patch("verification.subprocess.run", side_effect=FileNotFoundError):
            self.assertEqual(read_artwork(texture(1)), "")

    @unittest.skipUnless(shutil.which("tesseract"), "requires Tesseract")
    def test_printed_credit(self):
        canvas = np.full((300, 720), 255, np.uint8)
        cv2.putText(canvas, "EXAMPLE 1950", (100, 260), cv2.FONT_HERSHEY_SIMPLEX, 2, 0, 4)
        self.assertIn("example", tokens(read_artwork(Image.fromarray(canvas))))

    def test_history(self):
        with TemporaryDirectory() as folder:
            images, objects = Path(folder)/"images", Path(folder)/"objects"
            images.write_text("depictstmsobjectid,iiifurl,openaccess,viewtype\n" + "".join(
                f"{i},https://api.nga.gov/iiif/{i},{int(i != 5)},primary\n" for i in range(1, 6)))
            objects.write_text("objectid,title,beginyear,accessioned,attribution,displaydate,classification\n"
                               "1,A,1801,1,X,,Print\n2,B,1802,1,Y,,Print\n3,C,1850,1,Z,,Sculpture\n"
                               "4,D,1900,1,A,,Photo\n5,E,1870,1,B,,Drawing\n")
            rows = national_gallery(objects, images, historical=True)
            self.assertEqual([r["objectID"] for r in balanced_history(rows)], [1, 3, 2])
            self.assertEqual([r["objectID"] for r in national_gallery(objects, images)], [4])
