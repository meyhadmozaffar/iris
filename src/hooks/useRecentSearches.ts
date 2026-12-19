import { useCallback, useEffect, useState } from 'react';

import { useToast } from '../components/Toast';
import { SearchTarget } from '../search';
import { loadRecord, saveRecord } from '../storage';

const KEY = 'recentSearches';
const MAX = 8;

// Example history for the demo's first launch, so the dropdown isn't empty.
const FIRST_RUN: SearchTarget[] = [
  { kind: 'query', label: 'Van Gogh' },
  { kind: 'show', label: 'Hokusai: Waves of the Floating World', id: 'e_wave' },
  { kind: 'user', label: 'Inès Moreau', id: 'u_ines' },
];

const keyOf = (t: SearchTarget) => `${t.kind}:${t.id ?? t.label.toLowerCase()}`;

/** Recent searches, newest first, saved on the device. */
export function useRecentSearches() {
  const toast = useToast();
  const report = useCallback(() => toast({ message: 'Could not access local search history.' }), [toast]);
  const [recent, setRecent] = useState<SearchTarget[]>([]);

  useEffect(() => {
    loadRecord(KEY)
      .then((raw) => setRecent(raw === null ? FIRST_RUN : raw))
      .catch(report);
  }, [report]);

  const save = useCallback((next: SearchTarget[]) => {
    setRecent(next);
    saveRecord(KEY, next).catch(report);
  }, [report]);

  const add = useCallback((t: SearchTarget) => save([t, ...recent.filter((r) => keyOf(r) !== keyOf(t))].slice(0, MAX)), [recent, save]);
  const remove = useCallback((t: SearchTarget) => save(recent.filter((r) => keyOf(r) !== keyOf(t))), [recent, save]);
  const clear = useCallback(() => save([]), [save]);

  return { recent, add, remove, clear };
}
