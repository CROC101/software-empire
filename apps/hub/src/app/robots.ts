import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/profile", "/mfa"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
