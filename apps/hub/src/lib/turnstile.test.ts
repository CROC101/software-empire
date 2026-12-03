import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyTurnstile } from "./turnstile.ts";

const answer = (json: unknown, seen?: (body: URLSearchParams) => void) =>
  (async (_url: unknown, init?: RequestInit) => {
    seen?.(init?.body as URLSearchParams);
    return new Response(JSON.stringify(json));
  }) as typeof fetch;

void test("no secret: production fails closed, dev lets the form through", async () => {
  assert.equal(await verifyTurnstile("t", null, { secret: "", production: true }), "unavailable");
  assert.equal(await verifyTurnstile(undefined, null, { secret: "", production: false }), "ok");
});

void test("a missing token fails without calling Cloudflare", async () => {
  const fetcher = (() => assert.fail("should not fetch")) as typeof fetch;
  assert.equal(await verifyTurnstile(undefined, null, { secret: "s", fetcher }), "failed");
});

void test("Cloudflare's answer decides, and the secret, token and IP are sent", async () => {
  let sent: URLSearchParams | undefined;
  const ok = answer({ success: true }, (b) => (sent = b));
  assert.equal(await verifyTurnstile("tok", "1.2.3.4", { secret: "s", fetcher: ok }), "ok");
  assert.deepEqual(Object.fromEntries(sent ?? []), {
    secret: "s",
    response: "tok",
    remoteip: "1.2.3.4",
  });
  const no = answer({ success: false, "error-codes": ["invalid-input-response"] });
  assert.equal(await verifyTurnstile("tok", null, { secret: "s", fetcher: no }), "failed");
});

void test("Cloudflare unreachable is reported, not passed", async () => {
  const down = (async () => {
    throw new Error("offline");
  }) as typeof fetch;
  assert.equal(await verifyTurnstile("tok", null, { secret: "s", fetcher: down }), "unavailable");
});
