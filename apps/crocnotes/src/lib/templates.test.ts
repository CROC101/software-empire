import { describe, expect, it } from "vitest";
import { newItem, toItems } from "./items";
import { collage } from "./templates";

const size = { width: 800, height: 1100 };
const src = "data:image/png;base64,AAAA";

describe("photo grid", () => {
  it("boxes the pictures apart, inside the page, and leaves other things alone", () => {
    const note = newItem("note", 0, size);
    const pictures = [1, 2, 3].map(() => newItem("image", 0, size, { src }));
    const out = collage([note, ...pictures], 0, size);
    expect(out[0]).toBe(note);
    const boxes = out.slice(1);
    for (const a of boxes) {
      expect(a.x + a.w).toBeLessThanOrEqual(size.width);
      expect(a.y + a.h).toBeLessThanOrEqual(size.height);
      for (const b of boxes)
        if (a !== b)
          expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(
            true,
          );
    }
    expect(toItems(out).map((i) => i.frame)).toEqual(["", "rect", "rect", "rect"]);
  });

  it("does nothing to a lone picture", () => {
    const items = [newItem("image", 0, size, { src })];
    expect(collage(items, 0, size)).toBe(items);
  });
});
