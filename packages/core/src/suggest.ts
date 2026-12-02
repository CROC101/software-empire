/**
 * Search suggestions that learn from the person typing, on their own device: no server, no key.
 *
 * Ranking = how well the text matches + what this person opens often (fading over time)
 * + what they opened after typing something like this before (query → pick associations).
 * The last part is a tiny online model: every pick is one training example, so the second
 * time someone types "ราค" the thing they chose last time is already on top, even when its
 * label does not contain those letters.
 *
 * Thai has no spaces between words, so text is cut into words with Intl.Segmenter.
 * Counts fade with a half-life, so old habits give way to new ones.
 */

export type SuggestItem = {
  id: string;
  /** Label first, then any keywords. */
  text: readonly (string | undefined)[];
};

type Decayed = { v: number; t: number };

export type SuggestMemory = {
  /** item id → how often it was opened */
  picks: Record<string, Decayed>;
  /** typed query → item id → how often that query ended in that item */
  assoc: Record<string, Record<string, Decayed>>;
  /** queries that ended in a pick, for completing what is being typed */
  queries: Record<string, Decayed>;
};

const DAY = 86_400_000;
const HALF_LIFE = 14 * DAY;
const MAX_QUERIES = 200;

export const emptyMemory = (): SuggestMemory => ({ picks: {}, assoc: {}, queries: {} });

const decay = (d: Decayed | undefined, now: number) =>
  d ? d.v * 0.5 ** (Math.max(0, now - d.t) / HALF_LIFE) : 0;

const bump = (d: Decayed | undefined, now: number): Decayed => ({ v: decay(d, now) + 1, t: now });

export const normalize = (s: string) =>
  s.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " ");

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter("th", { granularity: "word" })
    : undefined;

/** Words of a text; Thai is split by the browser's dictionary, everything else on spaces. */
export function words(text: string): string[] {
  const s = normalize(text);
  if (!s) return [];
  if (!segmenter) return s.split(/[\s/#.,·:–-]+/).filter(Boolean);
  return [...segmenter.segment(s)].filter((w) => w.isWordLike).map((w) => w.segment);
}

/** Edit distance, stopped early past `max`; for typos in Latin words. */
function within(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row.push(Math.min((prev[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost));
    }
    if (Math.min(...row) > max) return false;
    prev = row;
  }
  return (prev[b.length] ?? Infinity) <= max;
}

/** 0 (no match) .. ~1.3 (the label starts with the query). */
export function textScore(query: string, item: SuggestItem): number {
  const q = normalize(query);
  if (!q) return 0;
  const texts = item.text.filter((t): t is string => !!t).map(normalize);
  if (texts[0]?.startsWith(q)) return 1.3;
  if (texts.some((t) => t.includes(q))) return 1;
  // word by word: every typed word has to land somewhere
  const qWords = words(q);
  const itemWords = texts.flatMap(words);
  if (!qWords.length || !itemWords.length) return 0;
  let total = 0;
  for (const w of qWords) {
    let best = 0;
    for (const iw of itemWords) {
      if (iw.startsWith(w)) best = Math.max(best, 0.8);
      else if (iw.includes(w)) best = Math.max(best, 0.5);
      else if (/^[a-z]{4,}$/.test(w) && within(w, iw.slice(0, w.length + 1), 1))
        best = Math.max(best, 0.4);
    }
    if (!best) return 0;
    total += best;
  }
  return total / qWords.length;
}

/** How strongly past queries like this one led to the item. */
function learned(query: string, id: string, memory: SuggestMemory, now: number): number {
  const q = normalize(query);
  if (!q) return 0;
  let sum = 0;
  for (const [past, targets] of Object.entries(memory.assoc)) {
    // "ราค" learns from "ราคา", and "ราคาเว็บ" from "ราคา"
    if (past.startsWith(q) || q.startsWith(past)) sum += decay(targets[id], now);
  }
  return sum;
}

export type Ranked<T> = { item: T; score: number };

/**
 * Items for this query, best first. With no query: what this person opens most, so the panel
 * opens on their usual places. Items with no text match still show when they were picked for
 * a query like this before.
 */
export function rank<T extends SuggestItem>(
  items: readonly T[],
  query: string,
  memory: SuggestMemory,
  now = Date.now(),
): Ranked<T>[] {
  const empty = !normalize(query);
  return items
    .map((item, order) => {
      const habit = Math.log1p(decay(memory.picks[item.id], now));
      if (empty) return { item, score: habit, order };
      const text = textScore(query, item);
      const assoc = Math.log1p(learned(query, item.id, memory, now));
      if (!text && !assoc) return { item, score: 0, order };
      return { item, score: text + 0.6 * assoc + 0.25 * habit, order };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ item, score }) => ({ item, score }));
}

/**
 * The rest of what is probably being typed (ghost text), from this person's past searches
 * first, then from item labels. "" when nothing fits.
 */
export function complete(
  query: string,
  items: readonly SuggestItem[],
  memory: SuggestMemory,
  now = Date.now(),
): string {
  const q = normalize(query);
  if (!q) return "";
  let best = "";
  let bestScore = 0;
  for (const [past, d] of Object.entries(memory.queries)) {
    const s = decay(d, now) + 1;
    if (past.length > q.length && past.startsWith(q) && s > bestScore) {
      best = past;
      bestScore = s;
    }
  }
  if (!best) {
    for (const item of items) {
      const label = item.text[0] ? normalize(item.text[0]) : "";
      if (label.length > q.length && label.startsWith(q)) {
        best = label;
        break;
      }
    }
  }
  return best ? query + best.slice(q.length) : "";
}

/** Learn from one pick: this item was opened, after typing this query. Returns a new memory. */
export function learn(
  memory: SuggestMemory,
  id: string,
  query: string,
  now = Date.now(),
): SuggestMemory {
  const q = normalize(query);
  const next: SuggestMemory = {
    picks: { ...memory.picks, [id]: bump(memory.picks[id], now) },
    assoc: memory.assoc,
    queries: memory.queries,
  };
  if (q) {
    next.assoc = {
      ...memory.assoc,
      [q]: { ...memory.assoc[q], [id]: bump(memory.assoc[q]?.[id], now) },
    };
    next.queries = { ...memory.queries, [q]: bump(memory.queries[q], now) };
    // keep it small: drop the weakest queries
    const keys = Object.keys(next.queries);
    if (keys.length > MAX_QUERIES) {
      const weakest = keys
        .sort((a, b) => decay(next.queries[a], now) - decay(next.queries[b], now))
        .slice(0, keys.length - MAX_QUERIES);
      const drop = new Set(weakest);
      const keep = <V>(o: Record<string, V>) =>
        Object.fromEntries(Object.entries(o).filter(([k]) => !drop.has(k)));
      next.queries = keep(next.queries);
      next.assoc = keep(next.assoc);
    }
  }
  return next;
}

const isDecayed = (d: unknown): d is Decayed =>
  typeof d === "object" &&
  d !== null &&
  typeof (d as Decayed).v === "number" &&
  typeof (d as Decayed).t === "number";

/** Parse stored memory; anything broken or foreign becomes an empty memory. */
export function parseMemory(raw: string | null | undefined): SuggestMemory {
  try {
    const m: unknown = JSON.parse(raw ?? "");
    if (typeof m !== "object" || !m) return emptyMemory();
    const { picks, assoc: rawAssoc, queries } = m as Record<string, unknown>;
    const clean = <V>(o: unknown, ok: (v: unknown) => v is V) =>
      Object.fromEntries(
        Object.entries(typeof o === "object" && o ? o : {}).filter(([, v]) => ok(v)),
      ) as Record<string, V>;
    const assoc: SuggestMemory["assoc"] = {};
    for (const [q, t] of Object.entries(typeof rawAssoc === "object" && rawAssoc ? rawAssoc : {})) {
      assoc[q] = clean(t, isDecayed);
    }
    return { picks: clean(picks, isDecayed), assoc, queries: clean(queries, isDecayed) };
  } catch {
    return emptyMemory();
  }
}
