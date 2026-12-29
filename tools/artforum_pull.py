"""Pulls current gallery and museum shows for New York, Los Angeles and San Francisco from
Artforum's Artguide (artguide.artforum.com) and writes src/data/artforum.ts.

Only facts are kept: show title, venue, address, map position, dates, artists and neighbourhood.
Press-release text and images are not copied; each show links back to its Artguide page.

    python3 tools/artforum_pull.py              # fetch and rewrite src/data/artforum.ts
    python3 tools/artforum_pull.py --no-images  # skip the gallery-image lookup

Gallery images (beta only): for each show we look for its page on the gallery's own website and keep the
link-preview image the gallery publishes there (og:image). Iris loads it from the gallery's site and credits
the gallery. Nothing is downloaded or stored. Results are cached in tools/gallery_images.json so weekly runs
only look up new shows. Sites whose robots.txt disallows us are skipped.
"""
import hashlib, html, json, os, re, socket, sys, time, urllib.parse, urllib.request, urllib.robotparser
from concurrent.futures import ThreadPoolExecutor

UA = 'Mozilla/5.0 (compatible; IrisBeta/1.0)'
API = 'https://artguide.artforum.com/wp-json'
CITIES = {'new-york': 'New York', 'los-angeles': 'Los Angeles', 'san-francisco': 'San Francisco'}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Muted gallery-wall palettes for the colour block each show gets instead of a press image.
PALETTES = [
    ['#2E2A3A', '#6A5A8A', '#C8B8E0', '#F2EEE4'], ['#1E2A24', '#3E6A5A', '#A8C8B0', '#EEF2EA'], ['#3A2418', '#8A5A3A', '#E0B88A', '#F6EEE2'],
    ['#1A2238', '#3E5A9A', '#9AB8E8', '#EEF2FA'], ['#38201E', '#9A3E3A', '#E8A8A0', '#FAF0EE'], ['#2A2A2A', '#6A6A6A', '#C8C8C8', '#F4F4F4'],
    ['#2A2410', '#8A7A2A', '#E8D88A', '#FAF6E6'], ['#10282E', '#2E7A8A', '#8ED0D8', '#EAF6F8'], ['#2E1830', '#7A3E7A', '#D8A0D0', '#F8EEF6'],
]


def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60))


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()


def pull():
    cards = {}
    for slug in CITIES:
        items, page = [], 1
        while True:
            batch = get(f'{API}/artguide/v1/cards/?city={slug}&context=exhibitions&type=&neighborhood=&event_type=&venue_type=&date=&page={page}&per_page=24')
            if not batch: break
            items += batch; page += 1
            time.sleep(1.5)
        cards[slug] = [c for c in items if c.get('card_type') == 'exhibition' and c.get('exhibition_id')]
        print(f'{CITIES[slug]}: {len(cards[slug])} shows')
    ids = sorted({c['exhibition_id'] for v in cards.values() for c in v})
    meta = {}
    for i in range(0, len(ids), 100):
        fields = 'id,meta.artists,meta.venue_type_name,meta.neighborhood_name,meta.is_ongoing'
        for row in get(f'{API}/wp/v2/ag-exhibition-event?per_page=100&_fields={fields}&include=' + ','.join(map(str, ids[i:i + 100]))):
            meta[row['id']] = row['meta']
        time.sleep(2)
    # Each venue's own website (for the gallery-image lookup).
    vids = sorted({c['venue_id'] for v in cards.values() for c in v if c.get('venue_id')})
    sites = {}
    for i in range(0, len(vids), 100):
        for row in get(f'{API}/wp/v2/ag-venue?per_page=100&_fields=id,meta.website_url&include=' + ','.join(map(str, vids[i:i + 100]))):
            sites[row['id']] = clean((row.get('meta') or {}).get('website_url'))
        time.sleep(2)
    for v in cards.values():
        for c in v:
            c['_website'] = sites.get(c.get('venue_id'))
    return cards, meta


def split_artists(s):
    s = clean(s)
    if not s: return []
    parts = re.split(r',\s*|\s+and\s+|\s*[&/]\s*', s)
    return [p.strip() for p in parts if p.strip() and len(p.strip()) < 60]


def build(cards, meta):
    venues, artworks, shows, websites = {}, [], [], {}
    for slug, items in cards.items():
        city = CITIES[slug]
        for c in items:
            m = meta.get(c['exhibition_id'], {})
            vid = f"v_af_{c['venue_id']}"
            hood = clean(m.get('neighborhood_name'))
            if vid not in venues:
                kind = 'gallery' if 'Galler' in clean(m.get('venue_type_name')) else 'museum'
                place = f'{hood}, NYC' if slug == 'new-york' and hood else city
                lat, lng = float(c['venue_body'].get('latitude') or c['latitude'] or 0), float(c['venue_body'].get('longitude') or c['longitude'] or 0)
                venues[vid] = {'id': vid, 'name': clean(c['venue_body']['title']['text']), 'city': place, 'kind': kind, **({'lat': round(lat, 5), 'lng': round(lng, 5)} if lat and lng else {})}
            title = clean(c['exhibition_event_body']['title']['text'])
            websites[vid] = c.get('_website') or websites.get(vid)
            artists = split_artists(m.get('artists'))
            seed = int(hashlib.md5(str(c['exhibition_id']).encode()).hexdigest(), 16)
            eid = f"e_af_{c['exhibition_id']}"
            art_ids = []
            for n, who in enumerate(artists[:3] or [None]):
                aid = f"a_af_{c['exhibition_id']}_{n}"
                art_ids.append(aid)
                artworks.append({'id': aid, 'title': f'A work by {who}' if who else title, 'artist': who or 'Group exhibition', 'year': '', 'aspect': 1, 'palette': PALETTES[(seed + n) % len(PALETTES)], 'standIn': True})
            v = venues[vid]
            if len(artists) > 3: who = ', '.join(artists[:3]) + f' and {len(artists) - 3} more'
            elif len(artists) > 1: who = ', '.join(artists[:-1]) + ' and ' + artists[-1]
            else: who = ''.join(artists)
            where = f"{v['name']}{' in ' + hood if hood else ''}, {city}"
            blurb = (f'{"Work by " + who if len(artists) == 1 else "With " + who} at {where}.' if artists else f'At {where}.') + ' Listed on Artforum’s Artguide.'
            show = {'id': eid, 'title': title, 'venueId': vid, 'artworkIds': art_ids, 'tags': [t for t in [hood or city, 'Gallery show' if v['kind'] == 'gallery' else 'Museum show'] if t], 'blurb': blurb, 'source': c['image'].get('href') or c['exhibition_event_body']['title']['href']}
            if c.get('start_date') and c.get('end_date') and not m.get('is_ongoing'):
                show['opens'] = c['start_date'] + 'T10:00:00'
                show['closes'] = c['end_date'] + 'T18:00:00'
            else:
                show['datesPending'] = True
            shows.append(show)
    return list(venues.values()), artworks, shows, websites


def write(venues, artworks, shows, websites=None):
    dump = lambda rows: '\n'.join('  ' + json.dumps(r, ensure_ascii=False) + ',' for r in rows)
    ts = f"""// Generated by tools/artforum_pull.py from Artforum's Artguide on {time.strftime('%Y-%m-%d')}. Do not edit by hand.
// New York, Los Angeles and San Francisco gallery and museum shows. Facts only; each show links to its Artguide page.
// Gallery images (beta only) load from the gallery's own site and are credited there.
import {{ Artwork, Exhibition, Venue }} from './types';

export const afVenues: Venue[] = [
{dump(venues)}
];

export const afArtworks: Artwork[] = [
{dump(artworks)}
];

export const afExhibitions: Exhibition[] = [
{dump(shows)}
];
"""
    open(os.path.join(ROOT, 'src', 'data', 'artforum.ts'), 'w').write(ts)
    print(f'wrote {len(shows)} shows at {len(venues)} venues')


# ---------- Gallery images ----------

CACHE = os.path.join(ROOT, 'tools', 'gallery_images.json')
LISTING_PATHS = ['', 'exhibitions', 'exhibitions/current', 'current', 'current-exhibitions', 'exhibitions/current-exhibitions', 'on-view']
STOP = set('the and with from for new works work show exhibition paintings painting sculpture sculptures selected recent group of in at on a an to by'.split())


def fetch_text(url, limit=600_000):
    socket.setdefaulttimeout(20)
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html'})
    with urllib.request.urlopen(req, timeout=20) as r:
        if 'html' not in (r.headers.get('Content-Type') or ''): return '', r.geturl()
        return r.read(limit).decode('utf-8', 'replace'), r.geturl()


def words(s):
    s = re.sub(r'[^a-z0-9]+', ' ', html.unescape(s or '').lower())
    return [w for w in s.split() if len(w) > 2 and w not in STOP]


def og_image(page, base):
    for pat in [r'<meta[^>]+property=["\']og:image(?::secure_url)?["\'][^>]+content=["\']([^"\']+)', r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
                r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)']:
        m = re.search(pat, page, re.I)
        if m:
            u = urllib.parse.urljoin(base, html.unescape(m.group(1).strip()))
            return u if u.startswith('https://') else None
    return None


def venue_images(site, wanted):
    """wanted: {show_id: (title, [artists])} → {show_id: {'image', 'link'}} for shows found on the venue's site."""
    if not site: return {}
    root = site if site.startswith('http') else 'https://' + site
    root = root.rstrip('/') + '/'
    host = urllib.parse.urlparse(root).netloc
    # robots.txt, read with a time limit (the standard reader can hang). Missing or unreadable means allowed.
    robots = urllib.robotparser.RobotFileParser()
    try:
        req = urllib.request.Request(urllib.parse.urljoin(root, '/robots.txt'), headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=10) as res:
            robots.parse(res.read(200_000).decode('utf-8', 'replace').splitlines())
    except urllib.error.HTTPError as e:
        robots.disallow_all = e.code in (401, 403)
    except Exception:
        pass
    allowed = lambda u: robots.can_fetch(UA, u) if (robots.last_checked or robots.disallow_all) else True
    anchors, home_image, misses = {}, None, 0
    for path in LISTING_PATHS:
        # Stop once a couple of pages are missing (the site uses other paths) or all shows are linked.
        if misses >= 3 or (anchors and all(set(words(t)) & set().union(*anchors.values()) for t, _ in wanted.values())): break
        url = urllib.parse.urljoin(root, path)
        if not allowed(url): continue
        try: page, final = fetch_text(url)
        except Exception:
            misses += 1
            if path == '': return {}  # The site itself is down or blocks us.
            continue
        if path == '': home_image = og_image(page, final)
        for href, text in re.findall(r'<a[^>]+href=["\']([^"\'#]+)["\'][^>]*>(.*?)</a>', page, re.I | re.S):
            u = urllib.parse.urljoin(final, html.unescape(href))
            if urllib.parse.urlparse(u).netloc.replace('www.', '') != host.replace('www.', ''): continue
            anchors.setdefault(u, set()).update(words(re.sub('<[^>]+>', ' ', text)) + words(urllib.parse.urlparse(u).path))
        time.sleep(1)
    # Only show pages: not news posts or artist profiles, which picture something else.
    anchors = {u: ws for u, ws in anchors.items() if not re.search(r'/(news|press|artists?|blog|journal|shop|store)/', urllib.parse.urlparse(u).path, re.I)}
    found, used = {}, set()
    for sid, (title, artists) in wanted.items():
        tw = set(words(title))
        names = [words(a) for a in artists if a]
        best, best_score = None, 0
        for u, ws in anchors.items():
            title_hits = len(tw & ws)
            artist_hit = any(n and set(n[-1:]) <= ws for n in names)
            # A real match: most of the title, or the artist plus part of the title.
            need = min(len(tw), 3)
            score = (title_hits >= need and need > 0) * 2 + (artist_hit and title_hits >= 1) * 2 + artist_hit + title_hits * 0.1
            if score >= 2 and score > best_score: best, best_score = u, score
        # Two shows matching the same page means neither match is certain.
        if not best or best in used or not allowed(best): continue
        used.add(best)
        try:
            page, final = fetch_text(best)
            img = og_image(page, final)
        except Exception:
            continue
        time.sleep(1)
        if img and img != home_image and not re.search(r'logo|favicon|default|placeholder|share[-_]?image', img, re.I):
            found[sid] = {'image': img, 'link': final}
    return found


def add_images(venues, artworks, shows, websites):
    try: cache = json.load(open(CACHE))
    except Exception: cache = {}
    today = time.strftime('%Y-%m-%d')
    art = {a['id']: a for a in artworks}
    todo = {}
    for s in shows:
        hit = cache.get(s['id'])
        # Found before: reuse. Missed: try again after two weeks (galleries post show pages late).
        if hit and (hit.get('image') or hit.get('checked', '') > time.strftime('%Y-%m-%d', time.gmtime(time.time() - 14 * 86400))): continue
        artists = [art[a]['artist'] for a in s['artworkIds'] if art.get(a) and art[a]['artist'] != 'Group exhibition']
        todo.setdefault(s['venueId'], {})[s['id']] = (s['title'], artists)
    print(flush=True)
    print(f'looking up gallery images for {sum(map(len, todo.values()))} shows at {len(todo)} venues')
    done = [0]
    def one(vid):
        try: found = venue_images(websites.get(vid), todo[vid])
        except Exception as e: found = {}; print(f'  {vid}: {e}', flush=True)
        done[0] += 1
        if done[0] % 25 == 0: print(f'  {done[0]}/{len(todo)} venues checked', flush=True)
        return found
    with ThreadPoolExecutor(12) as pool:
        results = dict(zip(todo, pool.map(one, todo)))
    for vid, wanted in todo.items():
        for sid in wanted:
            cache[sid] = {**results[vid][sid], 'checked': today} if sid in results[vid] else {'checked': today}
    live = {s['id'] for s in shows}
    cache = {k: v for k, v in sorted(cache.items()) if k in live}
    json.dump(cache, open(CACHE, 'w'), indent=1)
    for s in shows:
        if cache.get(s['id'], {}).get('image'):
            s['image'], s['imageLink'] = cache[s['id']]['image'], cache[s['id']]['link']
    print(f"gallery images: {sum(1 for s in shows if s.get('image'))} of {len(shows)} shows")


if __name__ == '__main__':
    venues, artworks, shows, websites = build(*pull())
    if '--no-images' not in sys.argv:
        add_images(venues, artworks, shows, websites)
    write(venues, artworks, shows)
    if '--no-images' not in sys.argv:
        import subprocess
        from pathlib import Path
        scanner = Path(__file__).resolve().parents[1] / 'scanner'
        if json.loads((scanner / 'gallery_permissions.json').read_text()):
            subprocess.run([sys.executable, str(scanner / 'gallery_shows.py')], check=True)
