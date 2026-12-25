import { describe, expect, it } from "vitest";
import { boundsOf, CARD_RATIO, LAYOUT } from "./layout";
import { SPREAD_IDS, SPREADS } from "./reading";

describe("spread layouts", () => {
  it.each(SPREAD_IDS)("%s has a place for every position, inside its bounds", (id) => {
    expect(LAYOUT[id]).toHaveLength(SPREADS[id].positions.length);
    const b = boundsOf(id);
    for (const { x, y } of LAYOUT[id]) {
      expect(x).toBeGreaterThanOrEqual(b.x);
      expect(x).toBeLessThanOrEqual(b.x + b.w);
      expect(y).toBeGreaterThanOrEqual(b.y);
      expect(y).toBeLessThanOrEqual(b.y + b.h);
    }
  });

  it("lays cards side by side: only the crossing card touches another", () => {
    for (const id of SPREAD_IDS)
      LAYOUT[id].forEach((a, i) => {
        LAYOUT[id].slice(i + 1).forEach((b) => {
          if (a.crossed || b.crossed) return;
          expect(Math.abs(a.x - b.x) >= 1 || Math.abs(a.y - b.y) >= CARD_RATIO).toBe(true);
        });
      });
  });
});
