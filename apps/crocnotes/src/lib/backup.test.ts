import { describe, expect, it } from "vitest";
import { backup, restore } from "./backup";
import { toShelf } from "./docs";
import { toHands } from "./hands";
import { toPhoto, toSettings } from "./settings";

describe("backup", () => {
  it("adds only what is missing and never replaces", () => {
    const mine = { hands: toHands(null), shelf: toShelf(null) };
    const other = { hands: toHands(null), shelf: toShelf(null) };
    const file = backup(other.hands, other.shelf, null);

    const once = restore(mine.hands, mine.shelf, file);
    expect(once.added).toBe(2);
    expect(once.card).toBeNull();
    expect(once.shelf.docs).toEqual(expect.arrayContaining(mine.shelf.docs));
    expect(once.shelf.active).toBe(mine.shelf.active);
    expect(restore(once.hands, once.shelf, file).added).toBe(0);
  });

  it("refuses a file of something else", () => {
    const shelf = toShelf(null);
    expect(() => restore(toHands(null), shelf, "{}")).toThrow();
    expect(() => restore(toHands(null), shelf, "null")).toThrow();
  });
});

describe("look settings", () => {
  it("falls back when stored values are unknown", () => {
    expect(toSettings({ skin: "x", motion: 1, backdrop: "grid" })).toMatchObject({
      skin: "paper",
      motion: "full",
      backdrop: "grid",
      snow: true,
    });
  });

  it("only lets a JPEG data URL through", () => {
    expect(toPhoto("data:image/jpeg;base64,AAAA")).toBe("data:image/jpeg;base64,AAAA");
    expect(toPhoto('data:image/jpeg;base64,AA");x:url("//evil')).toBe("");
  });
});
