import assert from "node:assert/strict";
import { STACK_LOGOS } from "./stack-logos.data.ts";
import { STACK_ALIASES, slugFor } from "./stack-slug.ts";

// run by `node --test`: a file passes when nothing throws
for (const [alias, slug] of Object.entries(STACK_ALIASES)) {
  assert.ok(slug in STACK_LOGOS, `alias ${alias} -> ${slug} has no logo`);
}
const cases = {
  PostgreSQL: "postgresql",
  Postgres: "postgresql",
  "Next.js": "nextdotjs",
  "Tailwind CSS": "tailwind-css",
  "Supabase Realtime": "supabase",
  "Supabase RPC": "supabase",
  "Cloudflare Workers": "cloudflare-workers",
  "Git / GitHub": "github",
  "pnpm + Turborepo": "pnpm",
  "shadcn registry": "shadcn-ui",
  "YouTube nocookie": "youtube",
  "Luau (Roblox)": "luau",
  pgTAP: null,
  "Web Push": null,
  "UX/UI": null,
  PromptPay: null,
  constructor: null,
  "": null,
};
for (const [name, want] of Object.entries(cases)) {
  assert.equal(slugFor(name, STACK_LOGOS), want, name);
}
for (const [slug, logo] of Object.entries(STACK_LOGOS)) {
  assert.match(logo.src, /^data:image\/svg\+xml,%3Csvg/, `${slug} is an svg data URI`);
  assert.doesNotMatch(decodeURIComponent(logo.src), /<script|\son\w+=/i, `${slug} has no script`);
}
