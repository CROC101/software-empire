/** "Forgot password" on /login?mode=forgot: what the page, the forms and the actions share. */

/** The same words for every address, so the answer never tells who has an account. */
export const RESET_SENT = "ถ้ามีบัญชีที่ใช้อีเมลนี้ ระบบได้ส่งรหัส OTP ไปแล้ว";

export const resetPath = (next: string) => `/login?mode=forgot&next=${encodeURIComponent(next)}`;

/** How long a mailed code lets its session set a new password. */
export const PROOF_SECONDS = 15 * 60;

/**
 * Names the session whose code was mailed for a new password: Supabase writes the same "otp" for
 * a sign-in code. Not signed, as whoever can write it here already holds the session itself.
 */
export const RESET_COOKIE = "em-reset";

export type ResetStep = "code" | "mfa" | "password";

/**
 * The step a session may see, from its verified claims and the account's factors:
 * no fresh code = ask for one, second factor still missing = /mfa, else the new password.
 * `proven` is the value of RESET_COOKIE.
 */
export function resetStep(
  claims: { aal?: string; amr?: readonly unknown[]; session_id?: string } | undefined,
  proven: string | undefined,
  factors: readonly { status: string }[] | undefined,
  now: number,
): ResetStep {
  // factors unknown (Supabase did not answer): never guess that there is no second one
  if (!factors || !claims?.amr?.some((entry) => isFreshCode(entry, now))) return "code";
  if (!proven || proven !== claims.session_id) return "code";
  const secondFactor = factors.some((factor) => factor.status === "verified");
  return secondFactor && claims.aal !== "aal2" ? "mfa" : "password";
}

/** One `amr` entry: Supabase writes "otp" for every mailed code, its docs also name "recovery". */
function isFreshCode(entry: unknown, now: number) {
  if (typeof entry !== "object" || entry === null) return false;
  const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
  return (
    (method === "otp" || method === "recovery") && now / 1000 - Number(timestamp) <= PROOF_SECONDS
  );
}
