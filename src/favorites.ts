/** The four favorites on a profile, each from a category the person picks. */
export type FavoriteKind = 'artist' | 'genre' | 'place' | 'painting' | 'city';

export interface Favorite {
  kind: FavoriteKind;
  name: string;
  /** A painting's artist. */
  by?: string;
}

export const MAX_FAVORITES = 4;
const NAME_LIMIT = 100;

export const FAVORITE_KINDS: { key: FavoriteKind; label: string; icon: 'person' | 'color-palette' | 'business' | 'image' | 'location'; ask: string }[] = [
  { key: 'artist', label: 'Artist', icon: 'person', ask: 'Search or type an artist' },
  { key: 'genre', label: 'Genre', icon: 'color-palette', ask: 'Search or type a genre' },
  { key: 'place', label: 'Museum or gallery', icon: 'business', ask: 'Search or type a museum or gallery' },
  { key: 'painting', label: 'Painting', icon: 'image', ask: 'Search or type a painting' },
  { key: 'city', label: 'City', icon: 'location', ask: 'Search or type a city' },
];

export const GENRES = [
  'Abstract Expressionism', 'Abstraction', 'Ancient art', 'Art Deco', 'Art Nouveau', 'Baroque', 'Bauhaus', 'Calligraphy', 'Color Field', 'Conceptual art', 'Contemporary', 'Cubism', 'Dada',
  'Digital art', 'Expressionism', 'Fashion', 'Fauvism', 'Feminist art', 'Film and video', 'Folk art', 'Harlem Renaissance', 'Impressionism', 'Installation', 'Islamic art', 'Landscapes',
  'Minimalism', 'Miniature painting', 'Modernism', 'Neoclassicism', 'Performance', 'Photography', 'Pop art', 'Portraits', 'Post-Impressionism', 'Printmaking', 'Realism', 'Renaissance',
  'Romanticism', 'Sculpture', 'Still life', 'Street art', 'Surrealism', 'Symbolism', 'Textiles', 'Ukiyo-e',
];

/** Text as it's compared: no capitals, accents or extra spaces. */
export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export const sameFavorite = (a: Favorite, b: Favorite) => a.kind === b.kind && plain(a.name) === plain(b.name) && plain(a.by ?? '') === plain(b.by ?? '');

/** Only well-formed favorites, at most four. Members write their own profiles, so what's stored can't be trusted. */
export function cleanFavorites(value: unknown): Favorite[] {
  if (!Array.isArray(value)) return [];
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, NAME_LIMIT) : '');
  return value
    .filter((f) => f && typeof f === 'object' && FAVORITE_KINDS.some((k) => k.key === f.kind) && text(f.name))
    .map((f) => ({ kind: f.kind, name: text(f.name), ...(text(f.by) && { by: text(f.by) }) }))
    .slice(0, MAX_FAVORITES);
}

/** The list with one box filled, changed or (without `next`) emptied. The same favorite is never listed twice. */
export function withFavorite(list: Favorite[], index: number, next?: Favorite): Favorite[] {
  if (!next) return list.filter((_, i) => i !== index);
  const at = Math.min(index, list.length);
  const changed = [...list];
  changed[at] = next;
  return cleanFavorites(changed.filter((f, i) => i === at || !sameFavorite(f, next)));
}

/** Choices matching what was typed: those starting with it first, then those containing every word. */
export function searchChoices(choices: Favorite[], typed: string, limit = 40): Favorite[] {
  const q = plain(typed);
  if (!q) return choices.slice(0, limit);
  const words = q.split(' ');
  const hits = choices.map((c) => ({ c, name: plain(c.name), all: plain(`${c.name} ${c.by ?? ''}`) })).filter(({ all }) => words.every((w) => all.includes(w)));
  return [...hits.filter((h) => h.name.startsWith(q)), ...hits.filter((h) => !h.name.startsWith(q))].slice(0, limit).map((h) => h.c);
}
