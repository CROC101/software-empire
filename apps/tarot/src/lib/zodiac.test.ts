import { describe, expect, it } from "vitest";
import { datesOf, degreeOf, harmony, signOf, SIGNS, spanOf } from "./zodiac";

describe("signOf (Thai reckoning)", () => {
  it("puts each sign's first day in that sign and the day before in the previous one", () => {
    expect(signOf("1995-04-14").id).toBe("aries");
    expect(signOf("1995-04-13").id).toBe("pisces");
    expect(signOf("2001-08-17").id).toBe("leo");
    expect(signOf("2001-08-16").id).toBe("cancer");
  });

  it("wraps the year: early January is still Sagittarius", () => {
    expect(signOf("2000-01-05").id).toBe("sagittarius");
    expect(signOf("2000-01-14").id).toBe("capricorn");
    expect(signOf("2000-12-31").id).toBe("sagittarius");
  });

  it("has twelve signs, three of each element", () => {
    expect(SIGNS).toHaveLength(12);
    for (const e of ["fire", "water", "air", "earth"] as const)
      expect(SIGNS.filter((s) => s.element === e)).toHaveLength(3);
  });
});

describe("the year on the wheel", () => {
  it("starts every sign at a twelfth and walks it day by day, also over the new year", () => {
    expect(degreeOf("2026-04-14")).toBe(0);
    expect(degreeOf("2026-12-16")).toBe(240);
    expect(degreeOf("2027-01-05")).toBeCloseTo(240 + (30 * 20) / 29);
    expect(degreeOf("2026-04-13")).toBeLessThan(360);
  });

  it("gives every day of the year to one sign", () => {
    expect(SIGNS.reduce((sum, sign) => sum + spanOf(sign).days, 0)).toBe(365);
    expect(SIGNS.map(datesOf)[8]).toBe("16 ธ.ค. ถึง 13 ม.ค.");
  });
});

describe("harmony", () => {
  it("fire and air help each other, water and earth too; across them they pull", () => {
    expect(harmony("fire", "fire")).toBe("same");
    expect(harmony("fire", "air")).toBe("help");
    expect(harmony("earth", "water")).toBe("help");
    expect(harmony("fire", "water")).toBe("pull");
  });
});
