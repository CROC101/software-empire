import { expect, test } from "vitest";
import { MAX_TEXT, newDoc, swap } from "./doc";

test("swaps every match and stays inside the limit", () => {
  const doc = newDoc({ text: "กา กา" });
  expect(swap(doc, "กา", "ปลา").text).toBe("ปลา ปลา");
  expect(swap(doc, "", "x").text).toBe("กา กา");
  expect(swap(doc, "กา", "x".repeat(MAX_TEXT)).text).toHaveLength(MAX_TEXT);
});
