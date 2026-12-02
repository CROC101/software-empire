export type Row = { key: string; kind: string; value: unknown };
/** A draft row; value null = back to the default in code (the live row goes on publish). */
export type DraftRow = { key: string; kind: string; value: unknown };

// jsonb comes back with its keys reordered, so compare with sorted keys
const canon = (v: unknown) =>
  JSON.stringify(v ?? null, (_, x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)))
      : x,
  );
export const same = (a: unknown, b: unknown) => canon(a) === canon(b);

/** What the page will be after publishing: the live rows with the draft on top. */
export function withDraft(live: Row[], draft: DraftRow[]): Row[] {
  const out = new Map(live.map((r) => [r.key, r]));
  for (const d of draft) {
    if (d.value == null) out.delete(d.key);
    else out.set(d.key, d);
  }
  return [...out.values()];
}

/** Wanted values that differ from what is live stay in the draft; ones equal to it leave the draft. */
export function plan<T extends DraftRow>(live: Row[], wanted: T[]) {
  const liveOf = new Map(live.map((r) => [r.key, r.value]));
  return {
    keep: wanted.filter((w) => !same(liveOf.get(w.key), w.value)),
    drop: wanted.filter((w) => same(liveOf.get(w.key), w.value)).map((w) => w.key),
  };
}
