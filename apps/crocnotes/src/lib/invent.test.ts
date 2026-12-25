import { describe, expect, it } from "vitest";
import { addSet, blend, newSet, toHands, toSet } from "./hands";
import { LETTERS, LOOK, write } from "./ink";
import { invent, toWriter } from "./invent";

describe("invented hands", () => {
  it("is the same writer for the same number, another for another", () => {
    expect(invent({ seed: 7 })).toEqual(invent({ seed: 7, share: undefined as never }));
    expect(invent({ seed: 7 }).ก?.[0]?.d).not.toBe(invent({ seed: 8 }).ก?.[0]?.d);
  });

  it("draws every letter, never twice the same, with sound numbers", () => {
    const hand = invent({ seed: 3 });
    expect(Object.keys(hand).sort()).toEqual([...LETTERS].sort());
    for (const samples of Object.values(hand)) {
      expect(new Set(samples.map((glyph) => glyph.d)).size).toBe(samples.length);
      for (const { d, box } of samples) {
        expect(d).toMatch(/^M[\d\s.MLQ-]+$/);
        expect(box.every(Number.isFinite)).toBe(true);
      }
    }
    expect(write("ปี่ ผู้ น้ำ ญี่ปุ่น", LOOK, hand).pages[0]).not.toContain("NaN");
  });

  it("never writes over a letter the person wrote", () => {
    const mine = { d: "M0 0L10 0", w: 100, box: [0, 0, 10, 10], line: 52 };
    const set = { ...newSet("x", { ก: [mine] }), writer: { seed: 5 } };
    const hands = addSet(toHands(null), set);
    expect(blend(hands).ก).toEqual([mine]);
    expect(blend(hands).ข).toEqual(invent({ seed: 5 }).ข);
  });

  it("is kept with the set, and nonsense is dropped", () => {
    const writer = { seed: 9, mate: 4, share: 0.2, slant: 10 };
    expect(toSet({ ...newSet("x"), writer }).writer).toEqual(writer);
    expect(toWriter({ seed: "9" })).toBeUndefined();
    expect(toWriter({ seed: 9, messy: 99, round: "<x>" })).toEqual({ seed: 9 });
  });
});
