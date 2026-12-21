import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { useToast } from '../components/Toast';
import { PostPhoto } from '../data/types';
import { loadRecord, saveRecord } from '../storage';

const KEY = 'logDraft';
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
export function useLogDraft(enabled: boolean, restore: (value: LogDraft) => void) {
  const onRestore = useEffectEvent(restore);
  const toast = useToast();
  const reported = useRef(false);
  const report = useCallback(() => {
    // Say it once; a broken store would otherwise toast on every keystroke or search.
    if (reported.current) return;
    reported.current = true;
    toast({ message: 'Could not access local draft.' });
  }, [toast]);
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useLayoutEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    loadRecord(KEY).then((raw) => {
      if (!active) return;
      loaded.current = true;
      if (raw) onRestore(raw);
    }).catch(report);
    return () => {
      active = false;
      loaded.current = false;
    };
  }, [enabled, report]);

  const pending = useRef<(() => Promise<void>) | undefined>(undefined);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const write = pending.current;
    pending.current = undefined;
    await write?.();
  }, []);

  const save = useCallback(
    (draft: Omit<LogDraft, 'savedAt'>) => {
      if (!enabled || !loaded.current) return;
      clearTimeout(timer.current);
      pending.current = async () => {
        if (!hasContent(draft)) {
          await saveRecord(KEY, null).catch(report);
          return;
        }
        // Web photo URLs are temporary blob: links that don't survive a reload, so drafts skip them there.
        const photos = Platform.OS === 'web' ? [] : draft.photos;
        await saveRecord(KEY, { ...draft, photos, savedAt: new Date().toISOString() }).catch(report);
      };
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [enabled, report, flush],
  );

  const clear = useCallback(() => {
    pending.current = undefined;
    clearTimeout(timer.current);
    saveRecord(KEY, null).catch(report);
  }, [report]);

  return { save, clear, flush };
}
