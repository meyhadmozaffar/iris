"""Offline tests for importing the works that museums have on display."""
import csv
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import modern


def write(path, rows):
    with path.open("w", encoding="utf8", newline="") as f:
        writer = csv.DictWriter(f, rows[0])
        writer.writeheader()
        writer.writerows(rows)
    return path


class OnViewTest(unittest.TestCase):
    def test_national_gallery_location(self):
        def work(key, year, location, accessioned="1"):
            return dict(objectid=key, title=f"Work {key}", beginyear=year, locationid=location, displaydate=year,
                        accessioned=accessioned, attribution="Artist", classification="Painting")
        with TemporaryDirectory() as folder:
            objects = write(Path(folder) / "objects.csv", [
                work("1", "1510", "8288"), work("2", "1510", ""), work("3", "1950", "12"), work("4", "1950", "", "1"),
                work("5", "1950", "12", "0"), work("6", "1950", "12")])
            images = write(Path(folder) / "images.csv", [
                dict(depictstmsobjectid=str(i), iiifurl=f"https://api.nga.gov/iiif/{i}", viewtype="primary",
                     openaccess="0" if i == 6 else "1") for i in range(1, 7)])

            def ids(**options):
                return [r["objectID"] for r in modern.national_gallery(objects, images, **options)]
            self.assertEqual(ids(on_view=True), [1, 3])
            self.assertEqual(ids(), [3, 4])
            self.assertEqual(ids(historical=True), [1, 2])

    def test_moma_on_view_with_picture_only(self):
        def work(key, view, url="https://www.moma.org/media/a.jpg?sha=1"):
            return dict(ObjectID=key, Title="Work", Artist="Artist", Date="1950", Classification="Painting",
                        OnView=view, ImageURL=url)
        with TemporaryDirectory() as folder:
            path = write(Path(folder) / "moma.csv", [
                work("1", '"MoMA, Floor 5, 511"'), work("2", ""), work("3", "MoMA, Floor 4", ""),
                work("4", "MoMA, Floor 4", "https://example.com/a.jpg")])
            rows = list(modern.moma_on_view(path))
            self.assertEqual([(r["objectID"], r["room"]) for r in rows], [(1, "MoMA, Floor 5, 511")])

    def test_cleveland_open_images_only(self):
        row = dict(id=1, title="Work", share_license_status="CC0", creation_date=None, type="Painting",
                   creators=[dict(name="A", use_in_caption=True), dict(name="B", use_in_caption=False)],
                   images=dict(web=dict(url="https://openaccess-cdn.clevelandart.org/1/1_web.jpg")))
        self.assertEqual(modern.cleveland_record(row)["artistDisplayName"], "A")
        for change in [dict(share_license_status="Copyrighted"), dict(images=None), dict(title=""),
                       dict(images=dict(web=dict(url="https://example.com/1.jpg")))]:
            self.assertIsNone(modern.cleveland_record(dict(row, **change)))

    def test_chicago_pages_and_missing_images(self):
        def page(url, params):
            number = params["page"]
            return dict(data=[dict(id=number, title="Work", artist_title=None, date_display=None,
                                   image_id=None if number == 2 else "abc")], pagination=dict(total_pages=3))
        with patch.object(modern, "fetch_page", page), patch.object(modern.time, "sleep"):
            rows = list(modern.chicago_on_view(["Painting"]))
        self.assertEqual([r["objectID"] for r in rows], [1, 3])
        self.assertEqual(rows[0]["artistDisplayName"], "")

    def test_chicago_whole_collection_is_asked_by_period(self):
        asked = []

        def page(url, params):
            asked.append(params)
            return dict(data=[], pagination=dict(total_pages=1, total=1))
        with patch.object(modern, "fetch_page", page), patch.object(modern.time, "sleep"):
            list(modern.chicago_on_view(["Painting"], on_view=False))
        self.assertEqual(len(asked), len(modern.CHICAGO_PERIODS))
        for before, after in zip(modern.CHICAGO_PERIODS, modern.CHICAGO_PERIODS[1:]):
            self.assertEqual(before[1], after[0])
        for params in asked:
            self.assertIn("is_public_domain", " ".join(params))
            self.assertNotIn("is_on_view", " ".join(params))

    def test_repeat_import_adds_only_new_works(self):
        rows = [dict(source="nga", objectID=i, title=str(i), kind="Painting") for i in range(1, 6)]
        written = []
        with TemporaryDirectory() as folder, patch("index_cache.INDEX", Path(folder)), \
                patch.object(modern, "indexed", return_value={1, 2}), \
                patch.object(modern, "thumbnail", lambda r: None if r["objectID"] == 4 else r), \
                patch("recognize.Encoder"), \
                patch("recognize.write_index", lambda e, ready, out: written.append((out.name, ready))):
            modern.build_on_view(rows, 4)
        self.assertEqual([(name, [r["objectID"] for r in ready]) for name, ready in written],
                         [("nga-view-3.npz", [3])])

    def test_paintings_first(self):
        rows = [dict(kind=k) for k in ["Print", "Textile", "Sculpture", "Painting"]]
        self.assertEqual([r["kind"] for r in modern.by_kind(rows)], ["Painting", "Sculpture", "Print", "Textile"])


if __name__ == "__main__":
    unittest.main()
