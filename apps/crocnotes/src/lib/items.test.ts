import { describe, expect, it } from "vitest";
import { LOOK, write } from "./ink";
import {
  align,
  group,
  KINDS,
  newItem,
  place,
  reorder,
  resize,
  toItems,
  withItems,
  paste,
  restyle,
} from "./items";
import { CHARTS, rows } from "./blocks";
import { layout, layoutNames, theme } from "./templates";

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

  it("pastes beside what is there, and carries a look across", () => {
    const rect = newItem("rect", 0, size, { fill: "#ff0000", solid: 50, locked: true, group: "g" });
    const two = paste([rect], rect, 0);
    expect(two[1]).toMatchObject({ x: rect.x + 24, y: rect.y + 24, locked: false, group: "" });
    expect(two[1]?.id).not.toBe(rect.id);
    const full = Array.from({ length: 60 }, () => rect);
    expect(paste(full, rect, 0)).toBe(full);
    const oval = newItem("ellipse", 0, size);
    const picture = newItem("image", 0, size, { src: "data:image/png;base64,AAAA" });
    expect(restyle([oval], oval.id, rect)[0]).toMatchObject({ fill: "#ff0000", solid: 50 });
    expect(restyle([picture], picture.id, rect)[0]).toMatchObject({ fill: "", solid: 50 });
    expect(restyle([rect], rect.id, oval)[0]).toBe(rect);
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

  it("moves a group together and leaves the rest", () => {
    const [a, b] = [newItem("rect", 0, size), newItem("note", 0, size)];
    const far = newItem("rect", 0, size, { w: 20, h: 20 });
    const tied = group([a, b, { ...far, x: 0, y: 0 }], a.id);
    const moved = place(tied, { ...(tied[0] as typeof a), x: a.x + 10 });
    expect(moved.map((i, n) => i.x - (tied[n]?.x ?? 0))).toEqual([10, 10, 0]);
  });

  it("keeps every layout on the page, portrait and landscape", () => {
    for (const page of [size, { width: size.height, height: size.width }]) {
      for (const [key] of layoutNames) {
        const items = layout(key, 0, page);
        expect(toItems(items)).toHaveLength(items.length);
        for (const i of items) {
          expect(i.x, key).toBeGreaterThanOrEqual(0);
          expect(i.y, key).toBeGreaterThanOrEqual(0);
          expect(i.x + i.w, key).toBeLessThanOrEqual(page.width);
          expect(i.y + i.h, key).toBeLessThanOrEqual(page.height);
        }
        expect(theme(items, 0, 1).map((i) => !!i.fill)).toEqual(items.map((i) => !!i.fill));
      }
    }
  });

  it("writes the words of a note as low as a title", () => {
    for (const h of [60, 70, 120]) {
      const note = newItem("note", 0, size, { h, text: "หัวข้อ" });
      const empty = newItem("note", 0, size, { h });
      const drawn = (i: typeof note) => withItems("<svg></svg>", [i], LOOK, undefined).length;
      expect(drawn(note), String(h)).toBeGreaterThan(drawn(empty) + 500);
    }
  });

  it("never lets typed data become markup", () => {
    for (const kind of ["table", "chart", "calendar"] as const) {
      const item = newItem(kind, 0, size, { text: '<script>"&,3' });
      const svg = withItems("<svg></svg>", [item], LOOK, undefined);
      expect(svg).not.toContain("<script");
      expect(svg).not.toContain("NaN");
    }
  });

  it("draws every chart, even from nothing but zeros", () => {
    for (const style of CHARTS) {
      for (const text of ["a,0\nb,0", "one,100", "a,1\nb,2\nc,3\nd,4\ne,5\nf,6\ng,7"]) {
        const item = newItem("chart", 0, size, { style, text });
        const svg = withItems("<svg></svg>", [item], LOOK, undefined);
        expect(svg, style).not.toMatch(/NaN|Infinity|undefined/);
      }
    }
    expect(rows("a, 2\nnot a row\nb,x\nc,-5")).toEqual([
      ["a", 2],
      ["c", 0],
    ]);
  });

  it("keeps only filters and frames it knows", () => {
    const src = "data:image/png;base64,AAAA";
    const good = newItem("image", 0, size, { src, style: "sepia", frame: "heart" });
    const bad = { ...good, id: "b", style: '"/><script>', frame: "url(x)" };
    expect(toItems([good, bad]).map((i) => [i.style, i.frame])).toEqual([
      ["sepia", "heart"],
      ["", ""],
    ]);
    const svg = withItems("<svg></svg>", [good], LOOK, undefined);
    expect(svg).toContain('filter="url(#gn-f-sepia)"');
    expect(svg).toContain("clip-path=");
  });
});

it("an animated GIF stays on the page", () => {
  const gif = {
    ...newItem("image", 0, { width: 794, height: 1123 }),
    src: "data:image/gif;base64,R0lGOD==",
  };
  expect(toItems([gif])[0]?.src).toBe(gif.src);
});
