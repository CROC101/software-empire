import { describe, expect, it } from "vitest";
import { remember, travel } from "./history";

const empty = { past: [] as string[], future: [] as string[] };

describe("history", () => {
  it("goes back to what a paste replaced, and forward again", () => {
    const kept = remember(empty, "old card", false);
    const back = travel(kept, "pasted", true);
    expect(back?.value).toBe("old card");
    expect(back && travel(back.history, "old card", false)?.value).toBe("pasted");
  });
  it("folds a burst into one step and drops redo on a new change", () => {
    const one = remember(empty, "a", false);
    expect(remember(one, "ab", true).past).toEqual(["a"]);
    expect(remember({ past: ["a"], future: ["z"] }, "b", false).future).toEqual([]);
  });
  it("stops at the ends and keeps 50 steps", () => {
    expect(travel(empty, "x", true)).toBeNull();
    let h = empty;
    for (let i = 0; i < 80; i++) h = remember(h, String(i), false);
    expect(h.past).toHaveLength(50);
    expect(h.past.at(-1)).toBe("79");
  });
});
