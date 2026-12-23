import assert from "node:assert/strict";
import { test } from "node:test";

import { step, turned } from "./croc-lab.ts";

void test("a sticker never leaves the lid", () => {
  assert.deepEqual(step({ x: 50, y: 50, r: 3 }, 10, -5), { x: 60, y: 45, r: 3 });
  assert.deepEqual(step({ x: 90, y: 10, r: 0 }, 80, -80), { x: 94, y: 6, r: 0 });
});

void test("the turntable wraps both ways", () => {
  assert.equal(turned(7, 36, 36, 8), 0);
  assert.equal(turned(0, -36, 36, 8), 7);
  assert.equal(turned(2, -36 * 11, 36, 8), 7);
});
