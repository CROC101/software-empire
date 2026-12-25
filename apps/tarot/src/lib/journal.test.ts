import { describe, expect, it } from "vitest";
import { entryOf } from "./journal";

const stored = {
  id: "7a0f0000-0000-4000-8000-000000000001",
  spread: "three",
  topic: "work",
  question: " ย้ายทีมดีไหม ",
  cards: [{ id: "m14", reversed: true }],
  cost: 0,
  // half an hour past midnight in Thailand, still the day before in London
  created_at: "2026-12-23T17:30:00+00:00",
} as const;

describe("entryOf", () => {
  it("writes the date in Thai time and the moon of that night", () => {
    const entry = entryOf({ ...stored, cards: [...stored.cards] });
    expect(entry).toMatchObject({ day: "24", weekday: "พฤ", time: "00:30", month: "ธันวาคม 2569" });
    // full moon on 24 December 2026, 01:28 UTC
    expect(entry.moon.percent).toBe(100);
  });

  it("names the entry by its question, else by its only card, else by its spread", () => {
    const base = { ...stored, cards: [...stored.cards] };
    expect(entryOf(base).title).toBe("ย้ายทีมดีไหม");
    const quiet = entryOf({ ...base, question: null });
    expect(quiet.title).toBe(quiet.cards[0]?.card.th);
    const two = [...base.cards, { id: "m01", reversed: false }];
    const spread = entryOf({ ...base, question: "", cards: two });
    expect(spread.title).toBe("สามใบ");
    // the title already says which spread it was
    expect(spread.kind).toEqual(["การงาน"]);
  });

  it("keeps an entry readable when its spread or a card is unknown to this version", () => {
    const odd = entryOf({ ...stored, spread: "old", cards: [{ id: "x", reversed: false }] });
    expect(odd.spread).toBe("one");
    expect(odd.cards).toHaveLength(1);
  });
});
