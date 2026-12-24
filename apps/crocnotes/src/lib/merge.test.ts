import { describe, expect, it } from "vitest";
import { merge } from "./merge";
import { kept, type Item } from "./trash";

const at = (id: string, updatedAt: number): Item => ({ id, updatedAt, deletedAt: null });
const copy = (item: Item) => ({ ...item, id: `${item.id}-copy` });
const ids = (items: Item[]) => items.map((item) => item.id);

describe("merge", () => {
  it("sends what only this browser has and takes what only the account has", () => {
    const out = merge([at("a", 1)], [at("b", 2)], {}, copy);
    expect(ids(out.items)).toEqual(["a", "b"]);
    expect(ids(out.push)).toEqual(["a"]);
    expect(out.remove).toEqual([]);
  });

  it("does not bring back what was removed on either side", () => {
    const out = merge([at("a", 1)], [at("b", 2)], { a: 1, b: 2 }, copy);
    expect(out.items).toEqual([]);
    expect(out.push).toEqual([]);
    expect(out.remove).toEqual(["b"]);
  });

  it("takes the side that changed", () => {
    expect(merge([at("a", 1)], [at("a", 5)], { a: 1 }, copy).items).toEqual([at("a", 5)]);
    expect(merge([at("a", 5)], [at("a", 1)], { a: 1 }, copy).push).toEqual([at("a", 5)]);
  });

  it("keeps the losing version as a copy when both changed", () => {
    const out = merge([at("a", 5)], [at("a", 7)], { a: 1 }, copy);
    expect(out.items).toEqual([at("a", 7), at("a-copy", 5)]);
    expect(out.push).toEqual([at("a-copy", 5)]);
  });
});

describe("trash", () => {
  it("drops what has been there for seven days", () => {
    const now = 10 * 86_400_000;
    const gone = { ...at("old", 0), deletedAt: now - 8 * 86_400_000 };
    const waiting = { ...at("new", 0), deletedAt: now - 86_400_000 };
    expect(ids(kept([gone, waiting, at("live", 0)], now))).toEqual(["new", "live"]);
  });
});
