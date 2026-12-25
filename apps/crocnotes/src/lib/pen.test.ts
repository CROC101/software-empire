import { describe, expect, it, test } from "vitest";
import { LOOK, write } from "./ink";
import { smooth, toGlyph, toHand, toStrokes, withStrokes, pdfOf, type Point } from "./pen";

const line: Point[] = [
  [100, -500],
  [101, -499],
  [200, -300],
  [300, 0],
];

describe("pen", () => {
  it("smooths a line, drops the shake and keeps both ends", () => {
    expect(smooth(line, 10)).toBe("M100 -500Q200 -300 250 -150L300 0");
    expect(smooth([[5, 5]], 10)).toBe("M5 5L5 5");
    expect(smooth([], 10)).toBe("");
  });

  it("starts a letter at its own left edge and stores a mark from the edge of อ", () => {
    const letter = toGlyph("ก", [smooth(line, 10)]);
    expect(letter?.box).toEqual([45, -526, 297, 26]);
    expect(letter?.w).toBe(342);
    const mark = toGlyph("่", [smooth(line, 10)]);
    expect(mark?.w).toBe(0);
    expect(mark?.box[2]).toBeLessThan(0);
    expect(toGlyph("ก", [])).toBeNull();
  });

  it("writes with the recorded letter", () => {
    const glyph = toGlyph("ก", [smooth(line, 10)]);
    if (!glyph) throw new Error("no glyph");
    const page = write("ก", { ...LOOK, press: 0 }, { ก: [glyph] }).pages[0];
    const built = write("ก", { ...LOOK, press: 0 }).pages[0];
    expect(page).toContain('<path id="he01v');
    expect(page).not.toBe(built);
  });

  it("refuses letters and lines that are not plain paths", () => {
    const glyph = { d: "M0 0L10 10", w: 100, box: [0, 0, 10, 10], line: 52 };
    const evil = { ...glyph, d: 'M0 0"/><script>' };
    expect(toHand({ ก: [glyph, evil, null], x: "no", กก: [glyph] })).toEqual({ ก: [glyph] });
    expect(toHand({ ก: [{ ...glyph, line: '1"' }] })).toEqual({});
    expect(toHand(null)).toEqual({});
    const stroke = { page: 0, ink: "red", d: "M0 0L10 10" };
    expect(toStrokes([stroke, { ...stroke, d: evil.d }, { ...stroke, ink: "toString" }])).toEqual([
      stroke,
    ]);
  });

  it("puts the pen lines into the file", () => {
    const [page = ""] = write("ก", LOOK).pages;
    const svg = withStrokes(page, [{ page: 0, ink: "red", d: "M0 0L10 10" }]);
    expect(svg).toMatch(/<path d="M[^"]+z" fill="#b02a24"\/><\/g><\/svg>$/);
    expect(new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("parsererror")).toBe(
      null,
    );
  });
});

test("the PDF points at each of its objects, around the picture as it came", async () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0, 200, 0xff, 0xd9]);
  const bytes = new Uint8Array(await pdfOf([jpeg], { width: 600, height: 840 }).arrayBuffer());
  const text = String.fromCharCode(...bytes);
  const offsets = [...text.matchAll(/(\d{10}) 00000 n/g)].map(([, at]) => Number(at));
  expect(offsets.map((at) => text.slice(at, at + 7))).toEqual(
    [1, 2, 3, 4, 5].map((n) => `${n} 0 obj`),
  );
  expect(text).toContain(String.fromCharCode(...jpeg));
  expect(text.slice(Number(/startxref\n(\d+)/.exec(text)?.[1]))).toMatch(/^xref/);
});

describe("pen pressure", () => {
  const letter = { d: "M0 0L100 0", w: 100, box: [0, 0, 100, 10], line: 52 };

  it("keeps real readings and drops anything else", () => {
    expect(toHand({ a: [{ ...letter, press: [0.2, 0.9] }] }).a?.[0]?.press).toEqual([0.2, 0.9]);
    for (const press of ['"/><script>', [2], [null], []]) {
      expect(toHand({ a: [{ ...letter, press }] }).a?.[0]).toEqual(letter);
    }
  });
});
