import assert from "node:assert/strict";
import { resetPath, resetStep } from "./reset.ts";

// run by `node --test`: a file passes when nothing throws
const now = 1_800_000_000_000;
const at = (method: string, secondsAgo: number) => ({
  method,
  timestamp: now / 1000 - secondsAgo,
});
const step = (
  amr: unknown[] | undefined,
  aal = "aal1",
  factors = [] as { status: string }[],
  proven: string | undefined = "s1",
) => resetStep({ aal, amr, session_id: "s1" }, proven, factors, now);
const verified = [{ status: "verified" }];

assert.equal(resetStep(undefined, "s1", [], now), "code", "signed out");
assert.equal(step(undefined), "code", "no amr claim");
assert.equal(step([at("password", 5)]), "code", "a password sign-in is no proof of the mailbox");
assert.equal(step([at("oauth", 5)]), "code", "neither is Google");
assert.equal(step(["otp"]), "code", "old string-only amr has no time");
assert.equal(step([{ method: "otp" }]), "code", "a code without a time");
assert.equal(step([at("otp", 15 * 60)]), "password", "15 minutes exactly still counts");
assert.equal(step([at("otp", 15 * 60 + 1)]), "code", "past 15 minutes");
assert.equal(step([at("recovery", 5)]), "password", "the name from the docs");
assert.equal(
  step([at("password", 5), at("otp", 16 * 60)]),
  "code",
  "a fresh password does not renew an old code",
);

assert.equal(step([at("otp", 5)], "aal1", verified), "mfa", "second factor missing");
assert.equal(
  step([at("otp", 60), at("totp", 5)], "aal2", verified),
  "password",
  "code and second factor",
);
assert.equal(step([at("totp", 5)], "aal2", verified), "code", "a second factor is not the mailbox");
assert.equal(step([at("otp", 16 * 60)], "aal1", verified), "code", "old code: no /mfa detour");
assert.equal(
  step([at("otp", 5)], "aal1", [{ status: "unverified" }]),
  "password",
  "an enrolment nobody finished is no second factor",
);
assert.equal(
  resetStep({ aal: "aal1", amr: [at("otp", 5)], session_id: "s1" }, "s1", undefined, now),
  "code",
  "factors unknown: nothing opens",
);

assert.equal(
  resetStep({ aal: "aal1", amr: [at("otp", 5)], session_id: "s1" }, undefined, [], now),
  "code",
  "a code typed to sign in was not asked for a new password",
);
assert.equal(step([at("otp", 5)], "aal1", [], "s2"), "code", "nor was one of another session");
assert.equal(
  resetStep({ aal: "aal1", amr: [at("otp", 5)] }, undefined, [], now),
  "code",
  "a session without an id matches no proof",
);

const next = "/profile?a=1&b=2";
assert.equal(
  new URL(resetPath(next), "https://hub.example").searchParams.get("next"),
  next,
  "next survives the trip whole",
);
