import assert from "node:assert/strict";
import { contentSecurityPolicy } from "./csp.ts";

// run by `node --test`: a file passes when nothing throws
const plain = contentSecurityPolicy("https://abc.supabase.co/rest");
assert.match(
  plain,
  /img-src 'self' blob: data: https:\/\/abc\.supabase\.co(;|$)/,
  "storage origin only",
);
assert.doesNotMatch(plain, /script-src/, "no nonce, no script-src");
assert.match(
  contentSecurityPolicy(undefined),
  /img-src 'self' blob: data:(;|$)/,
  "no Supabase URL",
);

const nonced = contentSecurityPolicy("https://abc.supabase.co", "bm9uY2U=");
assert.match(nonced, /script-src 'self' 'nonce-bm9uY2U=' https:\/\/challenges\.cloudflare\.com/);
assert.doesNotMatch(nonced, /unsafe-inline|strict-dynamic/, "inline scripts need the nonce");
