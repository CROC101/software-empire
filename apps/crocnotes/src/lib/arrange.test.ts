import { describe, expect, it } from "vitest";
import { arrange } from "./arrange";
import { toDoc } from "./doc";
import { newItem } from "./items";

describe("arranging pages", () => {
  const size = { width: 794, height: 1123 };
  const item = newItem("rect", 0, size);
  const layers = {
    strokes: [{ page: 1, ink: "red" as const, d: "M0 0L1 1" }],
    boxes: [],
    comments: [],
    notes: [{ id: "n", page: 1, text: "say hi" }],
    items: [item],
  };

  it("swaps, copies and removes what lies on the pages", () => {
    const swapped = arrange(layers, [1, 0]);
    expect(swapped?.strokes[0]?.page).toBe(0);
    expect(swapped?.notes[0]?.page).toBe(0);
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

describe("stored comments", () => {
  it("drops what makes no sense", () => {
    const good = { id: "a", page: 0, x: 1, y: 2, text: "ok" };
    const bad = [{ ...good, page: 99 }, { ...good, x: "1" }, { ...good, id: 3 }, null];
    expect(toDoc({ text: "", comments: [good, ...bad] }).comments).toEqual([good]);
  });
});
