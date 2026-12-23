"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { parseWeather, setLiveWeather } from "@empire/ui/components/live-sky";

// decoration only: its code and first frames stay out of hydration (mobile Total Blocking Time);
// the sub-path, not the barrel, or the chunk evaluates every @empire/ui component (~110 ms on a phone)
const Ambience = dynamic(() => import("@empire/ui/ambience").then((m) => m.Ambience), {
  ssr: false,
});

/** The seasonal sky, except on sign-in (particles must never drift over form fields) and the home
 *  page (its scenes carry the mood, and the particles cost scroll time). */
export function Sky() {
  const path = usePathname();
  const off = path === "/" || path.startsWith("/login");
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    // shortcut: Safari has no requestIdleCallback, a 1 s timer stands in
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(() => setIdle(true), { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(() => setIdle(true), 1000);
    return () => clearTimeout(id);
  }, []);

  // the real weather over Chiang Mai, once the page is idle; a failure leaves the calendar sky
  useEffect(() => {
    if (!idle) return;
    void fetch("/api/sky")
      .then((r) => (r.ok ? r.json() : null))
      .then((w: unknown) => setLiveWeather(parseWeather(w)))
      .catch(() => undefined);
  }, [idle]);

  return off || !idle ? null : <Ambience rich />;
}
