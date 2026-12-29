import { useCallback, useState } from 'react';

import type { UserPhoto } from '../data/types';
import type { NamedArtwork } from '../firebase/nameArtwork';
import { showHints } from '../identify';
import { nameIt } from '../naming';
import { DailyLimitError } from '../scanner';

export type NamingStatus = 'looking' | 'unsure' | 'failed' | 'limit' | 'done' | NamedArtwork;

/** A few photos at a time, so adding ten doesn't send them all at once. */
const AT_ONCE = 3;
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(task: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) await new Promise<void>((go) => waiting.push(go));
  else running++;
  try {
    return await task();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

/** Looks up photos and keeps what was found for each, by the photo's key. It never fills in a name itself. */
export function useArtworkNaming(exhibitionId: string | undefined) {
  const [status, setStatus] = useState<Record<string, NamingStatus>>({});
  const mark = useCallback((key: string, s: NamingStatus) => setStatus((all) => ({ ...all, [key]: s })), []);
  const look = useCallback((key: string, photo: UserPhoto) => {
    mark(key, 'looking');
    inTurn(() => nameIt(photo, exhibitionId, showHints(exhibitionId))).then(
      (found) => mark(key, found.artworkTitle || found.artistName ? found : 'unsure'),
      (error) => mark(key, error instanceof DailyLimitError || error?.code === 'functions/resource-exhausted' ? 'limit' : 'failed'),
    );
  }, [exhibitionId, mark]);
  return { status, look, finish: useCallback((key: string) => mark(key, 'done'), [mark]) };
}
