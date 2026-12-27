/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { R, clamp, cross, normalize, toMap, type Vec2, type Vec3 } from "./geo";

/**
 * Where the camera stands: map kilometres under it, height in kilometres, then degrees: compass direction, tilt up from
 * straight down, turn to the side, roll, vertical field of view.
 */
type Pose = readonly [
  at: Vec2,
  height: number,
  heading: number,
  tilt: number,
  yaw: number,
  roll: number,
  fov: number,
];
/** A slow stretch in film seconds. Between two of them the camera hurries. */
interface Station {
  from: number;
  to: number;
  start: Pose;
  end: Pose;
}

/** Length of the film in seconds. */
export const END = 8.8;

const TIMES = [
  [0, 1.4],
  [2.4, 3.7],
  [4.95, 6.3],
  [7.3, 8.4],
] as const;
/** The flight comes to rest: its clock runs slower and slower in the last station. */
const LAST = TIMES[3][0];
const rest = (t: number) => t - (0.8 * Math.max(t - LAST, 0) ** 3) / (3 * (END - LAST) ** 2);
const stations = (poses: readonly (readonly [Pose, Pose])[]): Station[] =>
  poses.map(([start, end], i) => ({ from: TIMES[i]![0], to: TIMES[i]![1], start, end }));

const WIDE = stations([
  [
    [toMap(92, 3), 8600, 0, 15.5, -9.5, -7, 35],
    [toMap(93.5, 4.6), 7500, 0, 15, -8.5, -6, 35],
  ],
  [
    [toMap(100.4, 9.2), 1350, 0, 14, -1, -1.5, 35],
    [toMap(100.5, 10.6), 800, -3, 18, 0, 0, 35],
  ],
  [
    [[-1.75, -8.8], 13, 0, 34, 0, 0, 35],
    [[-1.8, -7.3], 10.8, 0, 34, 0, 0, 35],
  ],
  [
    [[0.05, -0.95], 0.24, -14, 74, 0, 0, 38],
    [[0.0, -0.62], 0.085, -17, 84, 0, 0, 38],
  ],
]);
const TALL = stations([
  [
    [toMap(97, 6), 9800, 0, 11, 0, -5, 46],
    [toMap(98, 7), 8600, 0, 11, 0, -4, 46],
  ],
  [
    [toMap(100.7, 9.4), 1700, 0, 9, 0, 0, 46],
    [toMap(100.7, 10.4), 1050, -2, 12, 0, 0, 46],
  ],
  [
    [[-1.85, -9.6], 16.5, 0, 30, 0, 0, 46],
    [[-1.9, -7.9], 13.6, 0, 30, 0, 0, 46],
  ],
  [
    [[0.05, -0.95], 0.24, -12, 77, 0, 0, 52],
    [[0.0, -0.62], 0.085, -15, 88, 0, 0, 52],
  ],
]);

/** Steady inside a station; between two of them speed and its change run on without a jerk (quintic). */
function glide(set: Station[], pick: (p: Pose) => number) {
  const slope = (s: Station) => (pick(s.end) - pick(s.start)) / (s.to - s.from);
  return (t: number) => {
    const i = Math.max(
      0,
      set.findLastIndex((s) => t >= s.from),
    );
    const a = set[i]!;
    const b = set[i + 1];
    if (t <= a.to || !b) return pick(a.start) + slope(a) * (t - a.from);
    const w = b.from - a.to;
    const s = (t - a.to) / w;
    const ease = s ** 3 * (10 - 15 * s + 6 * s * s);
    return (
      pick(a.end) * (1 - ease) +
      pick(b.start) * ease +
      slope(a) * w * (s - 6 * s ** 3 + 8 * s ** 4 - 3 * s ** 5) +
      slope(b) * w * (-4 * s ** 3 + 7 * s ** 4 - 3 * s ** 5)
    );
  };
}

/** The place follows the height, not the clock: so the fall aims at one spot. Cubic without overshoot (Fritsch, Carlson). */
function follow(set: Station[], pick: (p: Pose) => number) {
  const keys = set.flatMap((s) => [s.start, s.end]).reverse();
  const xs = keys.map((k) => k[1]);
  const ys = keys.map(pick);
  const d = xs.slice(1).map((x, i) => (ys[i + 1]! - ys[i]!) / (x - xs[i]!));
  const m = ys.map((_, i) => {
    const a = d[i - 1] ?? d[0]!;
    const b = d[i] ?? d.at(-1)!;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x: number) => {
    const i = clamp(
      xs.findLastIndex((v) => v <= x),
      0,
      xs.length - 2,
    );
    const w = xs[i + 1]! - xs[i]!;
    const s = clamp((x - xs[i]!) / w);
    return (
      ys[i]! * (1 + 2 * s) * (1 - s) ** 2 +
      m[i]! * w * s * (1 - s) ** 2 +
      ys[i + 1]! * s * s * (3 - 2 * s) +
      m[i + 1]! * w * s * s * (s - 1)
    );
  };
}

const flight = (set: Station[]) => ({
  x: follow(set, (p) => p[0][0]),
  y: follow(set, (p) => p[0][1]),
  height: glide(set, (p) => Math.log(p[1])),
  turns: ([2, 3, 4, 5, 6] as const).map((i) => glide(set, (p) => p[i])),
});
const FLIGHTS = { wide: flight(WIDE), tall: flight(TALL) };

export interface Camera {
  /** Kilometres above the ground. */
  h: number;
  up: Vec3;
  /** Kilometres, x east, y north, z up, from the ground at home. */
  pos: Vec3;
  /** Columns right, up, back. */
  view: number[];
  /** Half height of the picture at distance one. */
  tan: number;
}

const RAD = Math.PI / 180;
const turn = (a: Vec3, b: Vec3, angle: number): [Vec3, Vec3] => {
  const c = Math.cos(angle * RAD);
  const s = Math.sin(angle * RAD);
  return [
    [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s],
    [b[0] * c - a[0] * s, b[1] * c - a[1] * s, b[2] * c - a[2] * s],
  ];
};

/** Direction from compass angle and height above the horizon, both at home. */
export const sky = (azimuth: number, elevation: number): Vec3 => [
  Math.sin(azimuth * RAD) * Math.cos(elevation * RAD),
  Math.cos(azimuth * RAD) * Math.cos(elevation * RAD),
  Math.sin(elevation * RAD),
];

/** One value for each station, blended on the ways between them. */
export function between(t: number, values: readonly number[]): number {
  const i = Math.max(
    0,
    TIMES.findLastIndex(([from]) => t >= from),
  );
  const next = TIMES[i + 1];
  const s = next ? clamp((t - TIMES[i]![1]) / (next[0] - TIMES[i]![1])) : 0;
  const ease = s ** 3 * (10 - 15 * s + 6 * s * s);
  return values[i]! * (1 - ease) + (values[i + 1] ?? 0) * ease;
}

/** Where the camera is at film second `t`. */
export function cameraAt(t: number, tall: boolean): Camera {
  const f = FLIGHTS[tall ? "tall" : "wide"];
  const clock = rest(t);
  const h = Math.exp(f.height(clock));
  const q: Vec2 = [f.x(h), f.y(h)];
  const [heading, tilt, yaw, roll, fov] = f.turns.map((a) => a(clock)) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const r2 = (q[0] * q[0] + q[1] * q[1]) / (R * R);
  const k = Math.sqrt(Math.max(0, 1 - r2 / 4));
  const up: Vec3 = [(q[0] / R) * k, (q[1] / R) * k, 1 - r2 / 2];
  const pos: Vec3 = [up[0] * (R + h), up[1] * (R + h), h * up[2] - (R * r2) / 2];
  const east = normalize(cross([0, 1, 0], up));
  const north = cross(up, east);
  const [ahead, side] = turn(north, east, heading);
  let right = side;
  let [front, top] = turn([-up[0], -up[1], -up[2]], ahead, tilt);
  [front, right] = turn(front, right, yaw);
  [right, top] = turn(right, top, roll);
  return {
    h,
    up,
    pos,
    view: [...right, ...top, -front[0], -front[1], -front[2]],
    tan: Math.tan((fov / 2) * RAD),
  };
}

/** How many pixels the fastest corner of the picture moves from this frame to the next. */
export function speedAt(t: number, tall: boolean, width: number, height: number): number {
  const [a, b] = [cameraAt(t, tall), cameraAt(t + 1 / 60, tall)];
  const dot = (v: number[], w: number[], from = 0) =>
    v[0]! * w[from]! + v[1]! * w[from + 1]! + v[2]! * w[from + 2]!;
  const wide = width / height;
  const steps = [-1, 1].flatMap((x) =>
    [-1, 1].map((y) => {
      const ray = [0, 1, 2].map(
        (i) => a.view[i]! * x * a.tan * wide + a.view[i + 3]! * y * a.tan - a.view[i + 6]!,
      );
      // Where the corner meets the globe; past its edge a point far away.
      const from = [a.pos[0], a.pos[1], a.pos[2] + R];
      const [k, m] = [dot(ray, ray), dot(ray, from)];
      const root = m * m - k * (dot(from, from) - R * R);
      const far = root > 0 && m < 0 ? (-m - Math.sqrt(root)) / k : 1e5;
      const to = ray.map((v, i) => a.pos[i]! + v * far - b.pos[i]!);
      const depth = -dot(to, b.view, 6) * b.tan;
      return Math.hypot(
        (dot(to, b.view) / depth / wide - x) * width,
        (dot(to, b.view, 3) / depth - y) * height,
      );
    }),
  );
  return Math.max(...steps) / 2;
}
