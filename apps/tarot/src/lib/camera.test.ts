import { describe, expect, it } from "vitest";
import { horizonOf, over, project, seat, unproject } from "./camera";

describe("camera", () => {
  it("puts the table where the seat was described", () => {
    const c = seat(720, 220, 360, 600, 1000);
    expect(horizonOf(c)).toBe(220);
    expect(project(c, 0, -1).y).toBeCloseTo(360);
    expect(project(c, 1, 0)).toMatchObject({ x: expect.closeTo(1720), y: expect.closeTo(600) });
  });

  it("looks at the middle of the table when leaning over it", () => {
    const c = over(500, 400, 1200, 1.1, 380);
    const p = project(c, 0, 0);
    expect(p.x).toBeCloseTo(500);
    expect(p.y).toBeCloseTo(400);
    expect(p.scale).toBeCloseTo(380);
    // farther is higher on the screen and smaller
    const far = project(c, 0, -0.8);
    expect(far.y).toBeLessThan(400);
    expect(far.scale).toBeLessThan(380);
  });

  it("finds the point of the table under the pointer", () => {
    const c = over(900, 460, 1500, 0.87, 1700, { x: 0.5, z: -0.45 });
    const p = project(c, 0.62, -0.2);
    const q = unproject(c, p.x, p.y);
    expect(q.x).toBeCloseTo(0.62);
    expect(q.z).toBeCloseTo(-0.2);
  });
});
