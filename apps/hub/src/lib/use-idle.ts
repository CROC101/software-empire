import { useEffect, useState } from "react";

/**
 * true once the browser has nothing better to do. `wait` holds it back for as long as it is true;
 * `timeout` (ms) is the longest it may take, without it a busy page never gets there.
 */
export function useIdle({ wait = false, timeout }: { wait?: boolean; timeout?: number } = {}) {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (wait) return;
    // shortcut: Safari has no requestIdleCallback, a 1 s timer stands in
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(() => setIdle(true), { timeout });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(() => setIdle(true), 1000);
    return () => clearTimeout(id);
  }, [wait, timeout]);

  return idle;
}
