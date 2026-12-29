"""Offline tests for open image filters, artist context and museum checklist links."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import numpy as np

from exhibitions import Shows, attach_whitney
from modern import national_gallery
from gallery_shows import extract
from recognize import Catalog
from whitney_shows import discover


class ExhibitionImportTest(unittest.TestCase):
    def test_whitney(self):
        shows = [dict(id="e", venueId="v_af_73", title="Gallery & Studio", works=[])]
        pages = {"/exhibitions": '<a href="/exhibitions/studio"><h3>Gallery &amp; Studio</h3></a>',
                 "/exhibitions/studio/art": '<a href="/collection/works?q%5Bexhibitions_id_eq%5D=42">View 2 works</a>',
                 "/collection/works?q%5Bexhibitions_id_eq%5D=42":
                     '<a href="/collection/works/1"></a><a href="/collection/works/2"></a>'}
        links = discover(shows, pages.__getitem__)
        rows = [dict(objectID=i, artistDisplayName="Example Artist", title="Untitled", objectDate="2007",
                     source="whitney") for i in (1, 2, 3)]
        attach_whitney(shows, links, rows)
        index = Shows(shows, [], rows)
        self.assertEqual([w["whitneyId"] for w in index.works["e"]], [1, 2])
        self.assertFalse(index.ranks["e"])
        pages["/collection/works?q%5Bexhibitions_id_eq%5D=42"] = ""
        with self.assertRaises(ValueError):
            discover(shows, pages.__getitem__)

    def test_standins_and_ranking(self):
        shows = [dict(id="e", works=[dict(artist="René Example", title="", year="")]),
                 dict(id="group", works=[dict(artist="Group exhibition", title="", year="")])]
        records = [dict(objectID=i, artistDisplayName=artist, title="One", objectDate="2010", source="cma")
                   for i, artist in enumerate(["Group exhibition", "RENE EXAMPLE"])]
        index = Shows(shows, records)
        self.assertFalse(index.works["group"])
        self.assertEqual(index.works["e"][0]["source"], "cma")
        catalog = Catalog(np.eye(2), records)
        for scores, ids in [([.92, .91], [1, 0]), ([.92, .86], [0]), ([.84, .83], []), ([.9, .9], [])]:
            hits = catalog.matches(np.array([scores]), index.ranks["e"])
            self.assertEqual([m["objectID"] for m in hits], ids)

    def test_gallery(self):
        html = """<li data-record-type="artworks"><a href="/exhibitions/78/works/artworks-53/">
            <div class="artist">Some Artist</div><span class="title_and_year_title">Garden</span>
            <span class="title_and_year_year">2026</span></a></li>"""
        self.assertEqual(extract(html, "78", {"some artist"}),
                         [dict(artist="Some Artist", title="Garden", year="2026")])
        self.assertFalse(extract(html, "77", {"some artist"}))
        self.assertFalse(extract(html, "78", {"other artist"}))
        self.assertFalse(extract(html.replace("Garden", "Installation view"), "78", {"some artist"}))

    def test_open_access(self):
        with TemporaryDirectory() as d:
            objects, images = Path(d) / "objects.csv", Path(d) / "images.csv"
            images.write_text("depictstmsobjectid,iiifurl,openaccess,viewtype\n"
                              "1,https://api.nga.gov/iiif/a,1,primary\n"
                              "2,https://api.nga.gov/iiif/b,0,primary\n")
            objects.write_text("objectid,title,beginyear,accessioned,attribution,displaydate,classification\n"
                               "1,Work,1932,1,A,1932,Print\n2,Other,2000,1,B,2000,Painting\n")
            self.assertEqual([r["objectID"] for r in national_gallery(objects, images)], [1])
