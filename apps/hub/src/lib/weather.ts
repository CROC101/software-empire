import { CHIANG_MAI } from "@empire/core/sky";

/** Open-Meteo: free, no key. Fixed coordinates (the studio), never the visitor's location. */
export const WEATHER_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${String(CHIANG_MAI.lat)}` +
  `&longitude=${String(CHIANG_MAI.lon)}&current=weather_code,precipitation,wind_speed_10m`;

/** WMO weather codes: drizzle, rain, freezing rain, showers, thunderstorms. */
const RAIN = (code: number) =>
  (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;

/** Open-Meteo's answer to what the sky shows; null when it is not the shape we asked for. */
export function weatherFrom(body: unknown): { rain: boolean; fog: boolean; wind: number } | null {
  const now = (body as { current?: Record<string, unknown> } | null)?.current;
  const code = now?.weather_code;
  const wet = now?.precipitation;
  const wind = now?.wind_speed_10m;
  if (typeof code !== "number" || typeof wet !== "number" || typeof wind !== "number") return null;
  return { rain: wet > 0 || RAIN(code), fog: code === 45 || code === 48, wind: Math.round(wind) };
}
