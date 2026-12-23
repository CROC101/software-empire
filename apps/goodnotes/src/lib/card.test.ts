import { expect, test } from "vitest";
import { DESIGN_KEYS, drawCard, MAX_GREETING, toCard } from "./card";

/** Where the letters end up on the card. */
function letters(svg: string) {
  const [, left, top, scale] =
    /<g transform="translate\(([\d.-]+) ([\d.-]+)\) scale\(([\d.]+)\)"/.exec(svg) ?? [];
  const own = svg.slice(svg.lastIndexOf('<svg overflow="visible"'));
  return [...own.matchAll(/translate\(([\d.-]+) ([\d.-]+)\)/g)].map(([, x, y]) => ({
    x: Number(left) + Number(x) * Number(scale),
    y: Number(top) + Number(y) * Number(scale),
  }));
}

test("a short, a long and a tall greeting all stay on the paper of every card", () => {
  const texts = ["", "ดี", "สุขสันต์ทุกวัน ".repeat(20).slice(0, MAX_GREETING), "ก\n".repeat(80)];
  for (const design of DESIGN_KEYS) {
    for (const text of texts) {
      const marks = letters(drawCard({ design, text, seed: 1 }).svg);
      expect(marks.length).toBeGreaterThan(0);
      for (const { x, y } of marks) {
        expect(x).toBeGreaterThan(30);
        expect(x).toBeLessThan(570);
        expect(y).toBeGreaterThan(560);
        expect(y).toBeLessThan(830);
      }
    }
  }
});

test("a broken card in storage becomes a usable one", () => {
  expect(toCard({ design: "constructor", text: 5, seed: "x" })).toEqual(toCard(null));
});
