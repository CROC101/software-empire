import { describe, expect, it } from "vitest";
import { erase, strokeSvg, toStrokes, type Stroke } from "./pen";

const near: Stroke = { page: 0, ink: "blue", d: "M10 10L100 10" };
const far: Stroke = { page: 0, ink: "yellow", d: "M10 200L100 200", w: 2.4 };
const other: Stroke = { ...near, page: 1 };

describe("eraser and highlighter", () => {
  it("removes only the touched lines of that page", () => {
    expect(erase([near, far, other], 0, "M50 0L50 40")).toEqual([far, other]);
  });
  it("draws a felt-pen colour as a see-through line and keeps it on reload", () => {
    expect(strokeSvg(far)).toContain('stroke-opacity="0.45"');
    expect(toStrokes([far, { ...near, w: 999 }, { ...near, ink: "no" }])).toEqual([far, near]);
  });
});
