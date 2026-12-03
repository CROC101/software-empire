import assert from "node:assert/strict";
import { test } from "node:test";
import { filterMessages, readQuery, warnings, type Message } from "./filter.ts";

const acc = (over: Partial<NonNullable<Message["account"]>> = {}) => ({
  id: "u1",
  email: "ploy@test.local",
  name: "Ploy K.",
  provider: "email",
  created_at: "2026-01-01T00:00:00Z",
  last_sign_in_at: null,
  confirmed: true,
  banned: false,
  sent: 1,
  ...over,
});
const msg = (id: number, over: Partial<Message> = {}): Message => ({
  id,
  name: "Ploy",
  email: "ploy@test.local",
  topic: "website",
  message: "อยากได้เว็บร้านกาแฟ",
  channel: "LINE ploy.k",
  created_at: "2026-12-01T10:00:00Z",
  read_at: null,
  account: acc(),
  ...over,
});

const list = [
  msg(1),
  msg(2, { topic: "design", read_at: "2026-12-02T00:00:00Z", created_at: "2026-11-20T10:00:00Z" }),
  msg(3, {
    name: "Bot",
    account: acc({
      id: "u2",
      created_at: "2026-11-30T00:00:00Z",
      confirmed: false,
      sent: 4,
      provider: "github",
    }),
  }),
  msg(4, { name: "Old", account: null, channel: null, created_at: "2026-10-01T10:00:00Z" }),
];
const ids = (params: Record<string, string>) =>
  filterMessages(list, readQuery(params)).map((m) => m.id);

void test("no filter keeps every message, newest first", () => {
  assert.deepEqual(ids({}), [3, 1, 2, 4]);
});

void test("text search looks in name, email, message, channel and the account", () => {
  assert.deepEqual(ids({ q: "ploy.k" }), [3, 1, 2]);
  assert.deepEqual(ids({ q: "BOT" }), [3]);
});

void test("topic, read status and provider", () => {
  assert.deepEqual(ids({ topic: "design" }), [2]);
  assert.deepEqual(ids({ status: "unread" }), [3, 1, 4]);
  assert.deepEqual(ids({ status: "read" }), [2]);
  assert.deepEqual(ids({ provider: "github" }), [3]);
});

void test("date range uses Bangkok days, both ends included", () => {
  assert.deepEqual(ids({ from: "2026-11-20", to: "2026-11-30" }), [2]);
  assert.deepEqual(ids({ from: "2026-12-01" }), [3, 1]);
});

void test("account flags find throwaway signs", () => {
  assert.deepEqual(ids({ flag: "new" }), [3]);
  assert.deepEqual(ids({ flag: "unconfirmed" }), [3]);
  assert.deepEqual(ids({ flag: "repeat" }), [3]);
  assert.deepEqual(ids({ flag: "flagged" }), [3]);
  assert.deepEqual(ids({ flag: "clean" }), [1, 2]);
  assert.deepEqual(ids({ flag: "legacy" }), [4]);
  const bot = list[2];
  assert.ok(bot);
  assert.equal(warnings(bot).length, 3);
});

void test("sorts and bad params fall back", () => {
  assert.deepEqual(ids({ sort: "old" }), [4, 2, 1, 3]);
  assert.deepEqual(ids({ sort: "sent" })[0], 3);
  assert.deepEqual(ids({ topic: "crypto", from: "not-a-date", sort: "x" }), [3, 1, 2, 4]);
});
