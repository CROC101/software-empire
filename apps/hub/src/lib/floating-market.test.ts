import assert from "node:assert/strict";
import { test } from "node:test";

import { subsystems } from "@empire/core/subsystems";

import { SLOTS, WORLD, aim, dock, facing, moored, onWater, sail } from "./floating-market.ts";

void test("every app has a stall and every dock is on the water", () => {
  assert.ok(SLOTS.length >= subsystems.length);
  for (const s of SLOTS) assert.deepEqual(onWater(dock(s)), dock(s));
});

void test("the raft gets from any stall to any other without getting stuck", () => {
  for (const [a, from] of SLOTS.entries())
    for (const [b, to] of SLOTS.entries()) {
      let at = dock(from);
      let steps = 0;
      while (moored(at, SLOTS) !== b && steps < 600) {
        at = sail(at, dock(to), 1 / 60, SLOTS);
        steps++;
      }
      assert.ok(steps < 600, `${String(a)} to ${String(b)}`);
    }
});

void test("a tap anywhere on the picture ends with the raft at rest", () => {
  for (let x = 0; x <= WORLD.w; x += 80)
    for (let y = 0; y <= WORLD.h; y += 50)
      for (const from of [SLOTS[0], SLOTS[8]]) {
        assert.ok(from);
        const goal = aim({ x, y }, SLOTS);
        let at = dock(from);
        let steps = 0;
        while (at !== goal && steps < 900) {
          at = sail(at, goal, 1 / 60, SLOTS);
          steps++;
        }
        assert.ok(steps < 900, `${String(x)},${String(y)}`);
      }
});

void test("a negative step where he already is leaves him there", () => {
  const at = dock({ x: 140, y: 292 });
  assert.deepEqual(sail(at, { ...at }, -0.01, SLOTS), at);
});

void test("he looks where he is going", () => {
  assert.equal(facing(0, 1), 0);
  assert.equal(facing(1, 0), 2);
  assert.equal(facing(0, -1), 4);
  assert.equal(facing(-1, 0), 6);
  assert.equal(facing(-1, 1), 7);
});
