import { describe, expect, it } from "vitest";
import { rollRare } from "./drops";
import { seeded } from "./rng";

describe("rare drops", () => {
  it("maps a roll to the band it falls in", () => {
    expect(rollRare(() => 0.000005)).toBe("secret");
    expect(rollRare(() => 0.00005)).toBe("mythic");
    expect(rollRare(() => 0.0005)).toBe("legendary");
    expect(rollRare(() => 0.5)).toBeUndefined();
  });

  it("is about 0.111% over many seeded rolls", () => {
    const rng = seeded(7);
    let hits = 0;
    for (let i = 0; i < 200_000; i++) if (rollRare(rng)) hits++;
    expect(hits / 2000).toBeGreaterThan(0.07);
    expect(hits / 2000).toBeLessThan(0.16);
  });
});
