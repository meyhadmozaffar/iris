"""Map the app's shows to actual checklist entries and separate artist research."""
import json
import subprocess
import unicodedata
from collections import defaultdict
from itertools import chain
from pathlib import Path

from modern import DATA, moma, whitney


def listings():
    script = Path(__file__).with_name("export-shows.cjs")
    shows = json.loads(subprocess.check_output(["node", str(script)], timeout=30))
    path = DATA / "whitney-shows.json"
    if path.exists() and (DATA / "whitney-artworks.csv").exists():
        attach_whitney(shows, json.loads(path.read_text()), whitney(DATA / "whitney-artworks.csv"))
    gallery = DATA / "gallery-shows.json"
    if gallery.exists():
        saved = json.loads(gallery.read_text())
        for show in shows:
            data = saved.get(show["id"])
            if data and data["title"] == show["title"] and data["link"] == show.get("imageLink"):
                show["works"].extend(data["works"])
    return shows


def attach_whitney(shows, links, rows):
    targets = defaultdict(list)
    for show in shows:
        info = links.get(show["id"])
        if info and show["venueId"] == "v_af_73" and info["title"] == norm(show["title"]):
            for number in info["ids"]:
                targets[number].append(show)
    for row in rows:
        for show in targets.get(row["objectID"], ()):
            show["works"].append(dict(title=row["title"], artist=row["artistDisplayName"],
                                      year=row["objectDate"], whitneyId=row["objectID"]))


def norm(text):
    plain = unicodedata.normalize("NFKD", text.casefold())
    return " ".join("".join(c for c in plain if not unicodedata.combining(c)).split())


def artist_key(name):
    key = norm(name)
    return key if " " in key and key not in {"group exhibition", "unknown artist", "various artists"} else ""


class Shows:
    def __init__(self, shows, records, metadata=()):
        self.works = {}
        self.ranks = {}
        by_artist = defaultdict(list)
        confirmed = {}
        for show in shows:
            key = show["id"]
            self.works[key] = [dict(title=w["title"], artistDisplayName=w["artist"],
                                    objectDate=w["year"], source="checklist", whitneyId=w.get("whitneyId"))
                               for w in show["works"] if w["title"]]
            confirmed[key] = {(norm(w["artist"]), norm(w["title"]), w["year"])
                              for w in show["works"] if w["title"]}
            self.ranks[key] = {}
            for name in {artist_key(w["artist"]) for w in show["works"]} - {""}:
                by_artist[name].append(key)

        # Keep the original vector offsets. Never promote a similar artist to a visual hit.
        for pool, visual in ((records, True), (metadata, False)):
            for i, record in enumerate(pool):
                for key in by_artist.get(artist_key(record["artistDisplayName"]), ()):
                    works = self.works[key]
                    listed = (norm(record["artistDisplayName"]), norm(record["title"]),
                              record["objectDate"]) in confirmed[key]
                    if visual:
                        self.ranks[key][i] = 2 if listed else 1
                    if not listed:
                        works.append({k: record[k] for k in ("source", "title", "artistDisplayName", "objectDate")})
        for key, works in self.works.items():
            unique = {(w.get("whitneyId"), w["source"], w["artistDisplayName"], w["title"], w["objectDate"]): w for w in works}
            self.works[key] = sorted(unique.values(), key=lambda w: (w["source"] != "checklist", w["title"]))

    @classmethod
    def load(cls, shows, catalog):
        sources = [(DATA / "moma.csv", moma), (DATA / "whitney-artworks.csv", whitney)]
        return cls(shows, catalog.records, chain.from_iterable(reader(path) for path, reader in sources
                                                               if path.exists()))

    def stats(self):
        return dict(withChecklist=sum(any(w["source"] == "checklist" for w in rows) for rows in self.works.values()),
                    checklistEntries=sum(w["source"] == "checklist" for rows in self.works.values() for w in rows),
                    shows=len(self.works), withTitles=sum(map(bool, self.works.values())),
                    withVisualCandidates=sum(map(bool, self.ranks.values())),
                    entries=sum(map(len, self.works.values())))
