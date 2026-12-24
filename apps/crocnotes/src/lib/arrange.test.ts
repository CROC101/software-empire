import { describe, expect, it } from "vitest";
import { arrange } from "./arrange";
import { newItem } from "./items";

describe("arranging pages", () => {
  const size = { width: 794, height: 1123 };
  const item = newItem("rect", 0, size);
  const layers = {
    strokes: [{ page: 1, ink: "red" as const, d: "M0 0L1 1" }],
    boxes: [],
    items: [item],
  };

  it("swaps, copies and removes what lies on the pages", () => {
    const swapped = arrange(layers, [1, 0]);
    expect(swapped?.strokes[0]?.page).toBe(0);
    expect(swapped?.items[0]).toMatchObject({ id: item.id, page: 1 });
    const copied = arrange(layers, [0, 0, 1]);
    expect(copied?.pages).toBe(3);
    expect(copied?.items.map((i) => i.page)).toEqual([0, 1]);
    expect(copied?.items[1]?.id).not.toBe(item.id);
    expect(arrange(layers, [1])?.items).toEqual([]);
  });

  it("refuses a copy that does not fit", () => {
    const full = { ...layers, items: Array.from({ length: 31 }, () => newItem("rect", 0, size)) };
    expect(arrange(full, [0, 0])).toBeNull();
  });
});
