/** /admin signs you out after this long without an /admin request (owner rule A2). */
export const ADMIN_IDLE_MS = 30 * 60_000;
export const ADMIN_SEEN_COOKIE = "em-admin-seen";

/**
 * shortcut: a cookie the browser keeps, so it stops a forgotten tab, not a stolen token;
 * move to Supabase's own inactivity timeout (Auth > Sessions, paid plan) when the project upgrades.
 */
export function adminIdle(seen: string | undefined, now: number, signedInAt = 0) {
  // no cookie (first visit, or it expired): count from the last password / TOTP step
  const at = seen === undefined ? signedInAt : Number(seen);
  return Number.isFinite(at) && at > 0 && now - at > ADMIN_IDLE_MS;
}

/** Latest sign-in step in the JWT `amr` claim, in ms (0 when the claim has no timestamps). */
export function lastSignIn(amr: readonly unknown[] | undefined) {
  const times = (amr ?? []).map((a) =>
    typeof a === "object" && a !== null && "timestamp" in a ? Number(a.timestamp) : 0,
  );
  return Math.max(0, ...times) * 1000;
}
