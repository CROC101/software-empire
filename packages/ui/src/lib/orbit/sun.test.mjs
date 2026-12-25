import assert from "node:assert/strict";
import { test } from "node:test";
import { sunPoint } from "./sun.ts";

const near = (value, wanted, slack) =>
  assert.ok(Math.abs(value - wanted) < slack, `${String(value)} is not ${String(wanted)}`);

test("the sun stands over the equator and the tropics at the four turns of 2026", () => {
  near(sunPoint(new Date("2026-03-20T14:46Z")).lat, 0, 0.02);
  near(sunPoint(new Date("2026-06-21T08:25Z")).lat, 23.436, 0.02);
  near(sunPoint(new Date("2026-09-23T00:05Z")).lat, 0, 0.02);
  near(sunPoint(new Date("2026-12-21T20:50Z")).lat, -23.436, 0.02);
});

test("it moves west by 15 degrees an hour and keeps the sundial's yearly error", () => {
  near(sunPoint(new Date("2026-11-03T12:00Z")).lon, -4.1, 0.1);
  near(sunPoint(new Date("2026-02-11T12:00Z")).lon, 3.55, 0.1);
  near(sunPoint(new Date("2026-11-03T05:00Z")).lon, 100.9, 0.1);
  near(sunPoint(new Date("2026-11-03T23:59Z")).lon, 176.15, 0.2);
});
