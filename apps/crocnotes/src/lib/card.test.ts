import { expect, test } from "vitest";
import { countdown, occasion, DESIGN_KEYS, drawCard, MAX_GREETING, toCard } from "./card";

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
      const marks = letters(drawCard(toCard({ design, text, to: "น้องมะลิ", from: "พี่" })).svg);
      expect(marks.length).toBeGreaterThan(0);
      for (const { x, y } of marks) {
        expect(x).toBeGreaterThan(30);
        expect(x).toBeLessThan(570);
        expect(y).toBeGreaterThan(560);
        expect(y).toBeLessThan(830);
      }
    }
  }
}, 30_000); // draws every design; slow when the whole suite runs at once

test("a broken card in storage becomes a usable one", () => {
  expect(toCard({ design: "constructor", text: 5, seed: "x" })).toEqual(toCard(null));
});

test("a card saved before names and sliders existed still opens", () => {
  expect(toCard({ design: "krathong", text: "เดิม", seed: 4 })).toEqual({
    design: "krathong",
    text: "เดิม",
    seed: 4,
    to: "",
    from: "",
    rough: 45,
    gap: 0,
    fit: "cover",
    zoom: 100,
    x: 0,
    y: 0,
    veil: 85,
    updatedAt: 0,
  });
});

test("what a person types never reaches the SVG as markup", () => {
  const hostile = '<script>alert(1)</script>"><image href=x>';
  const { svg } = drawCard(toCard({ text: hostile, to: hostile, from: hostile }));
  expect(svg).not.toContain("<script");
  expect(svg).not.toContain("href=x");
});

test("the countdown leaves out a part that is zero", () => {
  const hour = 3_600_000;
  expect(countdown(24 * hour)).toBe("คริสต์มาสปีนี้เหลืออีก 1 วัน");
  expect(countdown(25 * hour)).toBe("คริสต์มาสปีนี้เหลืออีก 1 วัน 1 ชั่วโมง");
  expect(countdown(5 * hour)).toBe("คริสต์มาสปีนี้เหลืออีก 5 ชั่วโมง");
});

test("the season follows the date", () => {
  expect(occasion(new Date(2026, 11, 24))).toBe("christmas");
  expect(occasion(new Date(2027, 0, 1))).toBe("newyear");
  expect(occasion(new Date(2027, 2, 1))).toBeNull();
});
