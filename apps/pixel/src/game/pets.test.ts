import { describe, expect, it } from "vitest";
import { hatchTier } from "./pets";
import { buy, buyEgg, claimCodex, claimDaily, newSave } from "./save";
import { seeded } from "./rng";

describe("pets, codex, shop", () => {
  it("hatch bands", () => {
    expect(hatchTier(() => 0.000005)).toBe("secret");
    expect(hatchTier(() => 0.00005)).toBe("mythic");
    expect(hatchTier(() => 0.005)).toBe("legend");
    expect(hatchTier(() => 0.1)).toBe("epic");
    expect(hatchTier(() => 0.9)).toBe("rare");
  });
  it("egg costs gems and adds a pet", () => {
    const s = { ...newSave(), gems: 600 };
    const r = buyEgg(s, seeded(1));
    expect(r.save.gems).toBe(100);
    expect(Object.values(r.save.pets).reduce((a, b) => a + b, 0)).toBe(1);
    expect(buyEgg(r.save, seeded(2)).pet).toBeUndefined();
  });
  it("codex pays once per step, shop and daily", () => {
    const s = newSave();
    const c = claimCodex(s);
    expect(c.codex).toBe(1);
    expect(claimCodex(c).codex).toBe(1);
    const b = buy({ ...s, gems: 300 }, "scroll");
    expect(b.scrolls).toBe(s.scrolls + 1);
    expect(b.gems).toBe(0);
    const d = claimDaily(s, "2026-12-10");
    expect(claimDaily(d, "2026-12-10").gems).toBe(d.gems);
  });
});
