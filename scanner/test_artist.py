"""Guessing an artist from similar works. No model or library needed."""
import unittest

import numpy as np

from recognize import Catalog


def catalog(artists, titles=None):
    return Catalog(np.eye(len(artists)), [dict(source="met", objectID=i, artistDisplayName=a, title=(titles or {}).get(i, f"Work {i}"))
                                         for i, a in enumerate(artists)])


class ArtistTest(unittest.TestCase):
    def guess(self, artists, top=.8, titles=None):
        return catalog(artists, titles).similar_artist(np.linspace(top, top - .1, len(artists)))

    def test_needs_all(self):
        self.assertEqual(self.guess(["Edgar Degas"] * 10 + ["Other"]), "Edgar Degas")
        self.assertIsNone(self.guess(["Edgar Degas"] * 9 + ["A", "B"]))

    def test_needs_similar_works(self):
        self.assertIsNone(self.guess(["Edgar Degas"] * 10, top=.7))

    def test_cultures_are_not_artists(self):
        self.assertIsNone(self.guess(["Ancient Greek"] * 10))
        self.assertIsNone(self.guess(["Anonymous, British, 19th century"] * 10))
        self.assertIsNone(self.guess([""] * 10))

    def test_copies_are_one_vote(self):
        self.assertIsNone(self.guess(["Edgar Degas"] * 10, titles={i: "Dancer" for i in range(6)}))


if __name__ == "__main__":
    unittest.main()
