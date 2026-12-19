import type { Ionicons } from '@expo/vector-icons';

import { artworks, exhibitions } from './data/seed';
import { Exhibition, Post, User } from './data/types';
import { artworkById, engagement, exhibitionById, isClosingSoon, venueById } from './store';

export type SearchKind = 'query' | 'show' | 'user' | 'artist' | 'tag';

/** Anything the dropdown can offer, and what a recent search remembers. */
export interface SearchTarget {
  kind: SearchKind;
  label: string;
  /** Exhibition or user id for 'show' / 'user'. */
  id?: string;
  /** Secondary line, e.g. venue or handle. */
  detail?: string;
  /** For "For you" rows: why it's suggested. */
  reason?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

// Catalog objects are immutable. A reset can release their index entries too.
const indexed = new WeakMap<Exhibition, string>();

/** Text a show matches against: title, venue, city, tags, artists and artwork titles. */
export function showHaystack(exhibitionId: string) {
  const e = exhibitionById[exhibitionId];
  const cached = indexed.get(e);
  if (cached !== undefined) return cached;
  const v = venueById[e.venueId];
  const text = [e.title, v.name, v.city, ...e.tags, ...e.artworkIds.flatMap((a) => [artworkById[a].artist, artworkById[a].title])].join(' ').toLowerCase();
  indexed.set(e, text);
  return text;
}

const facets = new WeakMap<Exhibition[], { allTags: string[]; allArtists: string[] }>();

/** Live suggestions while typing, grouped the way the dropdown shows them. */
export function suggest(query: string, catalog: Exhibition[], people: User[] = [], me = '') {
  const q = query.trim().toLowerCase();
  if (!q) return { shows: [], artists: [], tags: [], people: [] };
  const hit = (s: string) => s.toLowerCase().includes(q);
  let options = facets.get(catalog);
  if (!options) {
    options = {
      allTags: [...new Set(catalog.flatMap((e) => e.tags))],
      allArtists: [...new Set(artworks.map((a) => a.artist))],
    };
    facets.set(catalog, options);
  }
  const { allTags, allArtists } = options;
  return {
    shows: catalog
      .filter((e) => showHaystack(e.id).includes(q))
      .slice(0, 4)
      .map((e): SearchTarget => ({ kind: 'show', id: e.id, label: e.title, detail: `${venueById[e.venueId].name} · ${venueById[e.venueId].city}` })),
    artists: allArtists.filter(hit).slice(0, 3).map((a): SearchTarget => ({ kind: 'artist', label: a })),
    tags: allTags.filter(hit).slice(0, 3).map((t): SearchTarget => ({ kind: 'tag', label: t })),
    people: people
      .filter((u) => u.id !== me && (hit(u.name) || hit(u.handle)))
      .slice(0, 3)
      .map((u): SearchTarget => ({ kind: 'user', id: u.id, label: u.name, detail: `@${u.handle}` })),
  };
}

/** "For you": your most-loved artist and tag, then what's trending and what's closing. */
export function forYou(posts: Post[], me = ''): SearchTarget[] {
  const liked = posts.filter((p) => p.userId === me && p.status === 'seen');
  const tally = (keys: string[]) => {
    const n: Record<string, number> = Object.create(null);
    keys.forEach((k) => (n[k] = (n[k] ?? 0) + 1));
    return Object.entries(n)
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k);
  };
  const topArtists = tally(liked.map((p) => artworkById[p.artworkId].artist)).slice(0, 2);
  const topTags = tally(liked.flatMap((p) => p.tags)).slice(0, 1);

  const score: Record<string, number> = {};
  posts.forEach((p) => (score[p.exhibitionId] = (score[p.exhibitionId] ?? 0) + engagement(p)));
  const trending = exhibitions.filter((e) => score[e.id]).sort((a, b) => score[b.id] - score[a.id])[0];
  const closing = exhibitions.filter(isClosingSoon).sort((a, b) => a.closes!.localeCompare(b.closes!))[0];

  const out: SearchTarget[] = [
    ...topArtists.map((a): SearchTarget => ({ kind: 'artist', label: a, reason: 'Because you loved their work', icon: 'heart' })),
    ...topTags.map((t): SearchTarget => ({ kind: 'tag', label: t, reason: 'A tag you use often', icon: 'pricetag' })),
  ];
  if (trending) out.push({ kind: 'show', id: trending.id, label: trending.title, reason: 'Trending this week', icon: 'flame' });
  if (closing && closing.id !== trending?.id) out.push({ kind: 'show', id: closing.id, label: closing.title, reason: 'Closing soon', icon: 'hourglass' });
  return out;
}
