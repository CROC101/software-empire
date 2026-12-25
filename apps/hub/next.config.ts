import type { NextConfig } from "next";
import { contentSecurityPolicy as csp } from "./src/lib/csp";

const contentSecurityPolicy = csp(process.env.NEXT_PUBLIC_SUPABASE_URL);

const nextConfig: NextConfig = {
  transpilePackages: ["@empire/ui", "@empire/core"],
  poweredByHeader: false,
  headers() {
    return Promise.resolve([
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          // HTTPS only for two years; this window is never framed by or opened into another site's
          // (only /admin/live frames our own pages)
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      // the CMS editor stays out of search engines
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ]);
  },
};

export default nextConfig;
