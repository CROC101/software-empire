import { expect, test } from "vitest";
import { withBoxes } from "./compose";
import { LOOK, write } from "./ink";

test("a text box is written inside its page, at its place", () => {
  const page = write("", LOOK).pages[0] ?? "";
  const svg = withBoxes(page, [{ id: "a", page: 0, x: 120, y: 300, text: "ก" }], LOOK);
  expect(svg).toMatch(/<svg x="120" y="242"[^]*<use [^]*<\/svg><\/svg>$/);
});
