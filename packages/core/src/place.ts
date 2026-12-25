/**
 * Roughly where the visitor is, so the sky, the seasons and the festivals are theirs.
 *
 * The place comes from the browser's time zone, worked out on the device: nothing is asked and
 * nothing is looked up. A visitor may switch to their real position (a click, then the browser's
 * own question). Either way only whole degrees are kept, about 100 km: enough for a sunrise to
 * the minute or two, not enough to find a home.
 */

import { dropHostOnlyTwin } from "./cookie";
import { HORIZON, sunHeight } from "./sky";

export interface Place {
  lat: number;
  lon: number;
  /** ISO 3166 country of the time zone ("TH"), "" when unknown */
  country: string;
}

export const PLACE_COOKIE = "em-place";
const YEAR_S = 60 * 60 * 24 * 365;

export function readPlace(cookie: string): Place | null {
  const match = new RegExp(
    `(?:^|;\\s*)${PLACE_COOKIE}=(-?\\d{1,2})_(-?\\d{1,3})_([A-Z]{2})?(?:;|$)`,
  ).exec(cookie);
  if (!match) return null;
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon, country: match[3] ?? "" } : null;
}

/** Before the zone table has loaded: the longitude the clock implies, the latitude of Thailand. */
export const guessPlace = (offsetMinutes: number): Place => ({
  lat: 14,
  lon: Math.max(-180, Math.min(180, Math.round(-offsetMinutes / 4))),
  country: offsetMinutes === -420 ? "TH" : "",
});

export async function placeOfZone(zone: string): Promise<Place | null> {
  const { ZONES } = await import("./zones");
  const slash = zone.indexOf("/");
  const name = zone.slice(slash + 1);
  const row = ZONES[zone.slice(0, slash)]?.split(",").find((z) => z.startsWith(`${name} `));
  if (!row) return null;
  const [lat, lon, country] = row.slice(name.length + 1).split(" ");
  return { lat: Number(lat), lon: Number(lon), country: country ?? "" };
}

export function savePlace(place: Place, cookieDomain?: string): void {
  const domain = cookieDomain ? `; Domain=${cookieDomain}` : "";
  const value = `${String(Math.round(place.lat))}_${String(Math.round(place.lon))}_${place.country}`;
  dropHostOnlyTwin(PLACE_COOKIE, cookieDomain);
  document.cookie = `${PLACE_COOKIE}=${value}; Path=/; Max-Age=${String(YEAR_S)}; SameSite=Lax${domain}`;
}

export const currentPlace = (): Place =>
  readPlace(document.cookie) ?? guessPlace(new Date().getTimezoneOffset());

/** First visit, or a clock that moved to another part of the world: the zone's own city. */
export async function rememberPlace(cookieDomain?: string): Promise<void> {
  const saved = readPlace(document.cookie);
  const clock = guessPlace(new Date().getTimezoneOffset()).lon;
  if (saved && Math.abs(((saved.lon - clock + 540) % 360) - 180) <= 45) return;
  const place = await placeOfZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  if (place) savePlace(place, cookieDomain);
}

/** From sunset to sunrise where the visitor is. */
export function sunIsDown(at: number = Date.now()): boolean {
  const { lat, lon } = currentPlace();
  return sunHeight(at, lat, lon) < HORIZON;
}
