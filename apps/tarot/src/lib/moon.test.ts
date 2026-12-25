import { describe, expect, it } from "vitest";
import { moonAt, moonPath } from "./moon";

describe("moonAt", () => {
  // eclipses can only happen at new moon (sun) and full moon (moon), so their times are known truth
  it("is new at a solar eclipse", () => {
    const { phase, percent, name } = moonAt(Date.UTC(2026, 7, 12, 17, 46));
    expect(Math.min(phase, 1 - phase)).toBeLessThan(0.006);
    expect(percent).toBe(0);
    expect(name).toBe("จันทร์ดับ");
  });

  it.each([Date.UTC(2026, 2, 3, 11, 33), Date.UTC(2026, 7, 28, 4, 13)])(
    "is full at a lunar eclipse",
    (at) => {
      const { phase, percent, name } = moonAt(at);
      expect(Math.abs(phase - 0.5)).toBeLessThan(0.006);
      expect(percent).toBe(100);
      expect(name).toBe("จันทร์เต็มดวง");
    },
  );

  it("names the half of the month", () => {
    const full = Date.UTC(2026, 7, 28, 4, 13);
    expect(moonAt(full - 4 * 86_400_000).name).toBe("จันทร์ค่อนดวงข้างขึ้น");
    expect(moonAt(full + 4 * 86_400_000).name).toBe("จันทร์ค่อนดวงข้างแรม");
    expect(moonAt(full + 11 * 86_400_000).name).toBe("จันทร์เสี้ยวข้างแรม");
  });
});

describe("moonPath", () => {
  it("lights the right limb while waxing and the left while waning", () => {
    expect(moonPath(0.2, 10)).toMatch(/^M0 -10A10 10 0 0 1 0 10/);
    expect(moonPath(0.8, 10)).toMatch(/^M0 -10A10 10 0 0 0 0 10/);
  });

  it("brings the terminator back through the lit side for a crescent, the dark side past half", () => {
    expect(moonPath(0.1, 10)).toMatch(/ 0 0 0 0 -10Z$/);
    expect(moonPath(0.4, 10)).toMatch(/ 0 0 1 0 -10Z$/);
    expect(moonPath(0.6, 10)).toMatch(/ 0 0 0 0 -10Z$/);
    expect(moonPath(0.9, 10)).toMatch(/ 0 0 1 0 -10Z$/);
  });
});
