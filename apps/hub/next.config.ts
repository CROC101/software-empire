import type { NextConfig } from "next";

// shortcut: no script-src/default-src yet — Next's inline scripts need a per-request nonce from
// proxy.ts. Add it before any page renders user-supplied HTML.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const storage = supabase ? new URL(supabase).origin : "";

const contentSecurityPolicy = [
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  // our files, canvas/QR data URIs, and CMS uploads in Supabase storage; nothing else, so a
  // pasted image URL in the CMS cannot ping a third party
  `img-src 'self' blob: data: ${storage}`.trim(),
].join("; ");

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
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HTTPS only for two years; this window is never framed or opened into another site's
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      // the CMS editor stays out of search engines
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ]);
  },
};

export default nextConfig;
