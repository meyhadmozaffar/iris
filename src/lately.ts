import { MOVEMENTS } from './data/movements.ts';
import { type AutoKind, type Favorite, plain } from './favorites.ts';

/** One visit, reduced to what the counts below need. */
export interface Visit {
  id: string;
  /** When they went, in ms. */
  at: number;
  venue: string;
  city: string;
  works: { title: string; artist: string }[];
  /** Friends who went along. */
  withIds: string[];
}

/** Something behind a number: a visit, or one work logged on it (its place in the visit's works). */
export interface Behind {
  visitId: string;
  work?: number;
}

export interface Top {
  name: string;
  count: number;
}

export type Tops = Partial<Record<AutoKind, Top>>;

const NOT_AN_ARTIST = /^(unknown|group (exhibition|show)|various|untitled|anonymous)/i;
export const isArtist = (name: string) => !!name.trim() && !NOT_AN_ARTIST.test(name.trim());

/** "Brancusi" and "Constantin Brâncuși" are the same artist. */
export const sameArtist = (a: string, b: string) => {
  const [x, y] = [plain(a), plain(b)];
  return x === y || x.endsWith(` ${y}`) || y.endsWith(` ${x}`);
};

/** The movement an artist belongs to, by full name or a last name that can only mean one movement. */
export function movementOf(artist: string) {
  const name = plain(artist);
  if (!name) return undefined;
  const exact = MOVEMENTS.find((m) => m.artists.some((a) => plain(a) === name));
  if (exact) return exact;
  const byLastName = MOVEMENTS.filter((m) => m.artists.some((a) => plain(a).endsWith(` ${name}`)));
  return byLastName.length === 1 ? byLastName[0] : undefined;
}

/** Counts names, newest first so a tie goes to the more recent one. */
function top(names: string[], same: (a: string, b: string) => boolean = (a, b) => plain(a) === plain(b)): Top | undefined {
  const found: Top[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    const known = found.find((f) => same(f.name, name));
    if (!known) found.push({ name, count: 1 });
    else {
      known.count++;
      // Keep the fuller name.
      if (name.length > known.name.length && plain(name) !== plain(known.name)) known.name = name;
    }
  }
  return found.reduce<Top | undefined>((best, f) => (!best || f.count > best.count ? f : best), undefined);
}

const newestFirst = (visits: Visit[]) => [...visits].sort((a, b) => b.at - a.at);

/** Each work once, however many times it was logged or photographed. Untitled works can't be told apart, so they all count. */
function worksOf(visits: Visit[]) {
  const byTitle = new Map<string, string[]>();
  return newestFirst(visits)
    .flatMap((v) => v.works.map((w, work) => ({ ...w, visitId: v.id, work })))
    .filter((w) => {
      const title = plain(w.title);
      if (!title || title === 'untitled') return true;
      const artists = byTitle.get(title) ?? [];
      if (artists.some((a) => sameArtist(a, w.artist))) return false;
      byTitle.set(title, [...artists, w.artist]);
      return true;
    });
}

/** Their most-logged artist and genre (by works), and most-visited museum and city (by visits). */
export function topsOf(visits: Visit[]): Tops {
  const recent = newestFirst(visits);
  const artists = worksOf(visits).map((w) => w.artist).filter(isArtist);
  return {
    artist: top(artists, sameArtist),
    genre: top(artists.map((a) => movementOf(a)?.genre ?? '')),
    place: top(recent.map((v) => v.venue)),
    city: top(recent.map((v) => v.city)),
  };
}

/** How often a favorite itself has been logged. */
function timesLogged(visits: Visit[], { name }: Favorite, kind: AutoKind) {
  if (kind === 'artist') return worksOf(visits).filter((w) => sameArtist(w.artist, name)).length;
  if (kind === 'genre') return worksOf(visits).filter((w) => plain(movementOf(w.artist)?.genre ?? '') === plain(name)).length;
  return visits.filter((v) => plain(kind === 'place' ? v.venue : v.city) === plain(name)).length;
}

/** An auto poster shows whatever is on top now; a pinned one is left alone. */
export function resolveFavorite(favorite: Favorite, tops: Tops): Favorite {
  const now = favorite.auto ? tops[favorite.kind as AutoKind] : undefined;
  return now ? { ...favorite, name: now.name } : favorite;
}

export const SUGGEST_AT = 3;

export interface Suggestion extends Top {
  kind: AutoKind;
  /** The box it would go in. */
  index: number;
  /** What it would replace, if that box is taken. */
  replaces?: Favorite;
}

export const suggestionKey = (s: { kind: string; name: string }) => `${s.kind}|${plain(s.name)}`;

/**
 * The one suggestion worth making: the most-logged thing that isn't a favorite yet and hasn't been turned down.
 * When they already picked one of that kind, it offers a swap, and only for something they've logged more.
 */
export function suggestFavorite(favorites: Favorite[], visits: Visit[], declined: string[], max: number): Suggestion | undefined {
  const tops = topsOf(visits);
  return (['artist', 'place', 'genre', 'city'] as const)
    .flatMap((kind): Suggestion[] => {
      const best = tops[kind];
      if (!best || best.count < SUGGEST_AT || declined.includes(suggestionKey({ kind, name: best.name }))) return [];
      const ofKind = favorites.filter((f) => f.kind === kind);
      const has = (f: Favorite) => (kind === 'artist' ? sameArtist(f.name, best.name) : plain(f.name) === plain(best.name));
      // Never guess between several of the same kind.
      if (ofKind.length > 1 || ofKind.some((f) => f.auto || has(f))) return [];
      if (!ofKind.length) return favorites.length < max ? [{ kind, ...best, index: favorites.length }] : [];
      const [replaces] = ofKind;
      return best.count > timesLogged(visits, replaces, kind) ? [{ kind, ...best, index: favorites.indexOf(replaces), replaces }] : [];
    })
    .sort((a, b) => b.count - a.count)[0];
}

const DAY = 864e5;
export const LATELY_DAYS = 90;
export const lately = (visits: Visit[], now: number) => visits.filter((v) => v.at > now - LATELY_DAYS * DAY && v.at <= now + DAY);

export interface Fact {
  icon: 'color-palette-outline' | 'people-outline' | 'sunny-outline' | 'flame-outline' | 'map-outline' | 'telescope-outline';
  text: string;
  detail: string;
  /** The works or visits it's based on, newest first. */
  behind: Behind[];
}

const asWorks = (works: ReturnType<typeof worksOf>): Behind[] => works.map(({ visitId, work }) => ({ visitId, work }));
const asVisits = (visits: Visit[]): Behind[] => newestFirst(visits).map((v) => ({ visitId: v.id }));
const weekday = (at: number) => new Date(at).toLocaleDateString('en-US', { weekday: 'long' });

/** What's behind one of the Lately cards. */
export function behindCard(visits: Visit[], kind: 'artist' | 'place' | 'genre' | 'day', name: string): Behind[] {
  if (kind === 'artist') return asWorks(worksOf(visits).filter((w) => sameArtist(w.artist, name)));
  if (kind === 'genre') return asWorks(worksOf(visits).filter((w) => movementOf(w.artist)?.genre === name));
  return asVisits(visits.filter((v) => (kind === 'day' ? weekday(v.at) === name : plain(v.venue) === plain(name))));
}

/** The Lately card for the kind of art they've been seeing, or their usual day for it when there isn't enough to say what kind. */
export function artHabit(visits: Visit[]): { kind: 'art' | 'day'; name: string; count: number } | undefined {
  const { genre } = topsOf(visits);
  if (genre && genre.count >= 3) return { kind: 'art', ...genre };
  // One museum day is one day, however many shows were logged on it.
  const days = [...new Map(newestFirst(visits).map((v) => [new Date(v.at).toDateString(), v.at])).values()].map(weekday);
  const day = top(days);
  const tied = !!day && days.some((d) => d !== day.name && days.filter((x) => x === d).length === day.count);
  if (day && day.count >= 2 && !tied) return { kind: 'day', ...day };
  return genre && { kind: 'art', ...genre };
}

/** Fun facts from the last three months, each shown only once there's enough behind it. */
export function funFacts(all: Visit[], now: number, nameOf: (userId: string) => string | undefined, whose = 'your'): Fact[] {
  const visits = lately(all, now);
  const facts: Fact[] = [];
  const works = worksOf(visits).filter((w) => isArtist(w.artist));
  const artists = works.map((w) => w.artist);

  const phase = top(artists.map((a) => movementOf(a)?.phase ?? ''));
  if (phase && phase.count >= 3) facts.push({ icon: 'color-palette-outline', text: `In ${whose} ${phase.name} phase`, detail: `${phase.count} works`, behind: asWorks(works.filter((w) => movementOf(w.artist)?.phase === phase.name)) });

  const buddy = top(newestFirst(visits).flatMap((v) => [...new Set(v.withIds)]).filter((id) => nameOf(id)), (a, b) => a === b);
  if (buddy && buddy.count >= 2) facts.push({ icon: 'people-outline', text: `Art buddy: ${nameOf(buddy.name)}`, detail: `${buddy.count} visits together`, behind: asVisits(visits.filter((v) => v.withIds.includes(buddy.name))) });

  const dayKey = (at: number) => new Date(at).toDateString();
  // One museum day is one day, however many shows were logged on it.
  const days = [...new Map(newestFirst(visits).map((v) => [dayKey(v.at), v.at])).values()];
  const favorite = top(days.map(weekday));
  const tied = favorite && days.map(weekday).filter((d) => d !== favorite.name).some((d, _, rest) => rest.filter((x) => x === d).length === favorite.count);
  if (favorite && favorite.count >= 3 && !tied) facts.push({ icon: 'sunny-outline', text: `Favorite art day: ${favorite.name}`, detail: `${favorite.count} ${favorite.name}s`, behind: asVisits(visits.filter((v) => weekday(v.at) === favorite.name)) });

  const big = days.map((at) => ({ at, works: worksOf(visits.filter((v) => dayKey(v.at) === dayKey(at))).length })).reduce((a, b) => (b.works > a.works ? b : a), { at: 0, works: 0 });
  if (big.works >= 4) facts.push({ icon: 'flame-outline', text: `Biggest art day: ${new Date(big.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`, detail: `${big.works} works`, behind: asWorks(worksOf(visits.filter((v) => dayKey(v.at) === dayKey(big.at)))) });

  // The latest visit to each place.
  const venues = newestFirst(visits).filter((v, i, list) => plain(v.venue) && list.findIndex((x) => plain(x.venue) === plain(v.venue)) === i);
  if (venues.length >= 3) facts.push({ icon: 'map-outline', text: 'On a gallery hop', detail: `${venues.length} different places`, behind: asVisits(venues) });

  // Only means something once there's a time before to compare with.
  const older = all.filter((v) => !visits.includes(v)).flatMap((v) => v.works.map((w) => w.artist)).filter(isArtist);
  const fresh: typeof works = [];
  for (const w of works) if (![...older, ...fresh.map((f) => f.artist)].some((b) => sameArtist(w.artist, b))) fresh.push(w);
  if (older.length && fresh.length >= 3) facts.push({ icon: 'telescope-outline', text: 'Meeting new artists', detail: `${fresh.length} first-timers`, behind: asWorks(fresh) });

  return facts;
}
