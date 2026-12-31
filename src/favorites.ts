/** The four favorites on a profile, each from a category the person picks. */
export type FavoriteKind = 'artist' | 'genre' | 'place' | 'painting' | 'city' | 'cried' | 'steal' | 'spot';

/** Background colors for a poster: `bg` is the paper, `ink` the name on it, `soft` the smaller text. */
export const POSTER_COLORS = {
  purple: { bg: '#3A1F6E', ink: '#FFFFFF', soft: '#D8CCF7' },
  lavender: { bg: '#C9B8F5', ink: '#1E1433', soft: '#4B2A8C' },
  blue: { bg: '#1F4272', ink: '#FFFFFF', soft: '#C5D9F2' },
  sky: { bg: '#A9D3EA', ink: '#0F2A3D', soft: '#1D4B68' },
  green: { bg: '#2F5540', ink: '#FFFFFF', soft: '#CFE3D5' },
  sage: { bg: '#B9CDA8', ink: '#1B2A14', soft: '#35502A' },
  yellow: { bg: '#F4C430', ink: '#1E1433', soft: '#5A4300' },
  orange: { bg: '#E7A07A', ink: '#2B1408', soft: '#5E2B12' },
  red: { bg: '#A3282F', ink: '#FFFFFF', soft: '#F9D3D0' },
  pink: { bg: '#F2B6C6', ink: '#3B0F1E', soft: '#6E2238' },
  black: { bg: '#1E1433', ink: '#FFFFFF', soft: '#CDBFE6' },
  cream: { bg: '#F8F3E8', ink: '#1E1433', soft: '#5B4E6E' },
} as const;

export type PosterColor = keyof typeof POSTER_COLORS;

/** The color a category starts with. */
export const KIND_COLOR: Record<FavoriteKind, PosterColor> = {
  artist: 'purple',
  genre: 'yellow',
  place: 'green',
  painting: 'black',
  city: 'lavender',
  cried: 'blue',
  steal: 'red',
  spot: 'orange',
};

export interface Favorite {
  kind: FavoriteKind;
  name: string;
  /** A work's artist. */
  by?: string;
  /** Their own picture for the poster. Without one, Iris looks for a fitting picture. */
  photo?: { uri: string; width: number; height: number };
  /** The background they picked. Without one, the category's own color. */
  color?: PosterColor;
  /** Follows what they log most, instead of staying on `name`. */
  auto?: boolean;
}

/** Categories Iris can count, so their posters can update themselves. */
export type AutoKind = 'artist' | 'genre' | 'place' | 'city';
export const canAuto = (kind: FavoriteKind): kind is AutoKind => kind === 'artist' || kind === 'genre' || kind === 'place' || kind === 'city';
export const AUTO_LABEL: Record<AutoKind, string> = { artist: 'Most-logged artist', genre: 'Most-logged genre', place: 'Most-visited museum', city: 'Most-visited city' };

export const MAX_FAVORITES = 4;
const NAME_LIMIT = 100;

/** `chip` is the category when picking, `label` is what the poster says. */
export const FAVORITE_KINDS: { key: FavoriteKind; chip: string; label: string; ask: string }[] = [
  { key: 'artist', chip: 'Artist', label: 'Favorite artist', ask: 'Search or type an artist' },
  { key: 'genre', chip: 'Genre', label: 'Favorite genre', ask: 'Search or type a genre' },
  { key: 'place', chip: 'Museum or gallery', label: 'Favorite museum or gallery', ask: 'Search or type a museum or gallery' },
  { key: 'painting', chip: 'Painting', label: 'Favorite painting', ask: 'Search or type a painting' },
  { key: 'city', chip: 'City', label: 'Favorite city', ask: 'Search or type a city' },
  { key: 'cried', chip: 'Work that made me cry', label: 'Work that made me cry', ask: 'Search or type a work' },
  { key: 'steal', chip: 'Work I’d steal', label: 'Work I’d steal', ask: 'Search or type a work' },
  { key: 'spot', chip: 'Favorite room or spot to sit in', label: 'Favorite room or spot to sit in', ask: 'e.g. The bench by the Water Lilies' },
];

/** Categories that name an artwork. */
export const isWork = (kind: FavoriteKind) => kind === 'painting' || kind === 'cried' || kind === 'steal';

export const GENRES = [
  'Abstract Expressionism', 'Abstraction', 'Ancient art', 'Art Deco', 'Art Nouveau', 'Baroque', 'Bauhaus', 'Calligraphy', 'Color Field', 'Conceptual art', 'Contemporary', 'Cubism', 'Dada',
  'Digital art', 'Expressionism', 'Fashion', 'Fauvism', 'Feminist art', 'Film and video', 'Folk art', 'Harlem Renaissance', 'Impressionism', 'Installation', 'Islamic art', 'Landscapes',
  'Minimalism', 'Miniature painting', 'Modernism', 'Neoclassicism', 'Performance', 'Photography', 'Pop art', 'Portraits', 'Post-Impressionism', 'Printmaking', 'Realism', 'Renaissance',
  'Romanticism', 'Sculpture', 'Still life', 'Street art', 'Surrealism', 'Symbolism', 'Textiles', 'Ukiyo-e',
];

/** Text as it's compared: no capitals, accents or extra spaces. */
export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export const sameFavorite = (a: Favorite, b: Favorite) => a.kind === b.kind && plain(a.name) === plain(b.name) && plain(a.by ?? '') === plain(b.by ?? '');

/** A photo saved through Iris, never a link to somewhere else. */
function savedPhoto(photo: unknown): Favorite['photo'] {
  const p = photo as Favorite['photo'];
  const ok = !!p && typeof p.uri === 'string' && /^(iris-photo:|https:\/\/firebasestorage\.googleapis\.com\/)/.test(p.uri) && p.width > 0 && p.height > 0;
  return ok ? { uri: p.uri, width: Number(p.width), height: Number(p.height) } : undefined;
}

/** Only well-formed favorites, at most four. Members write their own profiles, so what's stored can't be trusted. */
export function cleanFavorites(value: unknown): Favorite[] {
  if (!Array.isArray(value)) return [];
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, NAME_LIMIT) : '');
  return value
    .filter((f) => f && typeof f === 'object' && FAVORITE_KINDS.some((k) => k.key === f.kind) && text(f.name))
    .map((f) => {
      const photo = savedPhoto(f.photo);
      return { kind: f.kind, name: text(f.name), ...(text(f.by) && { by: text(f.by) }), ...(photo && { photo }), ...(typeof f.color === 'string' && Object.hasOwn(POSTER_COLORS, f.color) && { color: f.color }), ...(f.auto === true && canAuto(f.kind) && { auto: true }) };
    })
    .slice(0, MAX_FAVORITES);
}

/** The list with one box filled, changed or (without `next`) emptied. The same favorite is never listed twice. */
export function withFavorite(list: Favorite[], index: number, next?: Favorite): Favorite[] {
  if (!next) return list.filter((_, i) => i !== index);
  const at = Math.min(index, list.length);
  const changed = [...list];
  changed[at] = next;
  return changed.filter((f, i) => i === at || !(f.auto || next.auto ? f.auto && next.auto && f.kind === next.kind : sameFavorite(f, next))).slice(0, MAX_FAVORITES);
}

/** Choices matching what was typed: those starting with it first, then those containing every word. */
export function searchChoices(choices: Favorite[], typed: string, limit = 40): Favorite[] {
  const q = plain(typed);
  if (!q) return choices.slice(0, limit);
  const words = q.split(' ');
  const hits = choices.map((c) => ({ c, name: plain(c.name), all: plain(`${c.name} ${c.by ?? ''}`) })).filter(({ all }) => words.every((w) => all.includes(w)));
  return [...hits.filter((h) => h.name.startsWith(q)), ...hits.filter((h) => !h.name.startsWith(q))].slice(0, limit).map((h) => h.c);
}
