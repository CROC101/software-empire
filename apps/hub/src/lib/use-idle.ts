import { useEffect, useState } from "react";
import { afterIntro } from "@empire/ui/components/after-intro";

/**
 * true once the browser has nothing better to do, never under the opening film. `wait` holds it back
 * for as long as it is true;
 * `timeout` (ms) is the longest it may take, without it a busy page never gets there.
 */
export function useIdle({ wait = false, timeout }: { wait?: boolean; timeout?: number } = {}) {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (wait) return;
    let cancel: (() => void) | undefined;
    const unwait = afterIntro(() => {
      // shortcut: Safari has no requestIdleCallback, a 1 s timer stands in
      if ("requestIdleCallback" in window) {
        const id = requestIdleCallback(() => setIdle(true), { timeout });
        cancel = () => cancelIdleCallback(id);
      } else {
        const id = setTimeout(() => setIdle(true), 1000);
        cancel = () => clearTimeout(id);
      }
    });
    return () => {
      unwait();
      cancel?.();
    };
  }, [wait, timeout]);

  return idle;
}
