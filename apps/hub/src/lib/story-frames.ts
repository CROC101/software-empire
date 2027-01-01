/** The film frame at scroll position `u`, counted in chapters: `stops[i]` is where chapter i starts. */
export function frameAt(stops: readonly number[], u: number): number {
  const last = stops.length - 1;
  const at = Math.min(Math.max(u, 0), last);
  const i = Math.min(Math.floor(at), last - 1);
  const from = stops[i] ?? 0;
  return from + ((stops[i + 1] ?? from) - from) * (at - i);
}

/** Frames coarse to fine (every 8th, 4th, 2nd, then all), so a quick scroll always has a picture near. */
export function loadOrder(count: number): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  const grain = (i: number) => [8, 4, 2, 1].findIndex((step) => i % step === 0);
  return all.sort((a, b) => grain(a) - grain(b) || a - b);
}
