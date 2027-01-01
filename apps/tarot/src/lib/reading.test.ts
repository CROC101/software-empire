import { describe, expect, it } from "vitest";
import { cardAt, DECK } from "./deck";
import { bangkokDay, dailyCard, draw, interpret, secureIndex, SPREADS, yesNo } from "./reading";

describe("deck", () => {
  it("has 78 different cards, each with every meaning filled in", () => {
    expect(DECK).toHaveLength(78);
    expect(new Set(DECK.map((c) => c.id)).size).toBe(78);
    for (const c of DECK) {
      expect(c.th && c.en && c.up && c.rev && c.advice, c.id).toBeTruthy();
      expect(c.keywords.length, c.id).toBeGreaterThan(0);
    }
    expect(DECK.find((c) => c.id === "m04")?.en).toBe("The Emperor");
    expect(DECK.find((c) => c.id === "cups14")?.en).toBe("King of Cups");
  });
});

describe("daily card", () => {
  it("is the same all day for one person and changes with the day or the person", () => {
    const a = dailyCard("u1", "2026-11-06");
    expect(dailyCard("u1", "2026-11-06")).toEqual(a);
    const others = ["2026-11-07", "2026-11-08", "2026-11-09"].map(
      (d) => dailyCard("u1", d).card.id,
    );
    expect(others.some((id) => id !== a.card.id)).toBe(true);
  });

  it("counts days in Bangkok time", () => {
    // 17:30 UTC on the 5th is already 00:30 on the 6th in Bangkok
    expect(bangkokDay(new Date("2026-11-05T17:30:00Z"))).toBe("2026-11-06");
  });
});

describe("draw", () => {
  it("never repeats a card in one spread", () => {
    let seed = 1;
    const index = (below: number) => (seed = (seed * 16807) % 2147483647) % below;
    const cards = draw(10, index).map((d) => d.card.id);
    expect(new Set(cards).size).toBe(10);
  });

  it("draws unbiased indexes in range", () => {
    for (let i = 0; i < 200; i++) {
      const x = secureIndex(78);
      expect(Number.isInteger(x) && x >= 0 && x < 78).toBe(true);
    }
  });

  it("adds the topic lens after the card's own meaning", () => {
    const drawn = { card: cardAt(0), reversed: false };
    expect(interpret(drawn, "general")).toBe(cardAt(0).up);
    expect(interpret(drawn, "love")).toContain(cardAt(0).up);
    expect(interpret(drawn, "love").length).toBeGreaterThan(cardAt(0).up.length);
    expect(interpret(drawn, "love", [drawn])).toBe(cardAt(0).up);
  });
});

describe("spreads", () => {
  it("cost what tarot.spread_cost() charges in the database", () => {
    const costs = Object.fromEntries(Object.entries(SPREADS).map(([id, s]) => [id, s.cost]));
    expect(costs).toEqual({ one: 0, three: 0, yesno: 0, love: 10, celtic: 20 });
    expect(SPREADS.celtic.positions).toHaveLength(10);
    expect(SPREADS.love.positions).toHaveLength(5);
  });

  it("answers yes upright, not now reversed, and unsure for cards about waiting", () => {
    const sun = { card: cardAt(19), reversed: false };
    expect(yesNo(sun).answer).toBe("ใช่");
    expect(yesNo({ ...sun, reversed: true }).answer).toBe("ตอนนี้ยังไม่ใช่");
    expect(yesNo({ card: cardAt(12), reversed: false }).answer).toBe("ยังไม่ชัด");
  });
});
