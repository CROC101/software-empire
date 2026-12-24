import { describe, expect, it } from "vitest";
import { smooth, type Point, type Stroke } from "./pen";
import { caught, dragged, shift, tidy } from "./shape";

const trace = (corners: Point[]) =>
  smooth(
    corners.slice(1).flatMap((to, i) => {
      const from = corners[i] as Point;
      return Array.from({ length: 21 }, (_, n): Point => {
        const wobble = n % 2 ? 1.5 : -1.5;
        return [
          from[0] + ((to[0] - from[0]) * n) / 20 + wobble,
          from[1] + ((to[1] - from[1]) * n) / 20 - wobble,
        ];
      });
    }),
    1.5,
  );
const count = (d: string, letter: string) => d.split(letter).length - 1;

describe("tidy", () => {
  it("straightens a line, a box, a triangle and a ring", () => {
    expect(
      count(
        tidy(
          trace([
            [10, 10],
            [200, 14],
          ]),
        ),
        "L",
      ),
    ).toBe(1);
    const box = tidy(
      trace([
        [10, 10],
        [200, 10],
        [200, 120],
        [10, 120],
        [10, 10],
      ]),
    );
    expect([count(box, "L"), count(box, "Q")]).toEqual([4, 0]);
    expect(
      count(
        tidy(
          trace([
            [100, 10],
            [190, 160],
            [10, 160],
            [100, 10],
          ]),
        ),
        "L",
      ),
    ).toBe(3);
    const ring = Array.from({ length: 33 }, (_, i): Point => [
      100 + 80 * Math.cos((i / 32) * 2 * Math.PI),
      100 + 60 * Math.sin((i / 32) * 2 * Math.PI),
    ]);
    expect(count(tidy(smooth(ring, 1.5)), "Q")).toBe(16);
  });
  it("leaves a scribble alone", () => {
    const scribble = trace([
      [10, 10],
      [90, 80],
      [40, 90],
      [120, 10],
      [160, 100],
    ]);
    expect(tidy(scribble)).toBe(scribble);
  });
});

describe("lasso", () => {
  const mine: Stroke = { page: 0, ink: "red", d: "M20 20L40 40" };
  const far: Stroke = { page: 0, ink: "red", d: "M300 300L320 320" };
  const loop = "M0 0L100 0L100 100L0 100L0 0";
  it("catches what is inside, on that page only", () => {
    expect(caught([mine, far, { ...mine, page: 1 }], 0, loop)).toEqual([mine]);
  });
  it("moves a selection dragged from inside it", () => {
    expect(dragged([mine], "M30 30L50 35")).toEqual([20, 5]);
    expect(dragged([mine], "M200 200L210 210")).toBeNull();
    expect(shift(mine.d, 20, 5)).toBe("M40 25L60 45");
  });
});
