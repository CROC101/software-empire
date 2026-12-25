import assert from "node:assert/strict";
import { test } from "node:test";
import { isMajor, lengthLabel, roundLength, rulerMarks } from "./scale.ts";

test("the scale bar shows round lengths that fit", () => {
  assert.equal(roundLength(502000), 500000);
  assert.equal(roundLength(499999), 200000);
  assert.equal(roundLength(1000), 1000);
  assert.ok(Math.abs(roundLength(0.31) - 0.2) < 1e-9);
});

test("lengths read in the unit people use", () => {
  assert.equal(lengthLabel(2_000_000, false), "2,000 กม.");
  assert.equal(lengthLabel(1000, true), "1 km");
  assert.equal(lengthLabel(500, false), "500 ม.");
  assert.equal(lengthLabel(0.2, false), "20 ซม.");
});

test("ruler marks lie where the zoom passes them, in order", () => {
  // one power of ten a second, from 500 km down to 5 m
  const marks = rulerMarks((t) => 500000 * 10 ** -t, 5);
  assert.deepEqual(
    marks.filter((m) => isMajor(m.metres)).map((m) => m.metres),
    [100000, 10000, 1000, 100, 10],
  );
  for (const m of marks)
    assert.ok(Math.abs(500000 * 10 ** (-m.at * 5) - m.metres) / m.metres < 0.001);
  assert.ok(marks.every((m, i) => i === 0 || m.at > marks[i - 1].at));
});
