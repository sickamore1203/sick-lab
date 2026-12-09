"use client";

import { useCallback, useRef, useState } from "react";

type H<T> = { past: T[]; present: T; future: T[] };

/**
 * Undo/redo history. Rapid changes to the same `key` (e.g. dragging a slider)
 * are coalesced into one history step.
 */
export function useHistory<T>(initial: T, limit = 100) {
  const [h, setH] = useState<H<T>>({ past: [], present: initial, future: [] });
  const last = useRef({ key: "", t: 0 });

  const set = useCallback(
    (updater: (prev: T) => T, key?: string) => {
      const now = performance.now();
      const coalesce = !!key && last.current.key === key && now - last.current.t < 600;
      last.current = { key: key ?? "", t: now };
      setH((s) => {
        const next = updater(s.present);
        if (Object.is(next, s.present)) return s;
        return {
          past: coalesce ? s.past : [...s.past, s.present].slice(-limit),
          present: next,
          future: [],
        };
      });
    },
    [limit],
  );

  const undo = useCallback(() => {
    last.current.key = "";
    setH((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s));
  }, []);

  const redo = useCallback(() => {
    last.current.key = "";
    setH((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  /** Swap in a new value and forget all undo/redo steps. */
  const replace = useCallback((value: T) => {
    last.current.key = "";
    setH({ past: [], present: value, future: [] });
  }, []);

  return {
    state: h.present,
    replace,
    set,
    undo,
    redo,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
    steps: h.past.length,
  };
}
