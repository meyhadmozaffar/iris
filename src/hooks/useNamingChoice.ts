import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { NAME_ARTWORKS } from '../config';
import { loadRecord, saveRecord } from '../storage';

/** Whether photos may be sent to be named: undefined until the person has been asked. */
type Choice = 'yes' | 'no' | undefined;

let choice: Choice;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();
const publish = (next: Choice) => {
  choice = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Forgets the answer, so the next account on this device is asked again. */
export function forgetNamingChoice() {
  publish(undefined);
}

export function useNamingChoice(): [Choice, (next: 'yes' | 'no') => void] {
  const value = useSyncExternalStore(subscribe, () => choice, () => undefined);
  useEffect(() => {
    if (!NAME_ARTWORKS) return;
    loading ??= loadRecord('photoNaming').then((saved) => {
      if (choice === undefined && (saved === 'yes' || saved === 'no')) publish(saved);
    }).catch(() => {});
  }, []);
  const set = useCallback((next: 'yes' | 'no') => {
    publish(next);
    // If it can't be saved, it still holds until Iris closes, and then Iris asks again.
    saveRecord('photoNaming', next).catch(() => {});
  }, []);
  return [value, set];
}
