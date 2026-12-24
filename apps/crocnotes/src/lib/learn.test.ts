import { describe, expect, it } from "vitest";
import { sheets, translator, words, wrap } from "./learn";

const measure = (s: string) => s.length * 30;

describe("learn", () => {
  it("wraps long lines, with or without spaces, losing nothing", () => {
    const thai = "สวัสดีตอนเช้าวันนี้อากาศดีมากเราไปเดินเล่นกันเถอะ";
    const lines = wrap(thai, "th", measure);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toBe(thai);
    expect(lines.every((l) => measure(l) <= 698)).toBe(true);
    expect(wrap("a".repeat(100), "en", measure).join("")).toBe("a".repeat(100));
  });
  it("escapes the text, turns Arabic round and adds pages", () => {
    expect(sheets(['<script>"&'], "en")[0]).not.toContain("<script>");
    expect(sheets(["مرحبا"], "ar")[0]).toContain('direction="rtl"');
    expect(
      sheets(
        Array.from({ length: 20 }, () => "x"),
        "en",
      ).length,
    ).toBeGreaterThan(1);
  });
  it("lists each word once, and says when nothing can translate", async () => {
    expect(words("go go now!", "en")).toEqual(["go", "now"]);
    expect(await translator("fr", "en")).toBeNull();
  });
});
