import { Exhibition, Post } from './data/types';
import { artworkById, distanceKm, isClosed, venueById } from './store';

/** Shows within this radius count as "near you". */
export const NEARBY_KM = 40;

export interface FeaturedItem {
  exhibition: Exhibition;
  km: number;
  nearby: boolean;
  /** Not within NEARBY_KM, but among the closest shows we have. */
  closest?: boolean;
  /** Why it matches the user's taste, e.g. "Because you loved Vincent van Gogh". */
  because?: string;
}

/**
 * Mixes shows close to the user with shows that match what they've liked,
 * skipping anything they've already logged as seen.
 */
export function buildFeatured(exhibitions: Exhibition[], posts: Post[], at: { lat: number; lng: number }, limit = 8, me = ''): FeaturedItem[] {
  // Every visit counts toward taste; a loved one (the heart) counts double.
  const mine = posts.filter((p) => p.userId === me && p.status === 'seen');
  const seen = new Set(mine.map((p) => p.exhibitionId));

  const artistWeight: Record<string, { w: number; loved: boolean }> = Object.create(null);
  const tagWeight: Record<string, number> = Object.create(null);
  for (const p of mine) {
    const w = p.verdict === 'loved' ? 2 : 1;
    const artist = artworkById[p.artworkId].artist;
    artistWeight[artist] = { w: (artistWeight[artist]?.w ?? 0) + w, loved: artistWeight[artist]?.loved || p.verdict === 'loved' };
    for (const t of p.tags) tagWeight[t] = (tagWeight[t] ?? 0) + w;
  }

  const scored = exhibitions
    .filter((e) => !seen.has(e.id) && !isClosed(e) && venueById[e.venueId].lat != null && venueById[e.venueId].lng != null)
    .map((e) => {
      const km = distanceKm(at, venueById[e.venueId]);
      const artists = [...new Set(e.artworkIds.map((a) => artworkById[a].artist))];
      const topArtist = artists.filter((a) => artistWeight[a]).sort((a, b) => artistWeight[b].w - artistWeight[a].w)[0];
      const topTag = e.tags.filter((t) => tagWeight[t]).sort((a, b) => tagWeight[b] - tagWeight[a])[0];
      const score = artists.reduce((s, a) => s + (artistWeight[a]?.w ?? 0) * 3, 0) + e.tags.reduce((s, t) => s + (tagWeight[t] ?? 0), 0);
      const because = topArtist
        ? `Because you ${artistWeight[topArtist].loved ? 'loved' : 'saw'} ${topArtist}`
        : topTag
          ? `Because you like #${topTag}`
          : undefined;
      return { exhibition: e, km, nearby: km <= NEARBY_KM, because, score };
    });

  let near = scored.filter((s) => s.nearby).sort((a, b) => a.km - b.km);
  // Nothing within range (e.g. the user is traveling): still surface the closest couple.
  const fallback = near.length === 0;
  if (fallback) near = [...scored].sort((a, b) => a.km - b.km).slice(0, 2);
  const closestIds = new Set(fallback ? near.map((s) => s.exhibition.id) : []);
  const taste = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);

  const out: FeaturedItem[] = [];
  const used = new Set<string>();
  for (let i = 0; out.length < limit && (i < near.length || i < taste.length); i++) {
    for (const s of [near[i], taste[i]]) {
      if (s && !used.has(s.exhibition.id) && out.length < limit) {
        used.add(s.exhibition.id);
        out.push({ exhibition: s.exhibition, km: s.km, nearby: s.nearby, closest: closestIds.has(s.exhibition.id), because: s.because });
      }
    }
  }
  return out;
}

export function formatDistance(km: number) {
  const mi = km * 0.621371;
  if (mi < 0.1) return 'Under 0.1 mi';
  if (mi < 10) return `${mi.toFixed(1)} mi`;
  return `${Math.round(mi).toLocaleString()} mi`;
}
