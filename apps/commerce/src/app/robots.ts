import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

// orders and the seller console are per-account; only the market itself is for search
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/orders", "/sell"] },
    sitemap: new URL("/sitemap.xml", env.siteUrl).href,
  };
}
