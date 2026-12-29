"""Join Whitney exhibition-specific lists to the museum's CC0 artwork IDs."""
import json
import re
from html import unescape

import requests

from exhibitions import listings, norm
from modern import DATA, WHITNEY, cached, whitney


def page(path):
    response = requests.get("https://whitney.org" + path, timeout=30)
    response.raise_for_status()
    return response.content.decode("utf-8")


def discover(shows, fetch=page):
    wanted = {norm(s["title"]): s for s in shows if s["venueId"] == "v_af_73"}
    if not wanted:
        return {}
    links = {}
    for slug, body in re.findall(r'<a href="(/exhibitions/[\w-]+)">(.*?)</a>', fetch("/exhibitions"), re.S):
        heading = re.search(r'<h3[^>]*>(.*?)</h3>', body, re.S)
        if not heading:
            continue
        title = norm(unescape(re.sub(r'<[^>]*>', '', heading[1])))
        if title not in wanted:
            continue
        show = wanted[title]
        art = fetch(slug + "/art")
        link = re.search(r'href="(/collection/works\?q%5Bexhibitions_id_eq%5D=\d+)">View (\d+) works?', art)
        if not link:
            continue
        ids = sorted(set(map(int, re.findall(r'href="/collection/works/(\d+)"', fetch(link[1])))))
        if len(ids) != int(link[2]):
            raise ValueError(f"Incomplete artwork list for {title}")
        links[show["id"]] = dict(title=title, url="https://whitney.org" + link[1], ids=ids)
    return links


if __name__ == "__main__":
    records = {r["objectID"] for r in whitney(cached("whitney-artworks.csv", WHITNEY))}
    links = discover(listings())
    path = DATA / "whitney-shows.json"
    saved = json.loads(path.read_text()) if path.exists() else {}
    for key, data in links.items():
        print(key, len(records.intersection(data["ids"])), "catalogued of", len(data["ids"]), data["url"])
    temp = path.with_suffix(".part")
    temp.write_text(json.dumps({**saved, **links}))
    temp.replace(path)
