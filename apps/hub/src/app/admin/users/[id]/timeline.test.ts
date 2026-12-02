import assert from "node:assert/strict";
import { test } from "node:test";
import { describe, type Event } from "./timeline.ts";

const ev = (e: Partial<Event>): Event => ({
  at: "2026-12-01T00:00:00Z",
  kind: "signup",
  ref: null,
  label: null,
  status: null,
  amount_satang: null,
  ...e,
});

void test("orders show side, title, status and baht", () => {
  const d = describe(
    ev({ kind: "order_buy", label: "โลโก้", status: "DISPUTED", amount_satang: 150000 }),
  );
  assert.equal(d.title, "สั่งซื้อ: โลโก้");
  assert.match(d.detail, /^DISPUTED · .*1,500\.00$/);
  assert.equal(d.tone, "warn");
  assert.equal(describe(ev({ kind: "order_sell", label: "x" })).title, "ขาย: x");
});

void test("reports and admin actions", () => {
  assert.equal(describe(ev({ kind: "report_received", status: "OPEN" })).tone, "warn");
  assert.equal(describe(ev({ kind: "report_made", status: "OPEN" })).tone, "plain");
  const ban = describe(ev({ kind: "admin_ban", label: "owner@x" }));
  assert.deepEqual(ban, { title: "ถูกระงับบัญชี", detail: "โดย owner@x", tone: "bad" });
  // an action added later still shows, by its raw name
  assert.equal(describe(ev({ kind: "admin_new_thing" })).title, "admin_new_thing");
  // a logged reveal of the email / phone (B7)
  assert.equal(describe(ev({ kind: "admin_reveal" })).title, "แอดมินเปิดดูอีเมล/เบอร์โทร");
});
