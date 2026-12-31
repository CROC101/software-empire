import assert from "node:assert/strict";
import { test } from "node:test";
import { letters, sparkle } from "./shape.ts";
import { openSound, TUNE } from "./sound.ts";
import { clock, STOPS, when } from "./time.ts";
import { WISHES } from "./words.ts";

void test("2027 begins at every stop at the hour in the list, and Bri's side is the last", () => {
  for (const [hour, name, timeZone] of STOPS) {
    const there = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      dateStyle: "short",
      timeStyle: "medium",
    });
    assert.equal(
      there.format(Date.UTC(2026, 11, 31) + hour * 3_600_000),
      "01/01/2027, 00:00:00",
      name,
    );
  }
  assert.deepEqual(
    STOPS.map(([hour]) => hour),
    STOPS.map(([hour]) => hour).toSorted((a, b) => a - b),
  );
});

void test("the countdown ends exactly at midnight on Bri's side", () => {
  const midnight = Date.UTC(2027, 0, 1, 6),
    thai = Date.UTC(2026, 11, 31, 17);
  assert.deepEqual(
    [thai - 1, thai, midnight - 1, midnight].map((now) => when(now).year),
    ["early", "there", "there", "here"],
  );
  assert.deepEqual(
    [midnight - 1000, midnight - 1, midnight].map((now) => when(now).left),
    [1, 1, 0],
  );
  assert.equal(clock(when(thai).left), "13:00:00");
  assert.deepEqual(
    [when(midnight - 1).next, when(midnight).at, when(midnight).next],
    ["you", "you", undefined],
  );
});

void test("a drawing becomes evenly spread sparks inside the square", () => {
  const dots = sparkle(
    [
      [
        [10, 10],
        [110, 10],
      ],
      [
        [60, 10],
        [60, 60],
      ],
    ],
    90,
  );
  assert.equal(dots.length, 90);
  assert.ok(dots.every(([x, y]) => Math.abs(x) <= 1.0001 && Math.abs(y) <= 1.0001));
  assert.equal(dots.filter(([, y]) => y > -0.49).length, 30);
  assert.equal(sparkle([[[5, 5]]], 40).length, 1);
  assert.deepEqual(sparkle([], 40), []);
});

void test("the tune fills sixteen bars, so it can start again without a gap", () => {
  assert.equal(
    TUNE.reduce((sum, [, beats]) => sum + beats, 0),
    64,
  );
});

void test("the tune plays on from scene to scene instead of starting again", () => {
  let notes = 0;
  const start = () => {
    notes++;
  };
  const fake: object = new Proxy(Object, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === "start" ? start : fake),
    set: () => true,
    apply: () => fake,
    construct: () => fake,
  });
  Object.assign(globalThis, { window: globalThis, AudioContext: fake });
  const sound = openSound();
  sound.tune();
  const once = notes;
  sound.tune();
  sound.close();
  assert.ok(once > 0);
  assert.equal(notes, once);
});

void test("the sky can write every number of the countdown and every month", () => {
  for (const c of "0123456789" + WISHES.map(([month]) => month.slice(0, 3).toUpperCase()).join(""))
    assert.ok(letters(c).length, c);
});
