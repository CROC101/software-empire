import { expect, test } from "vitest";
import { boxSheets, withBoxes } from "./compose";
import { LOOK, write } from "./ink";

test("a text box is written inside its page, at its place", () => {
  const page = write("", LOOK).pages[0] ?? "";
  const svg = withBoxes(page, [{ id: "a", page: 0, x: 120, y: 300, text: "ก" }], LOOK);
  expect(svg).toMatch(/<svg x="120" y="242"[^]*<use [^]*<\/svg><\/svg>$/);
});

test("a box that runs past the bottom carries on over the page", () => {
  const box = { id: "a", page: 0, x: 40, y: 1050, text: "ก\nข\nค\nง" };
  const sheets = boxSheets(box, LOOK);
  expect(sheets.length).toBeGreaterThan(1);
  expect(withBoxes("<svg></svg>", [box], LOOK, undefined, 1)).toContain('<svg x="40" y="0"');
});
