/** What the page needs before the engine is loaded: how long the flight is, and lengths for its ruler. */

/** Seconds from orbit to the desk. */
export const LENGTH = 15.4;

/** The largest of 1, 2 or 5 times a power of ten that is not longer than `metres`. */
export function roundLength(metres: number): number {
  const ten = 10 ** Math.floor(Math.log10(metres) + 1e-9);
  return ten * (metres / ten >= 5 ? 5 : metres / ten >= 2 ? 2 : 1);
}

export function lengthLabel(metres: number, en: boolean): string {
  const [n, unit] =
    metres > 999
      ? [metres / 1000, en ? "km" : "กม."]
      : metres > 0.99
        ? [metres, en ? "m" : "ม."]
        : [metres * 100, en ? "cm" : "ซม."];
  return `${Math.round(n).toLocaleString("en-US")} ${unit}`;
}

export interface Mark {
  /** 0..1 along the flight. */
  at: number;
  metres: number;
}

/** Slide rule: where on the way `length`, which shrinks from start to end, passes 1, 2, 3 ... 9 of every power of ten. */
export function rulerMarks(length: (t: number) => number, end: number): Mark[] {
  const first = length(0);
  const last = length(end);
  const marks: Mark[] = [];
  for (let k = Math.floor(Math.log10(first)); 10 ** (k + 1) > last; k--)
    for (let n = 9; n > 0; n--) {
      const metres = n * 10 ** k;
      if (metres > first || metres < last) continue;
      let from = 0;
      let to = end;
      for (let i = 0; i < 18; i++) {
        const half = (from + to) / 2;
        if (length(half) > metres) from = half;
        else to = half;
      }
      marks.push({ at: from / end, metres });
    }
  return marks;
}

/** Marks that carry a number: the powers of ten. */
export const isMajor = (metres: number) => Math.abs(Math.log10(metres) % 1) < 1e-6;
