import type { ShowHints } from './firebase/nameArtwork';
import { artworkById, exhibitionById, venueById } from './store';

/**
 * Fills in names without looking at the photo, for people who don't have Iris name their photos:
 * walks the show's listed works, skipping ones already matched to another photo.
 */
export function suggestArtwork(exhibitionId: string | undefined, alreadyNamed: string[]): { artworkTitle: string; artistName: string } {
  const e = exhibitionId ? exhibitionById[exhibitionId] : undefined;
  if (!e) return { artworkTitle: '', artistName: '' };
  const works = e.artworkIds.map((id) => artworkById[id]).filter(Boolean);
  if (!works.length) return { artworkTitle: '', artistName: '' };
  const next = works.find((w) => !alreadyNamed.includes(w.title)) ?? works[alreadyNamed.length % works.length];
  // User-added shows, and shows whose checklist isn't in Iris yet, only have stand-in works: suggest the artist, leave the title blank.
  return { artworkTitle: e.userAdded || next.standIn ? '' : next.title, artistName: next.artist === 'Unknown artist' ? '' : next.artist };
}

/** What Iris knows about a show, to help name a photo taken there (useArtworkNaming). */
export function showHints(exhibitionId: string | undefined): ShowHints | undefined {
  const e = exhibitionId ? exhibitionById[exhibitionId] : undefined;
  if (!e) return undefined;
  const works = e.artworkIds.map((id) => artworkById[id]).filter((w) => w && w.artist !== 'Unknown artist');
  return { title: e.title, venue: venueById[e.venueId]?.name ?? '', works: works.map((w) => ({ title: e.userAdded || w.standIn ? '' : w.title, artist: w.artist })) };
}
