/// How copy names a tool -> its logo slug. Kept free of imports so `node --test` can load it.
export const STACK_ALIASES: Record<string, string> = {
  postgres: "postgresql",
  "next.js": "nextdotjs",
  next: "nextdotjs",
  tailwind: "tailwind-css",
  "tailwind css": "tailwind-css",
  "tanstack query": "react-query",
  "react query": "react-query",
  "cloudflare workers": "cloudflare-workers",
  "github actions": "github-actions",
  "git / github": "github",
  shadcn: "shadcn-ui",
  "luau (roblox)": "luau",
};

/**
 * The logo slug for a tool name as written in copy, or null when it has none. Unknown names
 * fall back to their first word ("Supabase Realtime" -> supabase); pgTAP, Web Push get none.
 */
export function slugFor<K extends string>(name: string, known: Record<K, unknown>): K | null {
  const has = (k: string): k is K => Object.hasOwn(known, k);
  const key = name.trim().toLowerCase();
  const first = key.split(/[\s/+]+/)[0] ?? "";
  for (const k of [key, STACK_ALIASES[key], STACK_ALIASES[first], first]) {
    if (k && has(k)) return k;
  }
  return null;
}
