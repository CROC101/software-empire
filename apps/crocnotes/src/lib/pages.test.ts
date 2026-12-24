import { describe, expect, it } from "vitest";
import { MAX_PAGES, newDoc, toDoc } from "./doc";

describe("added pages", () => {
  it("keeps a sane page count from stored data", () => {
    const doc = newDoc();
    const pages = (raw: unknown) => toDoc({ ...doc, pages: raw }).pages;
    expect(pages(3)).toBe(3);
    expect(pages(undefined)).toBe(1);
    expect(pages(-2)).toBe(1);
    expect(pages(2.5)).toBe(1);
    expect(pages(1e9)).toBe(MAX_PAGES);
  });
});
