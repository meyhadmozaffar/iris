interface Work { title: string; artistDisplayName: string; objectDate?: string }

/** What the Iris scanner answered for a photo (scanner/server.py). */
export interface ScanAnswer {
  matches: Work[];
  /** The photo lines up with the first match's picture, so it is the same work. */
  sure?: boolean;
  /** No match, but one clear favourite, or a few similar works by one artist. Only to ask about. */
  maybe?: Work[];
  /** No match, but all the most similar works are by this artist. */
  artist?: string | null;
}

export interface Choice { artworkTitle: string; artistName: string; year: string }

export interface Names {
  artworkTitle: string;
  artistName: string;
  sure: boolean;
  /** Works by this artist that look alike, for the person to pick from. */
  choices?: Choice[];
}

function scannerGuess({ matches, sure, maybe = [], artist }: ScanAnswer): Names | undefined {
  const first = matches[0] ?? maybe[0];
  if (!matches.length && maybe.length > 1) {
    return { artworkTitle: '', artistName: first.artistDisplayName, sure: false,
      choices: maybe.map((m) => ({ artworkTitle: m.title, artistName: m.artistDisplayName, year: m.objectDate ?? '' })) };
  }
  if (first) return { artworkTitle: first.title, artistName: first.artistDisplayName, sure: matches.length > 0 && !!sure };
  return artist ? { artworkTitle: '', artistName: artist, sure: false } : undefined;
}

const fold = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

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
      guess = scannerGuess(await scan());
      if (guess?.sure) return guess;
      answered = true;
    } catch (error) {
      problem = error;
    }
  }
  if (claude) {
    try {
      const named = await claude();
      if (named.artworkTitle) return named;
      if (named.artistName) {
        // Claude knows the artist but not the work. If the scanner had a work by the same artist, ask about that.
        const agrees = guess && (guess.artworkTitle || guess.choices) && fold(guess.artistName) === fold(named.artistName);
        return agrees ? guess! : named;
      }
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
