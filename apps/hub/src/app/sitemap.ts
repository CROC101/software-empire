import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// only the public pages; /admin, /dashboard and the auth screens stay out of search
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/crocbyte`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/crocbyte/resume`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
