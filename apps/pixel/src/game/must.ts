/** a value the game data guarantees (fixed lists, known ids); throws loudly if that ever breaks */
export function must<T>(v: T | undefined | null, what = "value"): T {
  if (v === undefined || v === null) throw new Error(`pixel: missing ${what}`);
  return v;
}
