import { describe, expect, it } from "vitest";
import { measure, rulerStep, RULER_UNITS } from "./ruler";

describe("ไม้บรรทัด", () => {
  it("ตัวเลขห่างกันบนจอ 64 ถึง 160 px ทุกระดับซูม", () => {
    for (const unit of Object.values(RULER_UNITS)) {
      for (let zoom = 0.1; zoom <= 4; zoom *= 1.07) {
        const apart = rulerStep(zoom * unit) * zoom * unit;

        expect(apart).toBeGreaterThanOrEqual(64);
        expect(apart).toBeLessThan(161);
      }
    }
  });

  it("A4 ที่ 96 dpi อ่านได้ 210 x 297 มม.", () => {
    expect(measure(794, "mm")).toBe("210.1");
    expect(measure((297 * 96) / 25.4, "mm")).toBe("297");
    expect(measure(793.7, "px")).toBe("794");
    expect(measure(-0.2, "px")).toBe("0");
  });
});
