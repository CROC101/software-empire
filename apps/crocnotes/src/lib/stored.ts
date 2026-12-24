import { useState } from "react";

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
  const save = (next: T) => {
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
