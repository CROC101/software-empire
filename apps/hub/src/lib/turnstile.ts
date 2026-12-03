/**
 * Server-side check of a Cloudflare Turnstile token (forms that do not go through Supabase Auth).
 * Secret = hub Worker secret TURNSTILE_SECRET_KEY. Without it: production refuses every token
 * (fail closed), local dev lets the form through so it can be tried without keys.
 */
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type BotCheck = "ok" | "failed" | "unavailable";

export async function verifyTurnstile(
  token: string | undefined,
  ip: string | null,
  {
    secret = process.env.TURNSTILE_SECRET_KEY,
    production = process.env.NODE_ENV === "production",
    fetcher = fetch,
  }: { secret?: string; production?: boolean; fetcher?: typeof fetch } = {},
): Promise<BotCheck> {
  if (!secret) return production ? "unavailable" : "ok";
  if (!token) return "failed";
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const res = await fetcher(SITEVERIFY, { method: "POST", body });
    const data = (await res.json()) as { success?: unknown };
    return data.success === true ? "ok" : "failed";
  } catch {
    return "unavailable";
  }
}
