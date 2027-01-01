import assert from "node:assert/strict";
import { test } from "node:test";
import { frameAt, loadOrder } from "./story-frames.ts";

void test("frameAt walks between the chapter stops and stays inside the film", () => {
  const stops = [0, 20, 60];
  assert.equal(frameAt(stops, -1), 0);
  assert.equal(frameAt(stops, 0.5), 10);
  assert.equal(frameAt(stops, 1), 20);
  assert.equal(frameAt(stops, 1.5), 40);
  assert.equal(frameAt(stops, 9), 60);
});

void test("loadOrder starts coarse and names every frame once", () => {
  const order = loadOrder(20);
  assert.deepEqual(order.slice(0, 5), [0, 8, 16, 4, 12]);
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    Array.from({ length: 20 }, (_, i) => i),
  );
});
