"""Offline tests for international collection discovery, rights and image matching."""
import csv
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch

import numpy as np

import world
from recognize import Catalog


def info(license_id="pd", copyright="False"):
    return dict(sha1="0"*40, thumburl="https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/test.jpg",
                extmetadata={"License": {"value": license_id}, "Copyrighted": {"value": copyright}})


class WorldTest(unittest.TestCase):
    def test_only_explicit_open_files(self):
        self.assertEqual(world.public_image(info())["license"], "pd")
        self.assertEqual(world.public_image(info("cc-zero"))["license"], "cc-zero")
        for item in [info("cc-by-sa"), info("pd", "True"), info("unknown"), {},
                     dict(info(), thumburl="https://example.com/test.jpg"), dict(info(), sha1="")]:
            self.assertIsNone(world.public_image(item))
        with self.assertRaises(ValueError):
            world.filename(dict(sha1="../../file", objectID=32))

    def test_manifest(self):
        rows = list(world.records())
        self.assertTrue(rows)
        with (world.HERE / "collections.csv").open(encoding="utf8") as f:
            directory = list(csv.DictReader(f))
        names = {r["id"]: (r["collection"], r["country"]) for r in directory}
        self.assertEqual(len(directory), len(names))
        for field in ["objectID", "sha1", "commons"]:
            self.assertEqual(len({r[field] for r in rows}), len(rows))
        for r in rows:
            self.assertEqual(names[r["museumID"]], (r["collection"], r["country"]))
            self.assertTrue(r["title"] and r["commons"])
            self.assertTrue(0 < int(r["objectDate"]) < 1900)
            self.assertTrue(world.filename(r).startswith("world-"))

    def test_repeated_import(self):
        row = next(world.records())
        files = {row["commons"]: world.public_image(info())}
        copy = dict(row, objectID=row["objectID"] + 1, museumID="Q55")
        with (
            TemporaryDirectory() as folder,
            patch.object(world, "MANIFEST", Path(folder) / "world.csv"),
            patch.object(world, "ROOT", Path(folder)),
            patch.object(world, "check_images", return_value=files),
            patch.object(world, "candidates", return_value=[row, copy]),
            patch.object(world, "retrieve", return_value=True),
        ):
            world.gather(1)
            world.gather(1)
            self.assertEqual([r["objectID"] for r in world.records()], [row["objectID"]])

    def test_rate_limit_stops_new_downloads(self):
        rows = list(world.records())[:6]
        eligible = {r["commons"]: dict(info(), sha1=r["sha1"]) for r in rows}
        with (
            TemporaryDirectory() as folder,
            patch.object(world, "MANIFEST", Path(folder) / "world.csv"),
            patch.object(world, "ROOT", Path(folder)),
            patch.object(world, "check_images", return_value=eligible),
            patch.object(world, "candidates", return_value=rows),
            patch.object(world, "retrieve", side_effect=RuntimeError("rate limit")) as download,
        ):
            with self.assertRaisesRegex(RuntimeError, "rate limit"):
                world.gather(1)
            self.assertLessEqual(download.call_count, 2)
            self.assertEqual(list(world.records()), [])

    def test_cached_build_skips_model_and_network(self):
        batch = list(world.records())[:3]
        ready = [dict(r, source="world", thumbnail=world.filename(r)) for r in batch]
        with (
            TemporaryDirectory() as folder,
            patch.object(world, "ROOT", Path(folder)),
            patch("index_cache.INDEX", Path(folder)),
            patch.object(world, "records", return_value=batch),
            patch("index_cache.cached_records", return_value=ready),
            patch("recognize.Encoder") as model,
            patch.object(world, "check_images") as check,
        ):
            world.build()
            check.assert_not_called()
            model.assert_not_called()

    def test_changed_file(self):
        row = next(world.records())
        with (
            TemporaryDirectory() as folder,
            patch.object(world, "ROOT", Path(folder)),
            patch("index_cache.INDEX", Path(folder)),
            patch.object(world, "records", return_value=[row]),
            patch.object(world, "check_images", return_value={row["commons"]: world.public_image(info())}),
            patch.object(world, "download") as download,
        ):
            with self.assertRaises(ValueError):
                world.build()
            download.assert_not_called()

    def test_mixed_batches_preserve_order_and_skip_clear_matches(self):
        rows = [dict(source="met" if i == 0 else "nga", objectID=i) for i in range(5)]
        vectors = np.eye(5, dtype=np.float32)
        catalog = Catalog([vectors[1:3], vectors[3:]], rows, vectors[:1])
        self.assertTrue(all(np.shares_memory(block, vectors) for block in catalog.blocks))
        verify = Mock(side_effect=AssertionError("unnecessary verification"))
        for index, query in enumerate(vectors):
            self.assertEqual(catalog.matches(query[None, :], verify=verify), [rows[index]])
        self.assertEqual(catalog.matches(vectors[[0, 4]], verify=verify), [])
        with self.assertRaises(ValueError):
            Catalog([vectors[1:]], rows)

    def test_all_sources(self):
        row = dict(next(world.records()), source="world")
        other = dict(source="met", objectID=row["objectID"])
        catalog = Catalog(np.eye(2), [other, row])
        self.assertEqual(catalog.stats["world"]["collections"], 1)
        self.assertEqual(catalog.stats["world"]["countries"], [row["country"]])
        self.assertEqual(catalog.matches(np.array([[.1, .95]])), [row])
        self.assertEqual(catalog.matches(np.array([[.95, .95]])), [])
