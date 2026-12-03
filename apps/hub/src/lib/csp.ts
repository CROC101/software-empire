// Turnstile's script on /login comes from Cloudflare
const TURNSTILE = "https://challenges.cloudflare.com";

/**
 * The hub's Content-Security-Policy. next.config.ts sends it without a nonce to every page;
 * proxy.ts sends it with one to pages rendered per request, which adds `script-src`: Next reads
 * the nonce from the request header and puts it on its own inline scripts.
 * shortcut: static pages (/, /crocbyte) have no script-src, a nonce needs a per-request render;
 * add one there before they render user-supplied HTML.
 */
export function contentSecurityPolicy(supabaseUrl: string | undefined, nonce?: string) {
  const storage = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const rules = [
    "base-uri 'self'",
    "form-action 'self'",
    // own pages only: /admin/live shows the real page in a frame to edit it in place
    "frame-ancestors 'self'",
    "object-src 'none'",
    // our files, canvas/QR data URIs, and CMS uploads in Supabase storage; nothing else, so a
    // pasted image URL in the CMS cannot ping a third party
    `img-src 'self' blob: data: ${storage}`.trim(),
  ];
  if (nonce) {
    // React rebuilds server error stacks with eval in development only
    const dev = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
    rules.push(`script-src 'self' 'nonce-${nonce}' ${TURNSTILE}${dev}`);
  }
  return rules.join("; ");
}
