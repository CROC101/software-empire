import { describe, expect, it } from "vitest";
import { addSet, blend, newSet, toHands } from "./hands";

const mine = { adv: 1, d: "M0 0", box: [0, 0, 1, 1] } as never;

describe("blend", () => {
  const recorded = addSet(toHands(null), newSet("mine", { ก: [mine] }));

  it("writes with a made-up set even when other sets already have every letter", () => {
    const hands = addSet(recorded, { ...newSet("made"), writer: { seed: 5 } });
    expect(blend(hands).ก).toBeDefined();
    expect(blend(hands).ก).not.toContain(mine);
  });
  it("mixes a made-up set with recorded letters only when both are chosen", () => {
    const made = { ...newSet("made"), writer: { seed: 5 } };
    const hands = addSet(recorded, made);
    const ids = hands.sets.map((set) => set.id);
    expect(blend(hands, ids).ก).toContain(mine);
  });
});
