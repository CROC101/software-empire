import { appUrl } from "@/lib/apps";
import { subsystems } from "@/lib/subsystems";

const answer = (body: { up: boolean; ms?: number }, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300" },
  });

/** Does this system answer right now? The address comes from our own registry, never from the request. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const url = subsystems.some((x) => x.slug === slug) ? appUrl(slug) : undefined;
  if (!url) return answer({ up: false }, 404);
  // A page of the hub itself: it answers, or this route would not.
  if (url.startsWith("/")) return answer({ up: true });

  const from = performance.now();
  try {
    const res = await fetch(url, {
      method: "HEAD",
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
    });
    return answer({
      up: res.status < 500 && res.status !== 404,
      ms: Math.round(performance.now() - from),
    });
  } catch {
    return answer({ up: false });
  }
}
