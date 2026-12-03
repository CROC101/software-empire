import assert from "node:assert/strict";
import { test } from "node:test";
import { hole, placeCard, slowDevice } from "./guide.ts";

const card = { w: 320, h: 180 };

void test("hole pads the target and stays on screen", () => {
  assert.deepEqual(hole({ x: 100, y: 100, w: 50, h: 20 }, 390, 844), {
    x: 92,
    y: 92,
    w: 66,
    h: 36,
  });
  // a section taller than the screen is cut to it
  assert.deepEqual(hole({ x: 0, y: -400, w: 390, h: 3000 }, 390, 844), {
    x: 8,
    y: 8,
    w: 374,
    h: 828,
  });
});

void test("card goes below the target when it fits", () => {
  assert.deepEqual(placeCard({ x: 20, y: 10, w: 100, h: 40 }, card, 1440, 900), { x: 16, y: 64 });
});

void test("card goes above when the target is low on the screen", () => {
  assert.deepEqual(placeCard({ x: 600, y: 700, w: 200, h: 60 }, card, 1440, 900), {
    x: 540,
    y: 506,
  });
});

void test("card pins to the bottom when the target fills the screen", () => {
  assert.deepEqual(placeCard({ x: 8, y: 8, w: 374, h: 828 }, card, 390, 844), { x: 35, y: 648 });
});

void test("no target: centred, and never off a narrow screen", () => {
  assert.deepEqual(placeCard(null, card, 1440, 900), { x: 560, y: 360 });
  assert.deepEqual(placeCard(null, { w: 400, h: 180 }, 360, 640).x, 16);
});

void test("slowDevice needs two signs, a dropping frame rate counts double", () => {
  assert.equal(slowDevice({ width: 1440, memory: 8, cores: 8, fps: 60 }), false);
  assert.equal(slowDevice({ width: 390, memory: 8, cores: 8, fps: 60 }), false);
  assert.equal(slowDevice({ width: 390, memory: 4 }), true);
  assert.equal(slowDevice({ width: 1440, fps: 30 }), true);
  assert.equal(slowDevice({ width: 1440, saveData: true }), true);
  assert.equal(slowDevice({ width: 1440, memory: 4, cores: 8, fps: 58 }), false);
});
