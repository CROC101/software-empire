/** Apps that got their first commit on the same day share one node, like commits on a graph. */
export function buildDays(apps: readonly { name: string; since: string }[]) {
  const days = new Map<string, string[]>();
  for (const a of apps) days.set(a.since, [...(days.get(a.since) ?? []), a.name]);
  return [...days].map(([date, names]) => ({ date, names }));
}
