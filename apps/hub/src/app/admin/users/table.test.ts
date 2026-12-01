import assert from "node:assert/strict";
import { test } from "node:test";
import { BOM, compare, matches, paginate, toCsv, type UserRow } from "./table.ts";

const u = (email: string, over: Partial<UserRow> = {}): UserRow => ({
  id: email,
  email,
  name: null,
  created_at: "2026-11-01T00:00:00Z",
  last_sign_in_at: null,
  last_seen: null,
  visits_30d: 0,
  banned: false,
  admin: false,
  role: null,
  ...over,
});

void test("filter and search work together", () => {
  const rows = [u("a@x", { banned: true }), u("b@x", { role: "admin", admin: true }), u("c@x")];
  const pick = (f: Parameters<typeof matches>[1], q = "") =>
    rows.filter((r) => matches(r, f, q)).map((r) => r.email);
  assert.deepEqual(pick("all"), ["a@x", "b@x", "c@x"]);
  assert.deepEqual(pick("banned"), ["a@x"]);
  assert.deepEqual(pick("active"), ["b@x", "c@x"]);
  assert.deepEqual(pick("admin"), ["b@x"]);
  assert.deepEqual(pick("active", "c@"), ["c@x"]);
});

void test("sort both ways; people never seen stay at the end", () => {
  const rows = [
    u("b", { last_seen: "2026-11-02T00:00:00Z", visits_30d: 5 }),
    u("a", { visits_30d: 9 }),
    u("c", { last_sign_in_at: "2026-11-03T00:00:00Z", visits_30d: 1 }),
  ];
  const by = (s: Parameters<typeof compare>[0], d: boolean) =>
    [...rows].sort(compare(s, d)).map((r) => r.email);
  assert.deepEqual(by("last_seen", true), ["c", "b", "a"]);
  assert.deepEqual(by("last_seen", false), ["b", "c", "a"]);
  assert.deepEqual(by("visits_30d", true), ["a", "b", "c"]);
  assert.deepEqual(by("email", false), ["a", "b", "c"]);
});

void test("pages clamp to the range", () => {
  const list = Array.from({ length: 51 }, (_, i) => i);
  assert.deepEqual(paginate(list, 3), { rows: [50], page: 3, pages: 3 });
  assert.equal(paginate(list, 9).page, 3);
  assert.deepEqual(paginate([], 1), { rows: [], page: 1, pages: 1 });
});

void test("csv quotes cells and defuses formulas", () => {
  const csv = toCsv([u("=HYPERLINK(1)", { name: 'Ploy "P"' })]);
  assert.ok(csv.startsWith(`${BOM}"email"`));
  assert.ok(csv.includes(`"'=HYPERLINK(1)","Ploy ""P""","","false"`));
  assert.ok(csv.endsWith("\r\n"));
});
