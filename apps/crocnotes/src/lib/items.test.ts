import { describe, expect, it } from "vitest";
import { LOOK, write } from "./ink";
import { align, KINDS, newItem, reorder, resize, toItems, withItems } from "./items";

const size = { width: 794, height: 1123 };

describe("items", () => {
  it("draws every kind into the page", () => {
    const page = write("", LOOK).pages[0] ?? "";
    const items = KINDS.map((kind) =>
      newItem(kind, 0, size, { text: "ก", src: "data:image/png;base64,AAAA" }),
    );
    const svg = withItems(page, items, LOOK);
    expect(svg.match(/<g transform="translate/g)).toHaveLength(KINDS.length);
    expect(svg).not.toContain("NaN");
    expect(svg.endsWith("</svg>")).toBe(true);
  });

  it("lets nothing unchecked into the SVG", () => {
    const bad = { ...newItem("rect", 0, size), fill: '"><script>', w: "9", turn: Infinity };
    const [item] = toItems([bad]);
    expect(item).toMatchObject({ fill: "#bfe3ff", w: 200, turn: 0 });
    expect(toItems([newItem("image", 0, size, { src: 'https://x/"a' })])).toEqual([]);
    expect(toItems([{ id: "a", kind: "script" }, null])).toEqual([]);
  });

  it("keeps the top left corner of a turned item while resizing", () => {
    const item = newItem("rect", 0, size, { turn: 90, w: 100, h: 100 });
    const corner = (i: typeof item) => [i.x + i.w / 2 + i.h / 2, i.y + i.h / 2 - i.w / 2];
    expect(corner(resize(item, 200, 100))).toEqual(corner(item));
  });

  it("reorders within a page and aligns to it", () => {
    const [a, b, c] = [
      newItem("rect", 0, size),
      newItem("rect", 1, size),
      newItem("rect", 0, size),
    ];
    expect(reorder([a, b, c], a.id, 1)).toEqual([c, b, a]);
    expect(reorder([a, b, c], c.id, 1)).toEqual([a, b, c]);
    expect(align(a, "right", size).x).toBe(594);
  });
});
