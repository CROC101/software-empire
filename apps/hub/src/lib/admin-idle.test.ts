import assert from "node:assert/strict";
import { ADMIN_IDLE_MS, adminIdle, lastSignIn } from "./admin-idle.ts";

// run by `node --test`: a file passes when nothing throws
const now = 1_800_000_000_000;
assert.equal(adminIdle(undefined, now), false, "a first visit goes through");
assert.equal(adminIdle(String(now - ADMIN_IDLE_MS), now), false, "30 minutes exactly still counts");
assert.equal(adminIdle(String(now - ADMIN_IDLE_MS - 1), now), true, "past 30 minutes is idle");
assert.equal(adminIdle("nope", now), false, "a cookie that is not a time is ignored");
assert.equal(
  adminIdle(undefined, now, now - ADMIN_IDLE_MS - 1),
  true,
  "no cookie: counts from the last sign-in step",
);
assert.equal(adminIdle(undefined, now, now - 60_000), false, "no cookie, signed in a minute ago");
assert.equal(
  lastSignIn([
    { method: "password", timestamp: 100 },
    { method: "totp", timestamp: 160 },
  ]),
  160_000,
  "the latest step wins, seconds to ms",
);
assert.equal(lastSignIn(["password"]), 0, "old string-only amr has no time");
