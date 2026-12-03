import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { WORK } from "@/lib/work";

// only the public pages; /admin, /dashboard and the auth screens stay out of search
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/crocbyte`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/crocbyte/resume`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/updates`, changeFrequency: "weekly", priority: 0.6 },
    ...WORK.map((w) => ({
      url: `${SITE_URL}/work/${w.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
