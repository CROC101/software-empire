import { describe, expect, it } from "vitest";
import { H, W } from "@/art/paint";
import { CHAPTERS, heroById } from "./data";
import { applyMod, emptyMod, loadMod, parseMod, SPRITES } from "./mod";
import { FX, SKILLS } from "./tuning";

describe("mod", () => {
  it("rejects bad colours and stray shapes", () => {
    expect(parseMod({ heroes: { kai: { look: { hair: "red" } } } })).toBeNull();
    expect(parseMod({ sprites: { kai: [[null]] } })).toBeNull();
    expect(loadMod({ getItem: () => "not json" })).toEqual(emptyMod());
  });

  it("lays edits over the data in place", () => {
    const row = Array.from({ length: W }, () => "#ff0000");
    const mod = parseMod({
      heroes: { kai: { name: "ทดสอบ", base: { atk: 999 }, look: { hair: "#123456" } } },
      chapters: { "0": { name: "ป่าใหม่" } },
      skills: { strike: { mult: 9 } },
      fx: { ring: false },
      sprites: { kai: Array.from({ length: H }, () => row) },
    });
    expect(mod).not.toBeNull();
    if (!mod) return;
    applyMod(mod);
    const kai = heroById("kai");
    expect(kai?.name).toBe("ทดสอบ");
    expect(kai?.base.atk).toBe(999);
    expect(kai?.look.hair).toBe("#123456");
    expect(CHAPTERS[0]?.name).toBe("ป่าใหม่");
    expect(SKILLS.strike.mult).toBe(9);
    expect(FX.ring).toBe(false);
    expect(SPRITES.kai?.[0]?.[0]).toBe("#ff0000");
  });
});
