/**
 * One theme for every app in the portfolio, any number of them.
 *
 * The choice lives in a cookie on the parent domain, the same way the login session is shared
 * (see authCookieOptions): localStorage is per-origin and would leave every app with its own
 * theme. Locally the cookie is host-only on "localhost", which every port already shares.
 *
 * Contract on <html>, so any app's CSS works unchanged:
 *   class "dark" | "light"   — the resolved theme (@empire/ui tokens, Community)
 *   data-theme="light|dark|system" — the choice, or what the sun gives now (Canvas)
 *   data-sun="night|dawn|day|dusk" — the real sky over the visitor, never bent by the choice:
 *                              painted scenes follow this, text and surfaces follow the theme
 *   style.colorScheme        — native form controls and scrollbars
 *
 * public/theme-boot.js in each app repeats readChoice + apply before first paint; the
 * theme-boot test keeps every copy identical to THEME_BOOT_SCRIPT.
 */

import { dropHostOnlyTwin } from "./cookie";
import { FESTIVALS, type Festival } from "./festivals";
import { currentPlace, PLACE_COOKIE, sunIsDown } from "./place";
import { skyPhase } from "./sky";

export { dropHostOnlyTwin };
export { FESTIVALS, type Festival };

/** "sun", the default: light by day and dark after sunset, by the real sun where the visitor is. */
export type ThemeChoice = "sun" | "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_COOKIE = "em-theme";
const YEAR_S = 60 * 60 * 24 * 365;

export function parseChoice(value: unknown): ThemeChoice {
  return value === "light" || value === "dark" || value === "system" ? value : "sun";
}

export function readChoice(cookie: string): ThemeChoice {
  const match = new RegExp(`(?:^|;\\s*)${THEME_COOKIE}=([^;]*)`).exec(cookie);
  return parseChoice(match?.[1]);
}

/** `cookieDomain` = the same value given to authCookieOptions (unset on localhost). */
export function themeCookie(choice: ThemeChoice, cookieDomain?: string): string {
  const domain = cookieDomain ? `; Domain=${cookieDomain}` : "";
  return `${THEME_COOKIE}=${choice}; Path=/; Max-Age=${String(YEAR_S)}; SameSite=Lax${domain}`;
}

export function resolve(choice: ThemeChoice, osDark: boolean, sunDown: boolean): ResolvedTheme {
  const dark = { sun: sunDown, light: false, dark: true, system: osDark }[choice];
  return dark ? "dark" : "light";
}

// optional chaining: test DOMs (jsdom) and old embedded browsers lack matchMedia
const darkQuery = (): MediaQueryList | undefined =>
  // typeof, not `in`: test DOMs may define the property as undefined

  typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : undefined;
export const osDark = () => darkQuery()?.matches ?? false;

export const resolvedNow = (choice: ThemeChoice): ResolvedTheme =>
  resolve(choice, osDark(), sunIsDown());

/**
 * What a light/dark switch stores for the theme it was flipped to: "sun" when the sun gives that
 * theme anyway, so a switch flipped for one evening goes back to following the day.
 */
export const choiceFor = (theme: ResolvedTheme): ThemeChoice =>
  theme === resolvedNow("sun") ? "sun" : theme;

export function applyTheme(choice: ThemeChoice): ResolvedTheme {
  const theme = resolvedNow(choice);
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  root.dataset.theme = choice === "sun" ? theme : choice;
  const { lat, lon } = currentPlace();
  root.dataset.sun = skyPhase(Date.now(), lat, lon);
  root.style.colorScheme = theme;
  return theme;
}

export function setThemeChoice(choice: ThemeChoice, cookieDomain?: string): void {
  dropHostOnlyTwin(THEME_COOKIE, cookieDomain);
  document.cookie = themeCookie(choice, cookieDomain);
  applyTheme(choice);
}

export function currentChoice(): ThemeChoice {
  return readChoice(document.cookie);
}

/**
 * Re-applies whenever the choice may have changed elsewhere: another app or tab (cookieStore
 * change where supported, otherwise when this tab regains focus), the OS setting, or the sun.
 * Returns an unsubscribe for useSyncExternalStore.
 */
export function subscribeTheme(onChange: () => void): () => void {
  const check = () => {
    applyTheme(currentChoice());
    onChange();
  };
  const media = darkQuery();
  const store = (window as { cookieStore?: EventTarget }).cookieStore;
  store?.addEventListener("change", check);
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  media?.addEventListener("change", check);
  const sun = setInterval(check, 60_000);
  return () => {
    clearInterval(sun);
    store?.removeEventListener("change", check);
    window.removeEventListener("focus", check);
    document.removeEventListener("visibilitychange", check);
    media?.removeEventListener("change", check);
  };
}

/** Body of every app's public/theme-boot.js (CSP forbids inline scripts, so it ships as a file). */
export const THEME_BOOT_SCRIPT = `// Generated from @empire/core/theme — keep identical in every app (theme-boot test).
// Runs before first paint: applies the shared em-theme cookie so no app flashes the wrong theme.
/* eslint-disable -- generated asset, linted as part of @empire/core/theme */
try {
  var k = document.cookie;
  var m = /(?:^|;\\s*)${THEME_COOKIE}=(light|dark|system)(?:;|$)/.exec(k);
  var c = m ? m[1] : "sun";
  var d = c === "dark" || (c === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  // sunHeight() of @empire/core/sky, at the place in ${PLACE_COOKIE} or the clock's longitude
  var p = /(?:^|;\\s*)${PLACE_COOKIE}=(-?\\d+)_(-?\\d+)_/.exec(k);
  var q = Math.PI / 180;
  var n = Date.now() / 864e5 - 10957.5;
  var a = (p ? +p[1] : 14) * q;
  var o = p ? +p[2] : -new Date().getTimezoneOffset() / 4;
  var g = (357.528 + 0.9856003 * n) * q;
  var l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * q;
  var e = Math.asin(Math.sin(23.439 * q) * Math.sin(l));
  var h = (280.46062 + 360.98564737 * n + o) * q;
  h -= Math.atan2(Math.cos(23.439 * q) * Math.sin(l), Math.cos(l));
  var s = Math.asin(Math.sin(a) * Math.sin(e) + Math.cos(a) * Math.cos(e) * Math.cos(h)) / q;
  if (c === "sun") d = s < -0.833;
  var r = document.documentElement;
  r.classList.toggle("dark", d);
  r.classList.toggle("light", !d);
  r.dataset.theme = c === "sun" ? (d ? "dark" : "light") : c;
  // skyPhase(): the real sun over the visitor, whatever theme was chosen
  r.dataset.sun = s > 6 ? "day" : s < -9 ? "night" : Math.sin(h) < 0 ? "dawn" : "dusk";
  r.style.colorScheme = d ? "dark" : "light";
} catch {
  // cookies blocked: keep the light theme of the page
}
`;

/* ── ambience: seasonal / space particles, shared by every app like the theme ── */

export type Ambience =
  "auto" | "space" | "rain" | "snow" | "bloom" | "summer" | "leaves" | Festival | "off";
/** What the sky actually shows: a season or a festival. */
export type Season = Exclude<Ambience, "auto" | "off">;

export const AMBIENCE_COOKIE = "em-ambience";
export const AMBIENCES: readonly Ambience[] = [
  "auto",
  "space",
  "rain",
  "snow",
  "bloom",
  "summer",
  "leaves",
  ...FESTIVALS,
  "off",
];

export function readAmbience(cookie: string): Ambience {
  const match = new RegExp(`(?:^|;\\s*)${AMBIENCE_COOKIE}=([^;]*)`).exec(cookie);
  const value = match?.[1];
  return AMBIENCES.includes(value as Ambience) ? (value as Ambience) : "auto";
}

/**
 * The season of a month (0-based) at a latitude. The tropics have the three of Thailand: hot
 * Mar–May (golden-shower petals), rains Jun–Oct, cool Nov–Feb (frost). Further out there are
 * four. South of the equator the year is turned by six months.
 */
export function seasonFor(month: number, lat: number): Season {
  const m = lat < 0 ? (month + 6) % 12 : month;
  if (m >= 2 && m <= 4) return "bloom";
  if (Math.abs(lat) < 23.5) return m >= 5 && m <= 9 ? "rain" : "snow";
  if (m >= 5 && m <= 7) return "summer";
  return m >= 8 && m <= 10 ? "leaves" : "snow";
}

export function currentAmbience(): Ambience {
  return readAmbience(document.cookie);
}

export function setAmbience(value: Ambience, cookieDomain?: string): void {
  const domain = cookieDomain ? `; Domain=${cookieDomain}` : "";
  dropHostOnlyTwin(AMBIENCE_COOKIE, cookieDomain);
  document.cookie = `${AMBIENCE_COOKIE}=${value}; Path=/; Max-Age=${String(YEAR_S)}; SameSite=Lax${domain}`;
  // same nudge as the theme: other components re-read on focus
  window.dispatchEvent(new Event("focus"));
}
