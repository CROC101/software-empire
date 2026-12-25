import { expect, test } from "vitest";
import { nib, strokesOf } from "./nib";

const across = "M0 0L1000 0";
/** how far the ink reaches above the line near x */
const above = (d: string, x: number) => {
  const [first = "", rest = ""] = d.slice(1, -1).split("l");
  let [px = 0, py = 0] = first.split(" ").map(Number);
  const n = rest.trim().split(" ").map(Number);
  let best = 0;
  for (let i = 0; i < n.length; i += 2) {
    px += n[i] ?? 0;
    py += n[i + 1] ?? 0;
    if (Math.abs(px - x) < 40) best = Math.max(best, Math.abs(py));
  }
  return best;
};

test("the ink is thinner where the pen lands and lifts", () => {
  const d = nib(across, 60);
  expect(above(d, 500)).toBeGreaterThan(above(d, 1000) * 1.5);
});

test("a real pen's pressure sets the weight", () => {
  const d = nib(across, 60, 0, [0.2, 0.2, 1, 1]);
  expect(above(d, 800)).toBeGreaterThan(above(d, 200) * 1.8);
});

test("a dot still leaves ink, and every stroke is its own shape", () => {
  expect(nib("M5 5L6 5", 40).match(/z/g)).toHaveLength(1);
  expect(strokesOf("M0 0L10 0M0 9Q5 0 10 9")).toHaveLength(2);
  expect(nib("M0 0L10 0M0 90L10 90", 40).match(/z/g)).toHaveLength(2);
});
