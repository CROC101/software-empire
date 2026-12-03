import { SITE_URL } from "@/lib/seo";
import { rss } from "@/lib/updates";

// built once at deploy, like the page it mirrors
export const dynamic = "force-static";

export function GET() {
  return new Response(rss(SITE_URL), {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
}
