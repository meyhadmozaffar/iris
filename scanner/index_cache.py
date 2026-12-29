"""Shared cache paths and metadata reads without importing the model runtime."""
import json

import numpy as np

from bulk import ROOT

REVISION = "611a9d42f2335e0f921f1e313ad3c1b7178d206d"
INDEX = ROOT / f"dinov2-giant-{REVISION}"


def cached_records(file):
    if not file.exists():
        return []
    with np.load(file, allow_pickle=False) as data:
        records = json.loads(data["records"].item())
    return records if all((ROOT / r["thumbnail"]).is_file() for r in records) else []
