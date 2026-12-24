import { companions } from "../components/f0nt";
import { describe, expect, it, test } from "vitest";
import { outline, unzipFont } from "./font";
import { toHand } from "./pen";
import { buildZip } from "./office/zip";

describe("font import", () => {
  it("finds the font in a zip", async () => {
    const data = new Uint8Array([1, 2, 3]);
    const zip = buildZip([
      { name: "read.txt", data: new Uint8Array([9]) },
      { name: "fonts/My-Bold.ttf", data: new Uint8Array([4]) },
      { name: "fonts/My.ttf", data },
    ]);
    expect(await unzipFont(new Uint8Array(await zip.arrayBuffer()))).toEqual(data);
  });
  it("outlines a ring as an outside and a hole", () => {
    const ring = (x: number, y: number) => !(x > 3 && x < 16 && y > 3 && y < 16);
    expect(outline(ring, 20, 20)).toHaveLength(2);
  });
  it("keeps a filled letter, which has no pen width", () => {
    const glyph = { d: "M0 0L10 0L10 -10", w: 500, box: [0, -10, 10, 0] };
    expect(toHand({ ก: [glyph] })).toEqual({ ก: [glyph] });
  });
});

test("a set comes from the same maker and never from a demo", () => {
  const font = (i: number, a: number, l = "c") => ({ i, a, l, t: [13], dl: ["m/f.zip"] });
  const all = [font(1, 7), font(2, 7), font(3, 7, "cd"), font(4, 8)];
  expect(companions(all, all[0] ?? font(1, 7)).map((f) => f.i)).toEqual([2]);
});
