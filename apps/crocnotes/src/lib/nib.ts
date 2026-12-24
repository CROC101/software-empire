/**
 * Pen lines in, ink out: the filled shape a soft nib would leave, thin where it lands and lifts,
 * heavier in turns and on the way down. Pure numbers, shared by the page and the Worker.
 */
type Point = [number, number];

/** The strokes of an M/L/Q path as points about `step` apart. */
export function strokesOf(d: string, step = 16): Point[][] {
  const out: Point[][] = [];
  for (const [, command, args] of d.matchAll(/([MLQ])([^MLQ]*)/g)) {
    const n = (args ?? "").trim().split(/\s+/).map(Number);
    const to: Point = [n[n.length - 2] ?? 0, n[n.length - 1] ?? 0];
    const line = out[out.length - 1];
    const from = line?.[line.length - 1];
    if (command === "M" || !line || !from) {
      out.push([to]);
      continue;
    }
    const [cx, cy]: Point =
      command === "Q" ? [n[0] ?? 0, n[1] ?? 0] : [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const steps = Math.max(
      1,
      Math.ceil(
        (Math.hypot(cx - from[0], cy - from[1]) + Math.hypot(to[0] - cx, to[1] - cy)) / step,
      ),
    );
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      line.push([a * from[0] + b * cx + c * to[0], a * from[1] + b * cy + c * to[1]]);
    }
  }
  return out;
}

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/**
 * `width` is the usual thickness. `press` (0..1, spread over the whole path by length) is what a
 * real pen reported; without it the weight comes from the shape of the line. `seed` moves the
 * slow swell of the ink, so two copies of a letter are not equally heavy in the same places.
 */
export function nib(d: string, width: number, seed = 0, press?: number[]) {
  // a letter is drawn in thousandths of an em, a line on the page in pixels
  const strokes = strokesOf(d, width * 0.4);
  const fine = width < 10 ? 10 : 1;
  const long = strokes.map((line) =>
    line.reduce((sum, p, i) => sum + (i ? distance(line[i - 1] as Point, p) : 0), 0),
  );
  const total = long.reduce((a, b) => a + b, 0) || 1;
  const phase = (seed % 6283) / 1000;
  let done = 0;
  let out = "";
  for (const [k, line] of strokes.entries()) {
    const length = long[k] ?? 0;
    // a dot or a tick is one touch: nothing to taper
    const short = length < width * 2;
    let at = 0;
    const left: Point[] = [];
    const right: Point[] = [];
    const radius: number[] = [];
    const heading: number[] = [];
    for (const [i, p] of line.entries()) {
      const before = line[Math.max(0, i - 1)] as Point;
      const after = line[Math.min(line.length - 1, i + 1)] as Point;
      at += distance(before, p);
      const angle = Math.atan2(after[1] - before[1], after[0] - before[0]);
      const turn = Math.abs(
        Math.atan2(
          (p[0] - before[0]) * (after[1] - p[1]) - (p[1] - before[1]) * (after[0] - p[0]),
          (p[0] - before[0]) * (after[0] - p[0]) + (p[1] - before[1]) * (after[1] - p[1]),
        ),
      );
      let heavy = 1 + 0.22 * clamp(turn * 1.6) + 0.14 * Math.sin(angle);
      if (press?.length) {
        const spot = ((done + at) / total) * (press.length - 1);
        const low = press[Math.floor(spot)] ?? 0.5;
        const high = press[Math.ceil(spot)] ?? low;
        heavy = 0.45 + 1.1 * (low + (high - low) * (spot % 1));
      }
      const swell = 1 + 0.09 * Math.sin((done + at) / (width * 3) + phase);
      const taper = short
        ? 1
        : Math.min(1, 0.62 + at / (width * 3), 0.34 + (length - at) / (width * 4));
      const r = (width / 2) * heavy * swell * taper;
      const [nx, ny] = [-Math.sin(angle) * r, Math.cos(angle) * r];
      left.push([p[0] + nx, p[1] + ny]);
      right.push([p[0] - nx, p[1] - ny]);
      radius.push(r);
      heading.push(angle);
    }
    done += length;
    const cap = (i: number, from: number): Point[] => {
      const p = line[i] as Point;
      return [1, 2, 3, 4, 5].map((s) => {
        const a = from + (s * Math.PI) / 6;
        return [p[0] + Math.cos(a) * (radius[i] ?? 0), p[1] + Math.sin(a) * (radius[i] ?? 0)];
      });
    };
    const last = line.length - 1;
    // down one side, round the end, back up the other side, round the start
    const ring = [
      ...left,
      ...cap(last, (heading[last] ?? 0) + Math.PI / 2).reverse(),
      ...right.reverse(),
      ...cap(0, (heading[0] ?? 0) - Math.PI / 2).reverse(),
    ];
    out += shape(ring, fine);
  }
  return out;
}

/** A closed outline, written as short steps from point to point to keep the page small. */
function shape(ring: Point[], fine: number) {
  let [x, y] = [0, 0];
  let d = "";
  for (const [i, p] of ring.entries()) {
    const [nx, ny] = [Math.round(p[0] * fine), Math.round(p[1] * fine)];
    d += i === 0 ? `M${nx / fine} ${ny / fine}l` : ` ${(nx - x) / fine} ${(ny - y) / fine}`;
    [x, y] = [nx, ny];
  }
  return `${d}z`;
}
