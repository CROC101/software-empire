import { expect, it } from "vitest";
import { fileName, NAME } from "./name";

it("names a file after the first line of the note", () => {
  expect(fileName("  สรุป: บทที่ 1/2\nเนื้อหา")).toBe("สรุป  บทที่ 1 2");
  expect(fileName("  ")).toBe(NAME);
  expect(fileName(`${"ก".repeat(39)}🐊 ต่อ`)).toBe(`${"ก".repeat(39)}🐊`);
});
