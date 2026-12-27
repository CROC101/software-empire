import assert from "node:assert/strict";
import { test } from "node:test";
import { ROOMS } from "./house.ts";
import { subsystems } from "./subsystems.ts";

void test("the house has one room for every subsystem, behind the hall", () => {
  assert.equal(ROOMS[0]?.slug, "hall");
  assert.deepEqual(
    ROOMS.slice(1)
      .map((r) => r.slug)
      .sort(),
    subsystems.map((s) => s.slug).sort(),
  );
});

void test("the camera shows every room whole", () => {
  for (const { slug, opening, view } of ROOMS) {
    const [l, t, w, h] = opening;
    const [vl, vt, vw, vh] = view;
    assert.ok(l >= vl && l + w <= vl + vw && t >= vt && t + h <= vt + vh, slug);
  }
});
