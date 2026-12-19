import { useCallback, useRef, useState } from 'react';

/** Typing within this window is merged into one undo step, so undo removes a phrase, not a letter. */
const GROUP_MS = 800;
const MAX_STEPS = 100;

/** Text state with undo / redo history. */
export function useUndoableText(initial = '') {
  const [history, setHistory] = useState({ past: [] as string[], present: initial, future: [] as string[] });
  const lastEdit = useRef(0);

  const set = useCallback((next: string) => {
    const now = Date.now();
    const grouped = now - lastEdit.current < GROUP_MS;
    lastEdit.current = now;
    setHistory((h) =>
      next === h.present
        ? h
        : {
            // Within a burst of typing, replace the latest state instead of adding a step.
            past: grouped && h.past.length ? h.past : [...h.past, h.present].slice(-MAX_STEPS),
            present: next,
            future: [],
          },
    );
  }, []);

  const undo = useCallback(() => {
    lastEdit.current = 0;
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h));
  }, []);

  const redo = useCallback(() => {
    lastEdit.current = 0;
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h));
  }, []);

  const reset = useCallback((value = '') => {
    lastEdit.current = 0;
    setHistory({ past: [], present: value, future: [] });
  }, []);

  return { value: history.present, set, undo, redo, reset, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}
