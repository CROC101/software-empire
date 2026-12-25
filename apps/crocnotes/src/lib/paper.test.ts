import { describe, expect, it } from "vitest";
import { LOOK, PAPERS, withPaper, write } from "./ink";
import { PAPER_NAMES } from "./words";

describe("paper", () => {
  it("draws every kind of paper, each with a name", () => {
    for (const paper of PAPERS) {
      const svg = write("กขค abc", { ...LOOK, paper }).pages[0] ?? "";
      expect(svg).toContain("<svg");
      expect(svg).not.toMatch(/undefined|NaN/);
    }
    expect(PAPER_NAMES.every((p) => p.label)).toBe(true);
  });
  it("puts the own picture under the writing", () => {
    const page = write("a", { ...LOOK, paper: "photo" }).pages[0] ?? "";
    const out = withPaper(page, "data:image/jpeg;base64,AA==", 50);
    expect(out.indexOf("<image")).toBeGreaterThan(out.indexOf("<rect"));
    expect(out.indexOf("<image")).toBeLessThan(out.indexOf("<defs>"));
    expect(withPaper(page, "", 50)).toBe(page);
  });
});
