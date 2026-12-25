import { describe, expect, it } from "vitest";

import { colours, cropBox } from "./cut";

describe("pictures", () => {
  it("trims by percent and never to nothing", () => {
    expect(cropBox(200, 100, { top: 10, right: 25, bottom: 0, left: 25 })).toEqual({
      x: 50,
      y: 10,
      w: 100,
      h: 90,
    });
    expect(cropBox(10, 10, { top: 90, right: 90, bottom: 90, left: 90 }).w).toBe(1);
  });

  it("finds the main colours, most used first", () => {
    const red = [255, 0, 0, 255];
    const data = new Uint8ClampedArray([
      ...red,
      ...red,
      250,
      4,
      0,
      255,
      0,
      0,
      255,
      255,
      0,
      0,
      0,
      0,
    ]);
    expect(colours(data)).toEqual(["#fd0100", "#0000ff"]);
  });
});
