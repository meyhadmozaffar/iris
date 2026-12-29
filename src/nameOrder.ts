/** What the Iris scanner answered for a photo (scanner/server.py). */
export interface ScanAnswer {
  matches: { title: string; artistDisplayName: string }[];
  /** The photo lines up with the first match's picture, so it is the same work. */
  sure?: boolean;
  /** No match, but all the most similar works are by this artist. */
  artist?: string | null;
}

export interface Names {
  artworkTitle: string;
  artistName: string;
  sure: boolean;
}

/**
 * The order Iris names a photo in: its own scanner, then Claude, then the scanner's best guess.
 * Leave out whichever isn't in use. Throws when nothing could be asked.
 */
export async function nameInOrder(scan?: () => Promise<ScanAnswer>, claude?: () => Promise<Names>): Promise<Names> {
  let guess: Names | undefined;
  let answered = false;
  let problem: unknown;
  if (scan) {
    try {
      const { matches, sure, artist } = await scan();
      const first = matches[0];
      if (first) guess = { artworkTitle: first.title, artistName: first.artistDisplayName, sure: !!sure };
      else if (artist) guess = { artworkTitle: '', artistName: artist, sure: false };
      if (guess?.sure) return guess;
      answered = true;
    } catch (error) {
      problem = error;
    }
  }
  if (claude) {
    try {
      const named = await claude();
      if (named.artworkTitle || named.artistName) return named;
      answered = true;
    } catch (error) {
      problem = error;
      // "Not sure" from the scanner alone isn't the full answer: let the person try again.
      answered = false;
    }
  }
  if (guess) return guess;
  if (!answered) throw problem ?? new Error('Naming is off');
  return { artworkTitle: '', artistName: '', sure: false };
}
