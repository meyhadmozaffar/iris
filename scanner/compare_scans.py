"""Compare original and automatic crop queries against the same local index."""
import argparse
import io
from pathlib import Path

from PIL import Image, ImageOps

from artwork_crop import search_views
from recognize import Catalog, Encoder
from server import museum_matches


def compare(paths):
    encoder, catalog = Encoder(), Catalog.load()
    print(catalog.stats)
    print("Photo | Views | Original suggestions | With cropping | With geometry and OCR")
    for i, path in enumerate(paths, 1):
        with Image.open(path) as source:
            image = ImageOps.exif_transpose(source).convert("RGB")
        image.thumbnail((768, 768))
        with io.BytesIO() as upload:
            image.save(upload, "JPEG", quality=85)
            upload.seek(0)
            views = search_views(Image.open(upload).convert("RGB"))
        queries = encoder.encode(views)

        def describe(matches):
            return ", ".join(f"{m['source']}-{m['objectID']} {m['title']}" for m in matches) or "—"

        print(i, len(views), describe(catalog.matches(queries[:1])), describe(catalog.matches(queries)),
              describe(museum_matches(catalog, views, queries)), sep=" | ", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("photos", type=Path, nargs="+")
    compare(parser.parse_args().photos)
