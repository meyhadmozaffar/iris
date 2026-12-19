import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { PostPhoto } from '../data/types';

const KEY = 'iris.logDraft.v1';
const SAVE_DELAY_MS = 600;

export interface LogDraft {
  status: 'seen' | 'want';
  exhibitionId?: string;
  artworkId?: string;
  loved: boolean;
  review: string;
  tags: string[];
  visitedAt: string;
  withUserIds: string[];
  photos?: (PostPhoto & { key: string; suggested: boolean })[];
  showTitle?: string;
  venueName?: string;
  artworkTitle?: string;
  artistName?: string;
  savedAt: string;
}

/** A draft is worth keeping once the user has picked a show or written something. */
const hasContent = (d: Omit<LogDraft, 'savedAt'>) => !!(d.exhibitionId || d.review.trim() || d.showTitle?.trim() || d.photos?.length || d.withUserIds.length);

/**
 * Keeps an unfinished Log a visit form on the device so it's waiting when the user comes back.
 * `restored` is the draft found on launch (once); `save` debounces; `clear` runs after posting.
 */
export function useLogDraft(enabled: boolean) {
  const [restored, setRestored] = useState<LogDraft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setRestored(JSON.parse(raw)))
      .catch(() => {});
    return () => clearTimeout(timer.current);
  }, [enabled]);

  const save = useCallback(
    (draft: Omit<LogDraft, 'savedAt'>) => {
      if (!enabled) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!hasContent(draft)) {
          AsyncStorage.removeItem(KEY).catch(() => {});
          return;
        }
        // Web photo URLs are temporary blob: links that don't survive a reload, so drafts skip them there.
        const photos = Platform.OS === 'web' ? [] : draft.photos;
        AsyncStorage.setItem(KEY, JSON.stringify({ ...draft, photos, savedAt: new Date().toISOString() })).catch(() => {});
      }, SAVE_DELAY_MS);
    },
    [enabled],
  );

  const clear = useCallback(() => {
    clearTimeout(timer.current);
    AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  return { restored, save, clear, dismissRestored: () => setRestored(null) };
}
