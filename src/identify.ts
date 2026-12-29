import { artworkById, exhibitionById } from './store';

/** Checklist hints only. Visual identification runs separately after a visitor opts in. */
export function suggestArtwork(exhibitionId: string | undefined, alreadyNamed: string[]): { artworkTitle: string; artistName: string } {
  const e = exhibitionId ? exhibitionById[exhibitionId] : undefined;
  if (!e) return { artworkTitle: '', artistName: '' };
  const works = e.artworkIds.map((id) => artworkById[id]).filter(Boolean);
  if (!works.length) return { artworkTitle: '', artistName: '' };
  const next = works.find((w) => !alreadyNamed.includes(w.title)) ?? works[alreadyNamed.length % works.length];
  // User-added shows, and shows whose checklist isn't in Iris yet, only have stand-in works: suggest the artist, leave the title blank.
  return { artworkTitle: e.userAdded || next.standIn ? '' : next.title, artistName: next.artist === 'Unknown artist' ? '' : next.artist };
}
