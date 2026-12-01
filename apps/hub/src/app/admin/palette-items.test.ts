import assert from "node:assert/strict";
import { test } from "node:test";
import { matchPages, move, PAGES } from "./palette-items.ts";

void test("pages match Thai labels and paths; empty shows all", () => {
  assert.equal(matchPages("").length, PAGES.length);
  assert.deepEqual(
    matchPages("ผู้").map((p) => p.href),
    ["/admin/users"],
  );
  assert.deepEqual(
    matchPages(" LOG ").map((p) => p.href),
    ["/admin/log"],
  );
  assert.deepEqual(matchPages("zzz"), []);
});

void test("arrow keys wrap", () => {
  assert.equal(move(0, -1, 3), 2);
  assert.equal(move(2, 1, 3), 0);
  assert.equal(move(-1, 1, 3), 0);
  assert.equal(move(0, 1, 0), -1);
});
