"""Read pinned Hugging Face Parquet row groups without downloading entire shards."""
import io
from functools import lru_cache
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pyarrow.parquet as pq
import requests

ROOT = Path(__file__).resolve().parent / "data" / "museums"
SOURCES = {
    "met": ("metmuseum/openaccess", "c65f8d6041aea7b3bc767a54d93772c3c6a365f6",
            "default/train/openaccess-", 52),
    "artic": ("links-ads/artic-dataset", "ce7f84910595ff72891473719f739a98ef5b0905",
              "data/train-", 40),
}
PILOT = [("artic", 0, 0)]
CHUNK = 16 * 1024 * 1024


@lru_cache(maxsize=2)
def shard(source, number):
    repo, revision, prefix, count = SOURCES[source]
    path = f"{prefix}{number:05d}-of-{count:05d}.parquet"
    base = f"https://huggingface.co/datasets/{repo}/resolve/{revision}/{path}"
    with requests.head(base, allow_redirects=True, timeout=30) as response:
        response.raise_for_status()
        size = int(response.headers["Content-Length"])
    footer = read_range(base, size, size - 524288, size)
    length = int.from_bytes(footer[-8:-4], "little") + 8
    if length > len(footer):
        footer = read_range(base, size, size - length, size)
    return base, size, footer, pq.read_metadata(io.BytesIO(footer))


def read_range(url, size, start, end):
    for attempt in range(4):
        try:
            headers = {"Range": f"bytes={start}-{end-1}"}
            with requests.get(url, headers=headers, stream=True, timeout=90) as response:
                response.raise_for_status()
                if response.headers.get("Content-Range") != f"bytes {start}-{end-1}/{size}":
                    raise ValueError("Unexpected Hugging Face range response")
                data = response.content
                if len(data) != end - start:
                    raise ValueError("Incomplete Parquet range")
                return data
        except requests.RequestException as error:
            if attempt == 3 or (error.response is not None and error.response.status_code < 500):
                raise
            time.sleep(2 ** attempt)


def fetch_group(source, number, group):
    ROOT.mkdir(parents=True, exist_ok=True)
    path = ROOT / f"{source}-{number}-{group}.parquet"
    if path.exists():
        return path
    url, size, footer, metadata = shard(source, number)
    row = metadata.row_group(group)
    columns = [row.column(i) for i in range(row.num_columns)]
    offsets = [c.dictionary_page_offset or c.data_page_offset for c in columns]
    start = min(offsets)
    end = max(offset + c.total_compressed_size for offset, c in zip(offsets, columns))

    # A sparse local file preserves Parquet offsets. Only materialize the footer and requested group.
    temp = path.with_suffix(".part")
    with temp.open("wb") as f:
        f.write(b"PAR1")
        f.seek(size - len(footer))
        f.write(footer)
    print(f"{path.stem}: downloading {(end-start)/1e6:.1f} MB", flush=True)

    def download(offset):
        part = ROOT / f"{path.stem}-{offset}.chunk"
        length = min(end - offset, CHUNK)
        if not part.exists() or part.stat().st_size != length:
            part.write_bytes(read_range(url, size, offset, offset + length))
        return part

    with temp.open("r+b") as f, ThreadPoolExecutor(max_workers=3) as pool:
        f.seek(start)
        for part in pool.map(download, range(start, end, CHUNK)):
            f.write(part.read_bytes())
    temp.replace(path)
    for part in ROOT.glob(f"{path.stem}-*.chunk"):
        part.unlink()
    return path


def all_groups():
    for number in range(SOURCES["artic"][3]):
        metadata = shard("artic", number)[3]
        for group in range(metadata.num_row_groups):
            yield "artic", number, group
