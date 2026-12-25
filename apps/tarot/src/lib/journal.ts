import type { StoredReading } from "./api";
import { cardAt, DECK } from "./deck";
import { moonAt, type Moon } from "./moon";
import { SPREADS, TOPICS, type Drawn, type SpreadId, type Topic } from "./reading";

/** One reading as the journal writes it down, in Thai time. */
export interface Entry {
  id: string;
  /** the question, or what there is to remember it by */
  title: string;
  month: string;
  day: string;
  weekday: string;
  time: string;
  /** the whole date in words */
  date: string;
  moon: Moon;
  spread: SpreadId;
  topic: Topic;
  /** the kind of reading, as far as the title does not say it */
  kind: string[];
  cards: Drawn[];
  cost: number;
}

const thai = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", ...options });
  return (at: Date) => format.format(at);
};
const monthOf = thai({ month: "long", year: "numeric" });
const dayOf = thai({ day: "numeric" });
const weekdayOf = thai({ weekday: "narrow" });
const timeOf = thai({ hour: "2-digit", minute: "2-digit" });
const dateOf = thai({ weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const whenOf = (at: Date) => ({
  month: monthOf(at),
  day: dayOf(at),
  weekday: weekdayOf(at),
  time: timeOf(at),
  date: dateOf(at),
});

export function entryOf(r: StoredReading): Entry {
  const at = new Date(r.created_at);
  const spread = r.spread in SPREADS ? (r.spread as SpreadId) : "one";
  const { label } = SPREADS[spread];
  const cards = r.cards.map(({ id, reversed }) => ({
    card: DECK.find((d) => d.id === id) ?? cardAt(0),
    reversed,
  }));
  const only = cards.length === 1 ? cards[0]?.card.th : undefined;
  const title = r.question?.trim() || only || label;
  return {
    id: r.id,
    title,
    ...whenOf(at),
    moon: moonAt(at.getTime()),
    spread,
    topic: r.topic,
    kind: [label, TOPICS.find((t) => t.id === r.topic)?.label ?? ""].filter(
      (k) => k && k !== title,
    ),
    cards,
    cost: r.cost,
  };
}
