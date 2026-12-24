import { useEffect, useRef, useState } from "react";

export type History<T> = { past: T[]; future: T[] };

const DEPTH = 50;

/** Keeps `now` before it is changed. `joined` folds the change into the step already kept. */
export const remember = <T>({ past }: History<T>, now: T, joined: boolean): History<T> => ({
  past: joined && past.length > 0 ? past : [...past.slice(1 - DEPTH), now],
  future: [],
});

/** One step back or forward from `now`, or null when there is nowhere to go. */
export function travel<T>({ past, future }: History<T>, now: T, back: boolean) {
  const [from, to] = back ? [past, future] : [future, past];
  const value = from.at(-1);
  if (value === undefined) return null;
  const rest = from.slice(0, -1);
  const kept = [...to, now];
  return { value, history: back ? { past: rest, future: kept } : { past: kept, future: rest } };
}

/** Undo and redo, by button or Ctrl/Cmd+Z, Ctrl+Y and Ctrl/Cmd+Shift+Z. */
export function useHistory<T>(now: T, apply: (value: T) => void) {
  const [history, setHistory] = useState<History<T>>({ past: [], future: [] });
  const last = useRef(0);

  /** Call before a change. One burst of typing is one step, unless `fresh`. */
  const keep = (fresh = false) => {
    const time = Date.now();
    const joined = !fresh && time - last.current < 600;
    last.current = fresh ? 0 : time;
    setHistory(remember(history, now, joined));
  };
  const step = (back: boolean) => {
    const next = travel(history, now, back);
    if (!next) return;
    last.current = 0;
    setHistory(next.history);
    apply(next.value);
  };

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented) return;
      // e.code, so the shortcut also works with a Thai keyboard layout
      if (e.code !== "KeyZ" && e.code !== "KeyY") return;
      // a field that holds text has its own undo
      const at = e.target as HTMLElement;
      if (at.closest("textarea, [contenteditable], input:not([type=range]):not([type=checkbox])"))
        return;
      e.preventDefault();
      step(e.code === "KeyZ" && !e.shiftKey);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  });

  return {
    keep,
    undo: () => step(true),
    redo: () => step(false),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
