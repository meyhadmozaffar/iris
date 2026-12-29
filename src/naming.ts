import { NAME_ARTWORKS } from './config';
import type { UserPhoto } from './data/types';
import { nameArtwork, type NamedArtwork, type ShowHints } from './firebase/nameArtwork';
import { nameInOrder, type ScanAnswer } from './nameOrder';
import { scannerEnabled, sendPhoto } from './scanner';

/** Whether Iris can name the art in a photo at all, and whether that may involve Claude. */
export const USES_CLAUDE = NAME_ARTWORKS;
export const CAN_NAME = scannerEnabled || USES_CLAUDE;

/** Said when asking for permission and in Settings. */
export const WHERE_PHOTOS_GO = scannerEnabled && USES_CLAUDE
  ? 'A small copy of each photo you add to a visit, and the show it’s from, go to Iris’s own scanner first. If the scanner isn’t sure, they go to Claude, an AI service made by Anthropic.'
  : scannerEnabled ? 'A small copy of each photo you add to a visit, and the show it’s from, go to Iris’s own scanner.'
    : 'A small copy of each photo you add to a visit, and the show’s details, go to Claude, an AI service made by Anthropic.';

const SCAN_TIMEOUT = 20_000;

async function scan(photo: UserPhoto, exhibition: string | undefined): Promise<ScanAnswer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SCAN_TIMEOUT);
  try {
    const answer: ScanAnswer = await sendPhoto(photo, controller.signal, { exhibition });
    if (!Array.isArray(answer?.matches) || !answer.matches.every((m) => typeof m?.title === 'string' && typeof m.artistDisplayName === 'string')) throw new Error('Unexpected scanner answer');
    return { matches: answer.matches, sure: answer.sure === true, artist: typeof answer.artist === 'string' ? answer.artist : null };
  } finally {
    clearTimeout(timer);
  }
}

export function nameIt(photo: UserPhoto, exhibition: string | undefined, show: ShowHints | undefined): Promise<NamedArtwork> {
  return nameInOrder(
    scannerEnabled ? () => scan(photo, exhibition) : undefined,
    USES_CLAUDE ? () => nameArtwork(photo, show) : undefined,
  );
}
