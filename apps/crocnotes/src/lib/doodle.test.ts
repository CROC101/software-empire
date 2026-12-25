import { describe, expect, it } from "vitest";
import { doodles, lettering } from "./doodle";

describe("doodle", () => {
  it("letters the whole name and inks every theme shape", () => {
    expect(lettering("CrocNotes").letters).toHaveLength(9);
    for (const value of Object.values(doodles())) {
      expect(value).toMatch(/^url\("data:image\/svg\+xml,/);
      expect(value).not.toContain("NaN");
    }
  });
});
