"""Refresh public credits, then index only explicitly authorized gallery images."""
import json
import re
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
import requests

from exhibitions import listings, norm
from modern import DATA
from gallery_vectors import Gallery, permissions, granted, image_url

HOSTS = set("""
berggruen.com bonnerdavid.com brucesilverstein.com charlesmoffett.com goodmothergallery.com
grimmgallery.com hesseflatow.com hutchinsonmodern.com labeastgallery.com marshallgallery.art
mendeswooddm.com nararoesler.art nathaliekarg.com westwoodgallery.com www.alexandergray.com
www.antonkerngallery.com www.dimin.nyc www.galleryhenoch.com www.genesdispensary.ca
www.hainesgallery.com www.hollistaggart.com www.inglettgallery.com www.janelombardgallery.com
www.jarvis-werner.com www.lincolnglenn.com www.mariangoodman.com www.palogallery.com
www.peterfetterman.com www.rosenbergco.com www.shamnoski.com www.sofiasominski.com
www.welancoragallery.com yossimilo.com
""".split())


def extract(html, number, artists, host=None, rule=None):
    works = {}
    soup = BeautifulSoup(html, "html.parser")
    for item in soup.select('[data-record-type="artworks"], [data-record-type="artwork"], [data-record-type="image_standalone"]'):
        link = item.select_one('a[href^="/exhibitions/' + number + '/works/"]')
        artist = item.select_one(".artist, .content p strong")
        title = item.select_one(".title_and_year_title, .title .title, .content p em")
        year = item.select_one(".title_and_year_year, .title .year, .content p em + span")
        if not link or not artist or not title:
            continue
        name = re.sub(r"\s*\(b\.\s*\d{4}\)$", "", artist.get_text(" ", strip=True).rstrip(", "))
        text = title.get_text(" ", strip=True).rstrip(", ")
        if norm(name) not in artists or not text or "installation view" in norm(text):
            continue
        works[link["href"]] = dict(title=text, artist=name, year=year.get_text(strip=True).strip(", ") if year else "")
        if rule and re.fullmatch(r"/exhibitions/\d+/works/[\w.-]+/?", link["href"]):
            url = image_url(item, host, rule)
            if url:
                works[link["href"]].update(page=f"https://{host}" + link["href"], image=url)
    return list(works.values())


def collect(show):
    url = urlsplit(show.get("imageLink") or "")
    match = re.match(r"^(/exhibitions/(\d+)-[\w.-]+/)", url.path)
    if url.scheme != "https" or url.netloc not in HOSTS or not match:
        return
    artists = {norm(w["artist"]) for w in show["works"]} - {"group exhibition", ""}
    if not artists:
        return
    path = f"https://{url.netloc}{match[1]}works/"
    try:
        response = requests.get(path, allow_redirects=False, timeout=18)
        if response.status_code in (301, 302) and response.headers.get("Location") == match[1]:
            path = f"https://{url.netloc}{match[1]}"
            response = requests.get(path, allow_redirects=False, timeout=18)
        if response.status_code != 200:
            print(path, response.status_code)
            return
        rules = permissions()
        rule = rules[url.netloc] if granted(rules, url.netloc, show["id"]) else None
        rows = extract(response.content, match[2], artists, url.netloc, rule)
        print(path, len(rows), flush=True)
        if rows:
            return show["id"], dict(url=path, link=show["imageLink"], title=show["title"], works=rows)
    except requests.RequestException as error:
        print(path, error)


@lru_cache(maxsize=1)
def encoder():
    from recognize import Encoder
    return Encoder()


if __name__ == "__main__":
    DATA.mkdir(parents=True, exist_ok=True)
    output = DATA / "gallery-shows.json"
    saved = json.loads(output.read_text()) if output.exists() else {}
    shows = listings()
    store = Gallery()
    store.prune({s["id"]: urlsplit(s.get("imageLink") or "").netloc for s in shows})
    with ThreadPoolExecutor(4) as pool:
        results = dict(filter(None, pool.map(collect, shows)))
    count = 0
    for key, data in results.items():
        host = urlsplit(data["url"]).netloc
        if granted(permissions(), host, key):
            count += store.sync(key, host, data["works"], encoder)
        for row in data["works"]:
            row.pop("image", None)
    print(count, "gallery embeddings refreshed")
    temp = output.with_suffix(".part")
    temp.write_text(json.dumps({**saved, **results}, ensure_ascii=False))
    temp.replace(output)
    print(len(results), "shows,", sum(len(r["works"]) for r in results.values()), "works refreshed")
