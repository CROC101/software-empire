import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

// shortcut: static pages only, each service page is found through /services; list services here
// (from the db) once the market has enough of them to matter for search
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, env.siteUrl).href;
  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/services"), changeFrequency: "daily", priority: 0.8 },
  ];
}
