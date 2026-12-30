"""Build and query a normalized DINOv2 index of museum records."""
import argparse
from collections import Counter
import io
import json
import os
import re

import numpy as np
import pyarrow.parquet as pq
import torch
from PIL import Image, ImageOps
from transformers import AutoImageProcessor, AutoModel

from bulk import PILOT, ROOT, SOURCES, all_groups, fetch_group

import europe
from index_cache import INDEX, REVISION, cached_records
from verification import MAX_CHECKS, RECOVERY_FLOOR
from met_giant import DIM, MODEL, build_met, load_met

# Only read metadata from older indexes to locate existing JPEGs. Never reuse Small vectors.
PREVIOUS = ROOT / "dinov2-ed25f3a31f01632728cabb09d1542f84ab7b0056"
# A retrieval cutoff, not a probability. Tune against held-out museum photos.
MIN_SIMILARITY = 0.85
MAX_ALTERNATIVE_GAP = 0.03
# Guess an artist only when all the most similar works agree. Even 9 of 10 called a Hopper a Degas (docs/prs/scanner-then-claude).
ARTIST_VOTERS, ARTIST_VOTES = 10, 10
# Below the cutoff, ask "Is it this?" about a work that stands well clear of every other one,
# or offer a few versions when they are all by one artist.
# Measured in docs/prs/artwork-scanner/READ_THIS_FIRST.md.
MAYBE_SIMILARITY = 0.65
MAYBE_LEAD = 0.10
MAYBE_CHOICES = 3
# Cultures and unnamed makers are not one artist.
NOT_A_PERSON = re.compile(r"(ancient|anonymous|unknown|unidentified|artist unknown|various)\b", re.I)


class Encoder:
    def __init__(self):
        cache = ROOT.parent / "giant"
        source = os.getenv("IRIS_MODEL_PATH", str(cache) if (cache / "model.safetensors").exists() else MODEL)
        self.device = os.getenv("IRIS_DEVICE", "mps" if torch.backends.mps.is_available() else "cpu")
        dtype = torch.float32 if self.device == "cpu" else torch.float16
        self.processor = AutoImageProcessor.from_pretrained(source, revision=REVISION, use_fast=False)
        model = AutoModel.from_pretrained(source, revision=REVISION, use_safetensors=True, dtype=dtype)
        if model.config.hidden_size != DIM or model.config.num_hidden_layers != 40:
            raise ValueError("Expected facebook/dinov2-giant")
        self.model = model.eval().to(self.device)

    @torch.inference_mode()
    def encode(self, images):
        pixels = self.processor(images=images, return_tensors="pt").pixel_values
        if pixels.shape[-2:] != (224, 224):
            raise ValueError("Expected 224px inputs for The Met embeddings")
        features = self.model(pixel_values=pixels.to(self.device, self.model.dtype)).last_hidden_state[:, 0]
        return torch.nn.functional.normalize(features.float(), dim=1).cpu().contiguous().numpy()


def metadata(source, row):
    if source == "met":
        if not row["isPublicDomain"]:
            return None
        key, title = row["objectID"], row["title"]
        artist, date = row["artistDisplayName"], row["objectDate"]
    else:
        info = json.loads(row["metadata"])
        if info.get("is_public_domain") is not True:
            return None
        key, title = info["id"], info["title"]
        artist, date = info.get("artist_title"), info.get("date_display")
    if not title:
        return None
    return dict(source=source, objectID=int(key), title=title,
                artistDisplayName=artist or "", objectDate=date or "")


def build_group(encoder, source, number, group):
    name = f"{source}-{number}-{group}"
    output = INDEX / f"{name}.npz"
    if output.exists():
        return
    records = cached_records(PREVIOUS / output.name)
    if not records:
        records = extract_photos(source, number, group)
    write_index(encoder, records, output)


def build_europe(encoder):
    europe.fetch()
    records = [row for row in europe.records() if (ROOT / row["thumbnail"]).exists()]
    if not records:
        raise ValueError("No European reference images downloaded")
    write_index(encoder, records, INDEX / "europe.npz")


def write_index(encoder, records, output):
    vectors = []
    for start in range(0, len(records), 4):
        images = []
        for record in records[start:start+4]:
            with Image.open(ROOT / record["thumbnail"]) as image:
                images.append(image.convert("RGB"))
        vectors.append(encoder.encode(images))
    temp = output.with_suffix(".tmp.npz")
    np.savez(temp, vectors=np.concatenate(vectors), records=json.dumps(records), model=MODEL)
    temp.replace(output)
    print(f"Indexed {output.stem}: {len(records)} images", flush=True)


def extract_photos(source, number, group):
    name = f"{source}-{number}-{group}"
    path = fetch_group(source, number, group)
    columns = (["objectID", "title", "artistDisplayName", "objectDate", "isPublicDomain"]
               if source == "met" else ["metadata"])
    records = []
    with pq.ParquetFile(path) as parquet:
        batches = parquet.iter_batches(batch_size=12, row_groups=[group], columns=columns + ["image"])
        for batch in batches:
            for row in batch.to_pylist():
                record = metadata(source, row)
                if not record or not row["image"] or not row["image"]["bytes"]:
                    continue
                try:
                    with Image.open(io.BytesIO(row["image"]["bytes"])) as image:
                        image.draft("RGB", (512, 512))
                        image.thumbnail((512, 512))
                        rgb = ImageOps.exif_transpose(image).convert("RGB")
                except (OSError, ValueError, Image.DecompressionBombError) as error:
                    print(f"Skipping {record['objectID']}: {error}")
                    continue
                thumb = f"{name}-{len(records)}.jpg"
                rgb.save(ROOT / thumb, quality=85)
                records.append(dict(record, thumbnail=thumb))
    if not records:
        raise ValueError(f"No readable public artworks in {name}")
    path.unlink()
    return records


class Catalog:
    def __init__(self, vectors, records, met_vectors=None):
        self.records = records
        # Preserve row offsets without copying every batch into a second full matrix.
        blocks = [vectors] if isinstance(vectors, np.ndarray) else list(vectors)
        if met_vectors is not None:
            blocks.insert(0, met_vectors)
        if sum(len(block) for block in blocks) != len(records):
            raise ValueError("Embedding and catalogue row counts differ")
        self.blocks = tuple(blocks)
        works = set()
        collections = Counter()
        museums, countries = set(), set()
        for record in records:
            source = record["source"]
            key = (source, record["objectID"])
            if key not in works:
                works.add(key)
                collections[source] += 1
            if source == "world":
                museums.add(record["museumID"])
                countries.add(record["country"])
        self.stats = {"model": MODEL, "dimensions": DIM, "works": len(works),
                      "images": len(records), "collections": dict(sorted(collections.items()))}
        if museums:
            self.stats["world"] = {"collections": len(museums), "countries": sorted(countries)}

    @classmethod
    def load(cls):
        records, met_vectors = load_met()
        vectors = []
        cached = {r["objectID"]: r["thumbnail"] for r in cached_records(PREVIOUS / "met-34-5.npz")}
        for r in records:
            if r["objectID"] in cached:
                r["thumbnail"] = cached[r["objectID"]]
        for file in sorted(INDEX.glob("*.npz")):
            if file.name.endswith(".tmp.npz"):
                continue
            with np.load(file, allow_pickle=False) as data:
                batch = json.loads(data["records"].item())
                block = data["vectors"]
                if (data["model"].item() != MODEL or block.shape != (len(batch), DIM)
                        or not np.allclose(np.linalg.norm(block, axis=1), 1, atol=1e-4)):
                    raise ValueError(f"Incompatible index: {file}")
                records.extend(batch)
                vectors.append(block)
        if not vectors:
            raise RuntimeError("Build the index with python recognize.py first")
        return cls(vectors, records, met_vectors)

    def scores(self, query):
        # Only the maximum per record is needed across the original and cropped views.
        return np.concatenate([(block @ query.T).max(axis=1) for block in self.blocks])

    def similar_artist(self, scores, skip=()):
        """The artist of all the most similar works, or None. A guess from style, for unknown works."""
        if scores.max() < RECOVERY_FLOOR:
            return None
        nearest = np.argpartition(-scores, min(200, len(scores) - 1))[:200]
        works = {}
        for i in nearest[np.argsort(-scores[nearest])]:
            record = self.records[i]
            name = " ".join((record["artistDisplayName"] or "").split())
            # Two pictures or prints of one work are one vote. Cultures and unnamed makers are not artists.
            key = (name.casefold(), record["title"].casefold())
            if i in skip or not name or NOT_A_PERSON.match(name):
                continue
            works.setdefault(key, name)
            if len(works) == ARTIST_VOTERS:
                break
        name, votes = Counter(works.values()).most_common(1)[0] if works else ("", 0)
        return name if votes >= ARTIST_VOTES else None

    def maybe(self, scores):
        """Works to ask about when nothing is certain: one clear favourite, or a few lookalikes by one artist."""
        best = scores.max()
        if best < MAYBE_SIMILARITY:
            return []
        near = np.flatnonzero(scores > best - MAYBE_LEAD)
        works = {}
        for i in near[np.argsort(-scores[near], kind="stable")]:
            record = self.records[i]
            works.setdefault((record["source"], record["objectID"]), record)
        if len(works) > MAYBE_CHOICES:
            return []
        artists = {" ".join((r.get("artistDisplayName") or "").split()).casefold() for r in works.values()}
        if len(works) > 1 and (len(artists) > 1 or not (name := artists.pop()) or NOT_A_PERSON.match(name)):
            return []
        return list(works.values())

    def matches(self, query, ranks=None, verify=None, scores=None):
        scores = self.scores(query) if scores is None else scores
        best = scores.max()
        recover = best < MIN_SIMILARITY
        if recover and (verify is None or best < RECOVERY_FLOOR):
            return []
        floor = RECOVERY_FLOOR if recover else MIN_SIMILARITY
        candidates = np.flatnonzero(scores >= floor)
        matches = {}
        for i in candidates[np.argsort(-scores[candidates])]:
            if not recover and best - scores[i] > MAX_ALTERNATIVE_GAP:
                break
            record = self.records[i]
            key = (record["source"], record["objectID"])
            if key in matches:
                continue
            if matches and np.isclose(best, scores[i]):
                return []  # Shared images cannot disambiguate different catalogue records.
            matches[key] = i
            if len(matches) == MAX_CHECKS:
                break

        indices = list(matches.values())
        # Verification can only change the result for a weak match or competing works.
        if len(indices) == 1 and not recover:
            return [self.records[indices[0]]]
        evidence = verify([(i, self.records[i]) for i in indices]) if verify else {}
        if recover:
            # A signature alone can never rescue a low-scoring image.
            indices = [i for i in indices if evidence[i][0]]
            # A runner-up may share an identical reference with a different work.
            if indices:
                winner = indices[0]
                key = self.records[winner]
                for i in candidates[np.isclose(scores[candidates], scores[winner])]:
                    other = self.records[i]
                    if (other["source"], other["objectID"]) != (key["source"], key["objectID"]):
                        return []
                indices = [i for i in indices if scores[winner] - scores[i] <= MAX_ALTERNATIVE_GAP]

        def priority(i):
            geometry, text = evidence.get(i, (False, 0))
            return geometry, (ranks or {}).get(i, 0), text

        return [self.records[i] for i in sorted(indices, key=priority, reverse=True)[:3]]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--europe", action="store_true", help="Refresh just the European references")
    mode.add_argument("--all", action="store_true", help="Import all Chicago batches in addition to The Met (~20 GB transfer)")
    mode.add_argument("--group", nargs=3, action="append", metavar=("SOURCE", "SHARD", "GROUP"))
    options = parser.parse_args()
    INDEX.mkdir(parents=True, exist_ok=True)
    encoder = Encoder()
    if options.europe:
        build_europe(encoder)
        raise SystemExit
    build_met()
    if not options.group and not (INDEX / "europe.npz").exists():
        build_europe(encoder)
    groups = all_groups() if options.all else options.group or PILOT
    for source, number, group in groups:
        if source != "artic" or not 0 <= int(number) < SOURCES[source][3] or int(group) < 0:
            parser.error("Invalid source, shard or group")
        build_group(encoder, source, int(number), int(group))
