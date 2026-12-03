import { WEATHER_URL, weatherFrom } from "@/lib/weather";

const HALF_HOUR = 30 * 60_000;
// one answer per Worker isolate per half hour: Open-Meteo's free tier is 10,000 calls a day
// private: the proxy may set a refreshed session cookie on this response, never let a shared cache keep it
let cached: { at: number; body: ReturnType<typeof weatherFrom> } | null = null;

/** The weather over Chiang Mai now, for the hub's sky. Fails quietly: the sky falls back to the calendar. */
export async function GET() {
  const now = Date.now();
  if (!cached || now - cached.at > HALF_HOUR) {
    try {
      const res = await fetch(WEATHER_URL, { signal: AbortSignal.timeout(4000) });
      const body = res.ok ? weatherFrom(await res.json()) : null;
      if (body) cached = { at: now, body };
    } catch {
      // offline or slow: keep the last answer, if any
    }
  }
  return cached?.body
    ? Response.json(cached.body, { headers: { "cache-control": "private, max-age=1800" } })
    : new Response(null, { status: 503, headers: { "cache-control": "no-store" } });
}
