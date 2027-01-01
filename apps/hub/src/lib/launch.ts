import { GATE_PATH } from "@empire/core/launch";

/** Paths the gate never stops: the countdown, the closed notice, signing in, static files. */
export function openBeforeLaunch(pathname: string) {
  return (
    pathname === "/soon" ||
    pathname === "/closed" ||
    pathname === "/login" ||
    pathname === "/mfa" ||
    // a New Year card for one person: it opens around midnight, whatever the hub is doing
    pathname === "/secretformyfriend" ||
    // a sample shop that is shown to one person: no sign-in there either
    pathname === "/clothing-stores" ||
    pathname === GATE_PATH ||
    pathname.startsWith("/auth/") ||
    // theme-boot.js, fonts, robots.txt, icons…: the countdown page needs them too
    /\.[a-z0-9]+$/i.test(pathname)
  );
}
