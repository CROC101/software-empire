/** x to the right, y up, both from -1 to 1. */
export type Point = readonly [number, number];

/** Spreads n points evenly along the lines somebody drew, and fits the drawing into the square. */
export function sparkle(lines: Point[][], n: number): Point[] {
  const all = lines.flat();
  if (!all.length) return [];
  const xs = all.map((p) => p[0]),
    ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const half = Math.max(x1 - x0, y1 - y0) / 2 || 1;
  const fit = ([x, y]: Point): Point => [(x - (x0 + x1) / 2) / half, (y - (y0 + y1) / 2) / half];
  const pieces = lines.flatMap((l) =>
    l.slice(1).map((b, i) => {
      const a = l[i] ?? b;
      return { a, b, long: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    }),
  );
  const total = pieces.reduce((s, p) => s + p.long, 0);
  if (!total) return all.slice(0, n).map(fit);
  const out: Point[] = [];
  let k = 0,
    before = 0;
  for (let i = 0; i < n; i++) {
    const want = ((i + 0.5) / n) * total;
    let piece = at(pieces, k);
    while (k < pieces.length - 1 && before + piece.long < want) {
      before += piece.long;
      piece = at(pieces, ++k);
    }
    const { a, b, long } = piece,
      t = long ? (want - before) / long : 0;
    out.push(fit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
  }
  return out;
}

const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number): Point[] =>
  Array.from({ length: 41 }, (_, i) => {
    const a = (from + ((to - from) * i) / 40) * Math.PI;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });

export const HEART: Point[][] = [
  Array.from({ length: 81 }, (_, i) => {
    const a = (i / 40) * Math.PI;
    return [
      16 * Math.sin(a) ** 3,
      13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a),
    ];
  }),
];

/** Capitals and digits as single strokes, one unit high: what a row of fireworks can still spell. */
const STROKES: Record<string, Point[][]> = {
  H: [
    [
      [0, -0.5],
      [0, 0.5],
    ],
    [
      [0.62, -0.5],
      [0.62, 0.5],
    ],
    [
      [0, 0],
      [0.62, 0],
    ],
  ],
  A: [
    [
      [0, -0.5],
      [0.37, 0.5],
      [0.74, -0.5],
    ],
    [
      [0.15, -0.12],
      [0.59, -0.12],
    ],
  ],
  P: [[[0, -0.5], [0, 0.5], ...arc(0.3, 0.22, 0.29, 0.28, 0.5, -0.5), [0, -0.06]]],
  Y: [
    [
      [0, 0.5],
      [0.35, 0],
      [0.7, 0.5],
    ],
    [
      [0.35, 0],
      [0.35, -0.5],
    ],
  ],
  N: [
    [
      [0, -0.5],
      [0, 0.5],
      [0.66, -0.5],
      [0.66, 0.5],
    ],
  ],
  E: [
    [
      [0.54, 0.5],
      [0, 0.5],
      [0, -0.5],
      [0.54, -0.5],
    ],
    [
      [0, 0.02],
      [0.46, 0.02],
    ],
  ],
  W: [
    [
      [0, 0.5],
      [0.24, -0.5],
      [0.48, 0.3],
      [0.72, -0.5],
      [0.96, 0.5],
    ],
  ],
  R: [
    [[0, -0.5], [0, 0.5], ...arc(0.3, 0.23, 0.28, 0.27, 0.5, -0.5), [0, -0.04]],
    [
      [0.3, -0.04],
      [0.6, -0.5],
    ],
  ],
  J: [[[0.42, 0.5], ...arc(0.21, -0.24, 0.21, 0.26, 0, -1)]],
  F: [
    [
      [0.5, 0.5],
      [0, 0.5],
      [0, -0.5],
    ],
    [
      [0, 0.02],
      [0.42, 0.02],
    ],
  ],
  B: [
    [
      [0, 0.02],
      [0, 0.5],
      ...arc(0.3, 0.26, 0.24, 0.24, 0.5, -0.5),
      [0, 0.02],
      [0, -0.5],
      ...arc(0.32, -0.24, 0.28, 0.26, -0.5, 0.5),
    ],
  ],
  M: [
    [
      [0, -0.5],
      [0, 0.5],
      [0.4, -0.25],
      [0.8, 0.5],
      [0.8, -0.5],
    ],
  ],
  U: [[[0, 0.5], ...arc(0.32, -0.2, 0.32, 0.3, 1, 2), [0.64, 0.5]]],
  L: [
    [
      [0, 0.5],
      [0, -0.5],
      [0.5, -0.5],
    ],
  ],
  G: [[...arc(0.38, 0, 0.38, 0.5, 0.25, 1.85), [0.74, -0.02], [0.44, -0.02]]],
  S: [[...arc(0.3, 0.24, 0.27, 0.26, 0.15, 1.5), ...arc(0.3, -0.25, 0.29, 0.25, 0.5, -0.85)]],
  O: [arc(0.38, 0, 0.38, 0.5, 0.5, 2.5)],
  C: [arc(0.38, 0, 0.38, 0.5, 0.25, 1.75)],
  T: [
    [
      [0, 0.5],
      [0.64, 0.5],
    ],
    [
      [0.32, 0.5],
      [0.32, -0.5],
    ],
  ],
  V: [
    [
      [0, 0.5],
      [0.34, -0.5],
      [0.68, 0.5],
    ],
  ],
  D: [[[0, -0.5], [0, 0.5], ...arc(0.24, 0, 0.42, 0.5, 0.5, -0.5), [0, -0.5]]],
  r: [
    [
      [0, -0.5],
      [0, 0.12],
    ],
    arc(0.25, -0.13, 0.25, 0.25, 1, 0.2),
  ],
  i: [
    [
      [0.2, -0.5],
      [0.2, 0.1],
    ],
    ...HEART.map((l) => l.map(([x, y]): Point => [0.2 + x * 0.012, 0.38 + y * 0.012])),
  ],
  1: [
    [
      [0, 0.28],
      [0.22, 0.5],
      [0.22, -0.5],
    ],
  ],
  2: [[...arc(0.31, 0.2, 0.31, 0.3, 0.95, -0.2), [0, -0.5], [0.64, -0.5]]],
  0: [arc(0.34, 0, 0.34, 0.5, 0.5, 2.5)],
  3: [[...arc(0.3, 0.25, 0.27, 0.25, 0.85, -0.5), ...arc(0.3, -0.25, 0.31, 0.25, 0.5, -0.85)]],
  4: [
    [
      [0.5, -0.5],
      [0.5, 0.5],
      [0, -0.2],
      [0.68, -0.2],
    ],
  ],
  5: [[[0.56, 0.5], [0.08, 0.5], [0.04, 0.04], ...arc(0.3, -0.18, 0.32, 0.32, 0.75, -0.8)]],
  6: [[...arc(0.62, -0.19, 0.62, 0.69, 0.6, 1), ...arc(0.32, -0.19, 0.32, 0.31, 1, 3)]],
  7: [
    [
      [0, 0.5],
      [0.62, 0.5],
      [0.2, -0.5],
    ],
  ],
  8: [arc(0.3, 0.26, 0.25, 0.24, 0, 2), arc(0.3, -0.24, 0.3, 0.26, 0, 2)],
  9: [[...arc(0.02, 0.19, 0.62, 0.69, 1.6, 2), ...arc(0.32, 0.19, 0.32, 0.31, 0, 2)]],
};

/** A word in those strokes, centred on 0. */
export function letters(word: string): Point[][] {
  const out: Point[][] = [];
  let x = 0;
  for (const c of word) {
    const lines = STROKES[c] ?? [];
    for (const l of lines) out.push(l.map(([a, b]): Point => [a + x, b]));
    x += Math.max(0, ...lines.flat().map(([a]) => a)) + 0.26;
  }
  return out.map((l) => l.map(([a, b]): Point => [a - (x - 0.26) / 2, b]));
}

export const CAT: Point[][] = [
  arc(0, 0, 0.8, 0.7, 0, 2),
  ...[-1, 1].flatMap((s): Point[][] => [
    [
      [s * 0.74, 0.28],
      [s * 0.7, 0.98],
      [s * 0.24, 0.68],
    ],
    arc(s * 0.3, 0.12, 0.09, 0.13, 0, 2),
    arc(s * 0.12, -0.2, 0.12, 0.12, 1, 2),
    [
      [s * 0.42, -0.1],
      [s * 1.12, 0.02],
    ],
    [
      [s * 0.42, -0.2],
      [s * 1.12, -0.26],
    ],
  ]),
];

/** The item at this place; past the end it starts again. */
export function at<T>(list: readonly T[], i: number): T {
  const item = list[i % list.length];
  if (item === undefined) throw new RangeError("nothing at " + String(i));
  return item;
}

export function pen(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2D canvas");
  return c;
}
