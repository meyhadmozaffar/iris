import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';

import { EMULATOR_HOST, USE_EMULATORS } from '../config';
import type { UserPhoto } from '../data/types';
import { app } from './index';
import { photoToName } from './photos';

export interface NamedArtwork {
  artworkTitle: string;
  artistName: string;
  /** Iris recognised it or read its label, rather than thinking it's probably right. */
  sure: boolean;
}

export interface ShowHints {
  title: string;
  venue: string;
  works: { title: string; artist: string }[];
}

const functions = getFunctions(app, 'us-central1');
if (USE_EMULATORS) connectFunctionsEmulator(functions, EMULATOR_HOST, 5001);

const call = httpsCallable<{ image: string; show?: ShowHints }, NamedArtwork>(functions, 'nameArtwork', { timeout: 100_000 });

/** Sends a small copy of the photo to be named (functions/index.js). Both names are empty when it can't tell. */
export async function nameArtwork(photo: UserPhoto, show?: ShowHints): Promise<NamedArtwork> {
  return (await call({ image: await photoToName(photo), show })).data;
}
