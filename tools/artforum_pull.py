"""Pulls current gallery and museum shows for New York, Los Angeles and San Francisco from
Artforum's Artguide (artguide.artforum.com) and writes src/data/artforum.ts.

Only facts are kept: show title, venue, address, map position, dates, artists and neighbourhood.
Press-release text and images are not copied; each show links back to its Artguide page.

    python3 tools/artforum_pull.py          # fetch and rewrite src/data/artforum.ts
"""
import hashlib, html, json, os, re, time, urllib.request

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
    return cards, meta


def split_artists(s):
    s = clean(s)
    if not s: return []
    parts = re.split(r',\s*|\s+and\s+|\s*[&/]\s*', s)
    return [p.strip() for p in parts if p.strip() and len(p.strip()) < 60]


def build(cards, meta):
    venues, artworks, shows = {}, [], []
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
    return list(venues.values()), artworks, shows


def write(venues, artworks, shows):
    dump = lambda rows: '\n'.join('  ' + json.dumps(r, ensure_ascii=False) + ',' for r in rows)
    ts = f"""// Generated by tools/artforum_pull.py from Artforum's Artguide on {time.strftime('%Y-%m-%d')}. Do not edit by hand.
// New York, Los Angeles and San Francisco gallery and museum shows. Facts only; each show links to its Artguide page.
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


if __name__ == '__main__':
    write(*build(*pull()))
