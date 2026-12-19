import { artworkById, exhibitionById } from './store';

/**
 * Suggests which artwork a new photo shows. For now this walks the show's listed works, skipping
 * ones already matched to another photo; swap in an image-recognition service here later.
 */
export function suggestArtwork(exhibitionId: string | undefined, alreadyNamed: string[]): { artworkTitle: string; artistName: string } {
  const e = exhibitionId ? exhibitionById[exhibitionId] : undefined;
  if (!e) return { artworkTitle: '', artistName: '' };
  const works = e.artworkIds.map((id) => artworkById[id]);
  const next = works.find((w) => !alreadyNamed.includes(w.title)) ?? works[alreadyNamed.length % works.length];
  // User-added shows, and shows whose checklist isn't in Iris yet, only have stand-in works: suggest the artist, leave the title blank.
  return { artworkTitle: e.userAdded || next.standIn ? '' : next.title, artistName: next.artist === 'Unknown artist' ? '' : next.artist };
}
