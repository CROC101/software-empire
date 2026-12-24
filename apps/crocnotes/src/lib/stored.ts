import { useRef, useState } from "react";

/** State kept in this browser. `read` turns whatever was stored into a safe value. */
export function useStored<T>(key: string, read: (raw: unknown) => T) {
  const [value, setValue] = useState(() => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      return read(null);
    }
  });
  const [failed, setFailed] = useState(false);
  const latest = useRef(value);
  /** A function gets what was saved last, also from a callback made long ago. */
  const save = (change: T | ((was: T) => T)) => {
    const next = typeof change === "function" ? (change as (was: T) => T)(latest.current) : change;
    latest.current = next;
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFailed(false);
    } catch {
      // storage is full or blocked: the page still works, but the user must know
      setFailed(true);
    }
  };
  return [value, save, failed] as const;
}
