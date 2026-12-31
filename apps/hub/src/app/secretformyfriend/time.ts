const HOUR = 3_600_000;
const START = Date.UTC(2026, 11, 31);

/**
 * Where 2027 begins, in the order it gets there: hours after START, the place, and its time zone, which the test
 * checks the hours with. The last stop is Bri's side.
 */
export const STOPS = [
  [10, "Kiribati", "Pacific/Kiritimati"],
  [11, "New Zealand", "Pacific/Auckland"],
  [13, "Sydney", "Australia/Sydney"],
  [15, "Tokyo", "Asia/Tokyo"],
  [16, "Singapore", "Asia/Singapore"],
  [17, "Thailand", "Asia/Bangkok"],
  [18.5, "India", "Asia/Kolkata"],
  [20, "Dubai", "Asia/Dubai"],
  [21, "Istanbul", "Europe/Istanbul"],
  [22, "Cairo", "Africa/Cairo"],
  [23, "Paris", "Europe/Paris"],
  [24, "London", "Europe/London"],
  [25, "Cape Verde", "Atlantic/Cape_Verde"],
  [27, "Brazil", "America/Sao_Paulo"],
  [28, "Puerto Rico", "America/Puerto_Rico"],
  [29, "New York", "America/New_York"],
  [30, "you", "America/Chicago"],
] as const;

/** Midnight on my side and on Bri's. They are fixed moments, so the time zone of the device doesn't matter. */
const THERE = START + 17 * HOUR;
const HERE = START + 30 * HOUR;

export type When = {
  /** still 2026 on both sides, 2027 in Thailand only, or 2027 on Bri's side too */
  year: "early" | "there" | "here";
  /** seconds until it is 2027 on Bri's side, and seconds since */
  left: number;
  since: number;
  /** how far 2027 has come from the first stop to Bri, from 0 to 1 */
  part: number;
  /** the last stop it reached, and the one after that */
  at: string | undefined;
  next: string | undefined;
};

/** How far along the way a stop is, or a moment, from 0 to 1. */
export const along = (hour: number) => Math.min(1, Math.max(0, (hour - STOPS[0][0]) / 20));

export function when(now: number): When {
  const hour = (now - START) / HOUR,
    reached = STOPS.filter(([h]) => h <= hour).length;
  return {
    year: now >= HERE ? "here" : now >= THERE ? "there" : "early",
    left: Math.max(0, Math.ceil((HERE - now) / 1000)),
    since: Math.max(0, Math.floor((now - HERE) / 1000)),
    part: along(hour),
    at: STOPS[reached - 1]?.[1],
    next: STOPS[reached]?.[1],
  };
}

export const clock = (s: number) =>
  [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

/** What a clock on the wall says there, such as "Thu 11:00 AM". */
export const wall = (now: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(now);
