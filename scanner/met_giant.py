"""Join The Met's published DINOv2 Giant vectors to its CC0 catalog by objectID."""
import csv
import gzip
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pyarrow.parquet as pq
import requests

from bulk import ROOT, SOURCES

MODEL = "facebook/dinov2-giant"
DIM = 1536
MET_REV = "75e0022e2a35a82c8c78d730b817872cbedae807"
MET_ROOT = ROOT.parent / "met-giant"
MET_INDEX = MET_ROOT / MET_REV
MET_URL = f"https://huggingface.co/datasets/metmuseum/openaccess-embeddings-dinov2-giant/resolve/{MET_REV}/default/train/"
CATALOG_URL = f"https://huggingface.co/datasets/metmuseum/openaccess/resolve/{SOURCES['met'][1]}/openaccess.csv.gz"


def download(url):
    path = MET_ROOT / url.split("/")[-1]
    if not path.exists():
        temp = path.with_suffix(".part")
        with requests.get(url, stream=True, timeout=120) as response:
            response.raise_for_status()
            with temp.open("wb") as output:
                for chunk in response.iter_content(1024 * 1024):
                    output.write(chunk)
        temp.replace(path)
    return path


def read_catalog(path):
    csv.field_size_limit(8 * 1024 * 1024)
    records = {}
    with gzip.open(path, "rt", encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            if row["isPublicDomain"].lower() != "true" or not row["title"]:
                continue
            key = int(row["objectID"])
            records[key] = dict(source="met", objectID=key, title=row["title"],
                                artistDisplayName=row["artistDisplayName"], objectDate=row["objectDate"],
                                thumbnail=row["primaryImageSmall"])
    return records


def read_vectors(path):
    table = pq.read_table(path)
    features = table["embedding"].combine_chunks()
    if (set(table["model"].to_pylist()) != {MODEL} or set(table["dim"].to_pylist()) != {DIM}
            or features.null_count or not np.all(features.value_lengths().to_numpy() == DIM)):
        raise ValueError(f"Unexpected embedding schema in {path}")
    vectors = features.values.to_numpy().reshape(-1, DIM)
    if not np.allclose(np.linalg.norm(vectors, axis=1), 1, atol=1e-4):
        raise ValueError(f"Invalid vector norms in {path}")
    return table["objectID"].to_pylist(), vectors


def build_met():
    MET_INDEX.mkdir(parents=True, exist_ok=True)
    if (MET_INDEX / "records.json").exists():
        return
    catalog = read_catalog(download(CATALOG_URL))
    urls = [MET_URL + f"dinov2-giant-{i:05d}-of-00052.parquet" for i in range(52)]
    with ThreadPoolExecutor(max_workers=3) as pool:
        files = list(pool.map(download, urls))
    # A memory map keeps the entire reference matrix out of the Python heap.
    temp = MET_INDEX / "vectors.tmp"
    records = []
    missing = 0
    with temp.open("wb") as output:
        for path in files:
            ids, vectors = read_vectors(path)
            keep = []
            for i, key in enumerate(ids):
                record = catalog.pop(key, None)
                if record:
                    keep.append(i)
                    records.append(record)
                else:
                    missing += 1
            vectors[keep].tofile(output)
    if not records:
        raise ValueError("No Met IDs matched the catalog")
    temp.replace(MET_INDEX / "vectors.f32")
    temp = MET_INDEX / "records.tmp"
    with temp.open("w") as stream:
        json.dump(records, stream)
    temp.replace(MET_INDEX / "records.json")
    print(f"Met: {len(records)} works, {missing} unmatched or duplicate IDs")


def load_met():
    with (MET_INDEX / "records.json").open() as stream:
        records = json.load(stream)
    vectors = np.memmap(MET_INDEX / "vectors.f32", dtype=np.float32, mode="r")
    return records, vectors.reshape(len(records), DIM)


if __name__ == "__main__":
    build_met()
