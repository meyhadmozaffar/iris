"""Test review and show isolation without touching the live reference database."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import numpy as np
from PIL import Image
from pydantic import ValidationError

from references import Contribution, DIM, ReferenceConflict, References


class ExhibitionTest(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "test.db"
        self.db = References(self.path)
        self.item = Contribution(exhibition="e_test", showTitle="New works", title="River",
                                 artist="Artist", year="2025", medium="Ink", method="ocr",
                                 permission=True, image="test")
        self.photo = Image.new("RGB", (500, 600), "navy")
        self.vectors = np.eye(2, DIM, dtype=np.float32)

    def test_review_persistence_scope_and_removal(self):
        result = self.db.add(self.item, self.photo, self.vectors)
        self.assertEqual(result["status"], "pending")
        self.assertEqual(self.db.add(self.item, self.photo, self.vectors), result)
        self.assertFalse(self.db.matches("e_test", self.vectors, .85))
        self.assertTrue(self.db.review(result["id"], True))
        reopened = References(self.path)
        match, = reopened.matches("e_test", self.vectors[1:], .85)
        self.assertEqual((match["title"], match["medium"], match["source"]), ("River", "Ink", "iris"))
        self.assertNotIn("image", match)
        self.assertFalse(reopened.matches("other", self.vectors, .85))
        self.assertFalse(reopened.matches("e_test", -np.ones((1, DIM)), .85))
        self.assertTrue(reopened.review(result["id"], False))
        self.assertFalse(self.db.matches("e_test", self.vectors, .85))

    def test_refuse_missing_consent_or_invalid_details(self):
        with self.assertRaises(ValueError):
            self.db.add(self.item.model_copy(update={"permission": False}), self.photo, self.vectors)
        for fields in ({"artist": "  "}, {"exhibition": ""}, {"permission": "true"},
                       {"method": "checklist"}, {"approved": True}, {"title": "X" * 201}):
            with self.assertRaises(ValidationError):
                Contribution.model_validate({**self.item.model_dump(), **fields})

    def test_conflicting_labels_do_not_replace_an_entry(self):
        self.db.add(self.item, self.photo, self.vectors)
        with self.assertRaises(ReferenceConflict):
            self.db.add(self.item.model_copy(update={"artist": "Other"}), self.photo, self.vectors)
