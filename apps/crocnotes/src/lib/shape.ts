import { strokesOf } from "./nib";
import type { Point, Stroke } from "./pen";

const points = (d: string) => strokesOf(d, 4).flat() as Point[];
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = (n: number) => Math.round(n * 10) / 10;
const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
const path = (corners: Point[]) => corners.map((p, i) => `${i ? "L" : "M"}${at(p)}`).join("");

/** How far `p` is from the piece of line a to b. */
function off(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = dx * dx + dy * dy;
  const t = long ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / long)) : 0;
  return gap(p, [a[0] + t * dx, a[1] + t * dy]);
}

/** Keeps only the points where the line really turns (Ramer-Douglas-Peucker). */
export function corners(line: Point[], slack: number): Point[] {
  const [a, b] = [line[0] as Point, line.at(-1) as Point];
  let worst = 0;
  let cut = 0;
  line.forEach((p, i) => {
    const d = off(p, a, b);
    if (d > worst) [worst, cut] = [d, i];
  });
  if (worst <= slack) return [a, b];
  return [
    ...corners(line.slice(0, cut + 1), slack).slice(0, -1),
    ...corners(line.slice(cut), slack),
  ];
}

const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;

/** A rough line, ring, box or triangle made clean. Anything else comes back as it was drawn. */
export function tidy(d: string): string {
  const line = points(d);
  const [first, last] = [line[0], line.at(-1)];
  if (!first || !last || line.length < 3) return d;
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const [left, right, top, bottom] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const size = Math.hypot(right - left, bottom - top);
  if (size < 20) return d;
  if (gap(first, last) > size * 0.3) {
    const straight = line.every((p) => off(p, first, last) <= Math.max(4, gap(first, last) * 0.06));
    return straight ? path([first, last]) : d;
  }
  const [cx, cy, rx, ry] = [
    (left + right) / 2,
    (top + bottom) / 2,
    (right - left) / 2,
    (bottom - top) / 2,
  ];
  if (rx < 8 || ry < 8) return d;
  // start the search at the point farthest from the middle: that is a corner, if there is one
  const radius = line.map((p) => gap(p, [cx, cy]));
  const start = radius.indexOf(Math.max(...radius));
  const ring = [...line.slice(start), ...line.slice(0, start + 1)];
  const far = ring.map((p) => gap(p, ring[0] as Point));
  const half = far.indexOf(Math.max(...far));
  const slack = size * 0.07;
  const turns = [
    ...corners(ring.slice(0, half + 1), slack).slice(0, -1),
    ...corners(ring.slice(half), slack),
  ];
  const box = path([
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
    [left, top],
  ]);
  const toBox = mean(
    line.map(([x, y]) =>
      Math.min(Math.abs(x - left), Math.abs(x - right), Math.abs(y - top), Math.abs(y - bottom)),
    ),
  );
  const toRing = mean(line.map(([x, y]) => Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1)));
  if (turns.length === 4) return path([...turns.slice(0, 3), turns[0] as Point]);
  // a ring is tested first: its mean distance to the box is small too
  if (toRing > 0.06) return toBox < Math.min(rx, ry) * 0.12 ? box : d;
  const step = Math.PI / 8;
  const on = (angle: number, grow = 1): Point => [
    cx + rx * grow * Math.cos(angle),
    cy + ry * grow * Math.sin(angle),
  ];
  let ellipse = `M${at(on(0))}`;
  for (let i = 0; i < 16; i++)
    ellipse += `Q${at(on((i + 0.5) * step, 1 / Math.cos(step / 2)))} ${at(on((i + 1) * step))}`;
  return ellipse;
}

/** The lines on `page` that are mostly inside the loop drawn along `loop`. */
export function caught(strokes: Stroke[], page: number, loop: string): Stroke[] {
  const ring = points(loop);
  if (ring.length < 3) return [];
  const within = ([x, y]: Point) =>
    ring.reduce((inside, [ax, ay], i) => {
      const [bx, by] = ring.at(i - 1) as Point;
      const crosses = ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
      return crosses ? !inside : inside;
    }, false);
  return strokes.filter((stroke) => {
    if (stroke.page !== page) return false;
    const own = points(stroke.d);
    return own.filter(within).length * 2 > own.length;
  });
}

/** The same path moved by (dx, dy). */
export function shift(d: string, dx: number, dy: number): string {
  let isX = false;
  return d.replace(/-?[\d.]+/g, (n) => {
    isX = !isX;
    return String(round(Number(n) + (isX ? dx : dy)));
  });
}

/** The frame around some lines: left, top, width, height. */
export function frame(strokes: Stroke[]): [left: number, top: number, w: number, h: number] {
  const all = strokes.flatMap((stroke) => points(stroke.d));
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [left, top] = [Math.min(...xs) - 6, Math.min(...ys) - 6];
  return [left, top, Math.max(...xs) + 6 - left, Math.max(...ys) + 6 - top];
}

/** A drag that starts on the selection moves it; null when it started somewhere else. */
export function dragged(strokes: Stroke[], d: string): [dx: number, dy: number] | null {
  const line = points(d);
  const [from, to] = [line[0], line.at(-1)];
  if (!strokes.length || !from || !to) return null;
  const [left, top, w, h] = frame(strokes);
  const on = from[0] >= left && from[0] <= left + w && from[1] >= top && from[1] <= top + h;
  return on ? [to[0] - from[0], to[1] - from[1]] : null;
}
