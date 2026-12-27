"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { parseWeather, setLiveWeather } from "@empire/ui/components/live-sky";
import { useIdle } from "@/lib/use-idle";
import "./sky.css";

// decoration only: its code and first frames stay out of hydration (mobile Total Blocking Time);
// the sub-path, not the barrel, or the chunk evaluates every @empire/ui component (~110 ms on a phone)
const Ambience = dynamic(() => import("@empire/ui/ambience").then((m) => m.Ambience), {
  ssr: false,
});

/** The seasonal sky everywhere except sign-in: particles must never drift over form fields. */
export function Sky() {
  const login = /^\/(login|mfa)/.test(usePathname());
  const idle = useIdle({ timeout: 2000 });

  // the real weather over Chiang Mai, once the page is idle; a failure leaves the calendar sky
  useEffect(() => {
    if (!idle) return;
    void fetch("/api/sky")
      .then((r) => (r.ok ? r.json() : null))
      .then((w: unknown) => setLiveWeather(parseWeather(w)))
      .catch(() => undefined);
  }, [idle]);

  return login || !idle ? null : <Ambience rich />;
}
