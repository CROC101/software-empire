/**
 * Handwriting that nobody wrote: one number makes one writer with habits that stay the same
 * over every letter, and each letter is drawn a few times, never quite alike.
 */
import { builtInGlyph, LETTERS, type Glyph, type Hand, type Look } from "./ink";
import { strokesOf } from "./nib";
import { smooth, type Point } from "./pen";

/** What is kept of an invented hand: a few numbers, never the letters. */
export type Writer = {
  seed: number;
  /** a second writer this one takes after, by `share` of the way */
  mate?: number;
  share?: number;
  /** 0 neat to 1 quick */
  messy?: number;
  /** -1 square to 1 round */
  round?: number;
  /** degrees to the right */
  slant?: number;
  /** 0 light to 1 heavy */
  weight?: number;
};

export const RANGE = {
  messy: [0, 1],
  round: [-1, 1],
  slant: [-18, 22],
  weight: [0, 1],
} as const;

/** how many times each letter is drawn */
const TIMES = 3;

/** mulberry32, as in the engine */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

function born(seed: number) {
  const next = random(seed);
  const between = (from: number, to: number) => from + next() * (to - from);
  return {
    wide: between(0.72, 1.5),
    tall: between(0.74, 1.3),
    reach: between(0.55, 1.65),
    slant: between(-13, 21),
    round: between(-1, 1),
    messy: between(0.05, 1),
    weight: between(0, 1),
    head: between(0.35, 2.1),
    open: between(0, 1),
    tail: between(-0.8, 1.7),
    gap: between(-45, 85),
    bounce: between(0, 45),
  };
}

export type Habits = ReturnType<typeof born>;

export function habits({ seed, mate, share = 0.5, ...set }: Writer): Habits {
  const own = born(seed);
  if (mate !== undefined) {
    const other = born(mate);
    for (const key of Object.keys(own) as (keyof Habits)[]) {
      own[key] += (other[key] - own[key]) * share;
    }
  }
  return {
    ...own,
    messy: set.messy ?? own.messy,
    round: set.round ?? own.round,
    slant: set.slant ?? own.slant,
    weight: set.weight ?? own.weight,
  };
}

const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The little loop a Thai letter starts with: bigger, smaller or left open. */
function head(line: Point[], size: number, open: number): Point[] {
  const start = line[0] as Point;
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    walked += gap(line[i] as Point, line[i - 1] as Point);
    if (walked > 420) break;
    if (walked < 90 || gap(line[i] as Point, start) > 45) continue;
    const loop = line.slice(0, i + 1);
    const cx = loop.reduce((sum, p) => sum + p[0], 0) / loop.length;
    const cy = loop.reduce((sum, p) => sum + p[1], 0) / loop.length;
    const grown = loop.map(([x, y], at): Point => {
      // fades out toward the end of the loop, so the stem stays joined
      const k = 1 + (size - 1) * Math.min(1, (1 - at / i) * 3);
      return [cx + (x - cx) * k, cy + (y - cy) * k];
    });
    const cut = open > 0.6 ? Math.round(i * (open - 0.6) * 0.7) : 0;
    return [...grown.slice(cut), ...line.slice(i + 1)];
  }
  return line;
}

/** Carries the last stroke a little further, or stops it short. */
function tail(line: Point[], much: number): Point[] {
  const end = line.at(-1) as Point;
  const before = line.at(-4);
  if (!before) return line;
  const long = gap(end, before) || 1;
  if (much < 0) return line.slice(0, Math.max(3, line.length - Math.round(-much * 3)));
  const by = much * 55;
  return [
    ...line,
    [end[0] + ((end[0] - before[0]) / long) * by, end[1] + ((end[1] - before[1]) / long) * by],
  ];
}

/** Rounds the corners off, or sharpens them. */
function shape(line: Point[], round: number): Point[] {
  let out = line;
  const times = Math.round(Math.abs(round) * 3);
  for (let n = 0; n < times; n++) {
    const from = out;
    out = from.map((p, i): Point => {
      const a = from[i - 1];
      const b = from[i + 1];
      if (!a || !b) return p;
      const k = round > 0 ? 0.5 : -0.22;
      return [p[0] + ((a[0] + b[0]) / 2 - p[0]) * k, p[1] + ((a[1] + b[1]) / 2 - p[1]) * k];
    });
  }
  return out;
}

function letter(model: Glyph, me: Habits, seed: number): Glyph {
  const next = random(seed);
  const shake = (by: number) => (next() - 0.5) * 2 * by;
  const rough = 3 + me.messy * 17;
  const wide = me.wide * (1 + shake(0.02 + me.messy * 0.07));
  const tall = me.tall * (1 + shake(0.01 + me.messy * 0.05));
  const lean = Math.tan(((me.slant + shake(1 + me.messy * 4)) * Math.PI) / 180);
  const lift = shake(me.bounce * (0.3 + me.messy));
  const lines = strokesOf(model.d, 24).map((stroke) => {
    let line = stroke.length > 6 ? head(stroke, me.head, me.open) : stroke;
    line = shape(line, me.round);
    line = stroke.length > 4 ? tail(line, me.tail * (0.4 + me.messy) + shake(0.3)) : line;
    const [fx, fy] = [next() * 6.3, next() * 6.3];
    const [px, py] = [70 + next() * 90, 70 + next() * 90];
    const [dx, dy] = [shake(rough), shake(rough)];
    return line.map(([x, y]): Point => {
      const bx = x * wide + dx + rough * Math.sin(y / px + fx);
      // what sticks out above the body of a letter grows or shrinks on its own
      const up = model.w && y < -430 ? -430 + (y + 430) * me.reach : y;
      const by = up * tall + lift + dy + rough * Math.sin(x / py + fy);
      return [bx - by * lean, by];
    });
  });
  const width = Math.round((model.line ?? 42) * (0.62 + me.weight * 1.15));
  const all = lines.flat();
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const half = width / 2;
  return {
    d: lines.map((line) => smooth(line, 1)).join(""),
    w: model.w ? Math.max(80, Math.round(model.w * me.wide + me.gap + shake(me.messy * 18))) : 0,
    box: [
      Math.min(...xs) - half,
      Math.min(...ys) - half,
      Math.max(...xs) + half,
      Math.max(...ys) + half,
    ].map(Math.round),
    line: width,
    ...(model.up === undefined ? {} : { up: Math.round(model.up * me.wide) }),
  };
}

const made = new Map<string, Hand>();

/** Every letter the built-in hand has, as this writer draws it. */
export function invent(writer: Writer): Hand {
  const key = JSON.stringify(writer);
  const have = made.get(key);
  if (have) return have;
  const me = habits(writer);
  const hand: Hand = {};
  for (const [at, char] of LETTERS.entries()) {
    const model = builtInGlyph(char);
    if (!model?.line) continue;
    hand[char] = Array.from({ length: TIMES }, (_, n) =>
      letter(model, me, (writer.seed ^ Math.imul(at * TIMES + n + 1, 0x9e3779b1)) >>> 0),
    );
  }
  // the last few only: the page is redrawn on every key
  if (made.size >= 8) made.delete(made.keys().next().value as string);
  made.set(key, hand);
  return hand;
}

/** A writer from a file or from storage; anything odd is left out. */
export function toWriter(value: unknown): Writer | undefined {
  const raw = (typeof value === "object" && value ? value : {}) as Record<string, unknown>;
  const seed = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
  if (!seed(raw.seed)) return undefined;
  const writer: Writer = { seed: raw.seed };
  if (seed(raw.mate)) writer.mate = raw.mate;
  for (const [key, [from, to]] of Object.entries({ ...RANGE, share: [0, 1] as const })) {
    const n = raw[key];
    if (typeof n === "number" && n >= from && n <= to) writer[key as "messy"] = n;
  }
  return writer;
}

const STYLES: Record<Exclude<Look["croc"], "off">, Partial<Writer>> = {
  mixed: {},
  neat: { messy: 0.05 },
  quick: { messy: 0.9 },
  round: { round: 1 },
  square: { round: -1 },
  bold: { weight: 1 },
  light: { weight: 0 },
  leaning: { slant: 18 },
};

/**
 * One writer and two close relatives writing together, so a letter has nine shapes and the
 * page still looks like one person's. The same seed and style always give the same hand.
 */
export function crocHand(croc: Look["croc"], seed: number): Hand | undefined {
  if (croc === "off") return undefined;
  const own: Writer = { seed: seed >>> 0, ...STYLES[croc] };
  const hand: Hand = {};
  for (const step of [0, 1, 2]) {
    const writer = step ? { ...own, mate: (own.seed + step) >>> 0, share: 0.2 } : own;
    for (const [char, samples] of Object.entries(invent(writer))) {
      (hand[char] ??= []).push(...samples);
    }
  }
  return hand;
}
