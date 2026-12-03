"use client";

import { useSyncExternalStore } from "react";

/**
 * The weather over Chiang Mai right now, for the sky to follow (rain falls when it really rains,
 * fog thickens the mist, wind moves the tree). An app that can fetch it (the hub's /api/sky) sets
 * it; everywhere else it stays null and the sky follows the calendar only.
 */
export interface LiveWeather {
  rain: boolean;
  fog: boolean;
  /** km/h at 10 m */
  wind: number;
}

let weather: LiveWeather | null = null;
const subs = new Set<() => void>();
const subscribe = (notify: () => void) => {
  subs.add(notify);
  return () => subs.delete(notify);
};

export function setLiveWeather(next: LiveWeather | null) {
  weather = next;
  subs.forEach((notify) => notify());
}

export function useLiveWeather(): LiveWeather | null {
  return useSyncExternalStore(
    subscribe,
    () => weather,
    () => null,
  );
}

/** Reads /api/sky's answer, trusting nothing about its shape. */
export function parseWeather(v: unknown): LiveWeather | null {
  if (typeof v !== "object" || v === null) return null;
  const w = v as Record<string, unknown>;
  if (typeof w.rain !== "boolean" || typeof w.fog !== "boolean" || typeof w.wind !== "number")
    return null;
  if (!Number.isFinite(w.wind)) return null;
  return { rain: w.rain, fog: w.fog, wind: Math.max(0, Math.min(150, w.wind)) };
}
