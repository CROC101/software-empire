/**
 * The real sky over Chiang Mai, worked out on the device: no API, nothing sent anywhere.
 * Low-precision formulas from the Astronomical Almanac (moon about ±2 hours, sun about ±2 minutes),
 * plenty for a picture of the sky and a festival date.
 */

/** Where the studio is. */
export const CHIANG_MAI = { lat: 18.79, lon: 98.98 } as const;

const DAY = 86_400_000;
const RAD = Math.PI / 180;
const THAI = 7 * 3_600_000; // UTC+7, no daylight saving
const julian = (at: number) => at / DAY + 2_440_587.5;
const fromJulian = (jd: number) => (jd - 2_440_587.5) * DAY;
const wrap360 = (d: number) => ((d % 360) + 360) % 360;

/** The moon's age as a share of its cycle: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonPhase(at: number): number {
  const n = julian(at) - 2_451_545;
  const g = (357.528 + 0.9856003 * n) * RAD; // sun's mean anomaly
  const sun = 280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  const m = (134.963 + 13.064993 * n) * RAD; // moon's mean anomaly
  const d = (297.85 + 12.190749 * n) * RAD; // mean elongation
  const f = (93.272 + 13.22935 * n) * RAD; // argument of latitude
  const moon =
    218.316 +
    13.176396 * n +
    6.289 * Math.sin(m) +
    1.274 * Math.sin(2 * d - m) +
    0.658 * Math.sin(2 * d) +
    0.214 * Math.sin(2 * m) -
    0.186 * Math.sin(g) -
    0.114 * Math.sin(2 * f);
  return wrap360(moon - sun) / 360;
}

/** Share of the moon's face that is lit, 0 to 1. */
export const moonLight = (phase: number) => (1 - Math.cos(2 * Math.PI * phase)) / 2;

/** Sunrise and sunset (epoch ms) of the local day around `at`. */
export function sunTimes(
  at: number,
  lat: number = CHIANG_MAI.lat,
  lon: number = CHIANG_MAI.lon,
): { rise: number; set: number } {
  // days since J2000 of the solar noon nearest to `at`
  const noon = Math.round(julian(at) - 2_451_545 + lon / 360) - lon / 360;
  const m = wrap360(357.5291 + 0.98560028 * noon) * RAD;
  const c = 1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m);
  const lambda = wrap360(m / RAD + c + 282.9372) * RAD;
  const transit = 2_451_545 + noon + 0.0053 * Math.sin(m) - 0.0069 * Math.sin(2 * lambda);
  const dec = Math.asin(Math.sin(lambda) * Math.sin(23.4397 * RAD));
  const cosW =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) /
    (Math.cos(lat * RAD) * Math.cos(dec));
  const half = Math.acos(Math.max(-1, Math.min(1, cosW))) / RAD / 360;
  return { rise: fromJulian(transit - half), set: fromJulian(transit + half) };
}

/**
 * Water level from -1 (low) to 1 (high): two tides a lunar day, high when the moon is overhead
 * or underfoot, spring tides at new and full moon, neap tides at the quarters. The equilibrium
 * model of the sea's rhythm (a pond has no tide of its own).
 */
export function tideLevel(at: number, lon: number = CHIANG_MAI.lon): number {
  const phase = moonPhase(at);
  const spring = Math.abs(Math.cos(2 * Math.PI * phase));
  const solarHours = at / 3_600_000 + lon / 15;
  // the moon crosses the meridian at solar noon when new, and about 24.84 h / cycle later after
  const sinceTransit = solarHours - 12 - phase * 24.84;
  return (0.6 + 0.4 * spring) * Math.cos((2 * Math.PI * sinceTransit) / 12.42);
}

/**
 * Loy Krathong: the full moon of the 12th Thai lunar month, as [month (0-based), day] in Thai time.
 * shortcut: the first full moon from 30 October on (Thai time), which matches 2019-2026 within a day (the
 * Thai calendar counts its 15th day, often a day before the astronomical full moon); a real
 * lunisolar calendar would be needed for exact dates.
 */
export function loyKrathong(year: number): [number, number] {
  const thaiDay = (k: number) => Date.UTC(year, 9, 30 + k) - THAI; // Thai midnight
  for (let k = 0; k < 40; k++) {
    const a = moonPhase(thaiDay(k));
    const b = moonPhase(thaiDay(k + 1));
    if (a < 0.5 && b >= 0.5) {
      const d = new Date(thaiDay(k) + THAI);
      return [d.getUTCMonth(), d.getUTCDate()];
    }
  }
  return [10, 15]; // never reached: a full moon comes every 29.5 days
}

/** What the hero's caption says about the sky over Chiang Mai at `at`. */
export function skyFacts(at: number) {
  const phase = moonPhase(at);
  const today = sunTimes(at);
  const sun =
    at < today.rise
      ? { rise: true, at: today.rise }
      : at < today.set
        ? { rise: false, at: today.set }
        : { rise: true, at: sunTimes(at + DAY).rise };
  return {
    light: Math.round(moonLight(phase) * 100),
    waxing: phase < 0.5,
    tideRising: tideLevel(at + 600_000) > tideLevel(at),
    sun,
    /** within 50 minutes of sunrise or sunset */
    golden: Math.min(Math.abs(at - today.rise), Math.abs(at - today.set)) < 50 * 60_000,
  };
}
