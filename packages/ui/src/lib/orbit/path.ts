/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { R, clamp, cross, mix, normalize, smooth, toMap, type Vec2, type Vec3 } from "./geo";

/** From here on the room picture closes in around the view. */
export const ROOM_AT = 12.8;

type Key = readonly [
  t: number,
  /** Map kilometres under the camera. */
  at: Vec2,
  height: number,
  /** Degrees: compass direction, tilt up from straight down, turn to the side, roll, vertical field of view. */
  heading: number,
  pitch: number,
  yaw: number,
  roll: number,
  fov: number,
];

const KEYS: readonly Key[] = [
  [0, toMap(92, 3), 8600, 0, 15.5, -9.5, -7, 35],
  [3.4, toMap(96, 6.5), 6300, 0, 14.5, -7, -5, 35],
  [4.7, toMap(100.6, 9.6), 1500, 0, 13, -1, -2, 35],
  [5.7, toMap(100.55, 12.9), 520, -6, 24, 0, 0, 35],
  [6.8, toMap(99.35, 17.2), 170, -4, 33, 0, 0, 35],
  [7.5, [-1.5, -28], 58, 0, 21, 0, 0, 35],
  [8.2, [-2.6, -4.2], 17, 0, 12, 0, 0, 35],
  [9.2, [-2.1, -2.3], 8.6, 0, 14, 0, 0, 35],
  // Fastest where the city turns into the painted town, slow again among the lanterns.
  [10.2, [-0.4, -1.75], 1.6, 4, 43, 0, 0, 35],
  [11, [0, -0.92], 0.28, 2, 70, 0, 0, 35],
  [11.8, [0.012, -0.62], 0.085, 1, 81, 0, 0, 35],
  [12.8, [0.003, -0.44], 0.024, 0, 88, 0, 0, 35],
  [13.4, [0.001, -0.421], 0.0145, 0, 90, 0, 0, 35],
  [15.4, [0, -0.42], 0.014, 0, 90, 0, 0, 35],
];

/** Cubic through the keys without overshoot (Fritsch and Carlson), one channel at a time. */
function track(pick: (k: Key) => number) {
  const xs = KEYS.map((k) => k[0]);
  const ys = KEYS.map(pick);
  const d = xs.slice(1).map((x, i) => (ys[i + 1]! - ys[i]!) / (x - xs[i]!));
  const m = ys.map((_, i) => {
    const a = d[i - 1] ?? 0;
    const b = d[i] ?? 0;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t: number) => {
    let i = xs.findIndex((x) => x > t) - 1;
    if (i < 0) i = t <= xs[0]! ? 0 : xs.length - 2;
    const w = xs[i + 1]! - xs[i]!;
    const s = clamp((t - xs[i]!) / w);
    const a = ys[i]!;
    const b = ys[i + 1]!;
    return (
      a * (1 + 2 * s) * (1 - s) ** 2 +
      m[i]! * w * s * (1 - s) ** 2 +
      b * s * s * (3 - 2 * s) +
      m[i + 1]! * w * s * s * (s - 1)
    );
  };
}

const x = track((k) => k[1][0]);
const y = track((k) => k[1][1]);
const height = track((k) => Math.log(k[2]));
const [heading, pitch, yaw, roll, fov] = ([3, 4, 5, 6, 7] as const).map((i) => track((k) => k[i]));

export interface Camera {
  /** Kilometres above the ground. */
  h: number;
  up: Vec3;
  pos: Vec3;
  /** Columns right, up, back. */
  view: number[];
  /** Half height of the picture at distance one. */
  tan: number;
  moon: Vec3;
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

/**
 * Where the camera is at `t`; `lookX`, `lookY` turn it a little (pointer), in degrees. `wide` is how much of the turn
 * to the side a picture has room for: 1 beside a title, less on an upright screen, where Thailand would fall out of it.
 */
export function cameraAt(t: number, lookX = 0, lookY = 0, wide = 1): Camera {
  const h = Math.exp(height(t));
  const q: Vec2 = [x(t), y(t)];
  const r2 = (q[0] * q[0] + q[1] * q[1]) / (R * R);
  const k = Math.sqrt(Math.max(0, 1 - r2 / 4));
  const up: Vec3 = [(q[0] / R) * k, (q[1] / R) * k, 1 - r2 / 2];
  const pos: Vec3 = [up[0] * (R + h), up[1] * (R + h), h * up[2] - (R * r2) / 2];
  const east = normalize(cross([0, 1, 0], up));
  const north = cross(up, east);
  const [ahead, side] = turn(north, east, heading!(t));
  let right = side;
  let [front, top] = turn([-up[0], -up[1], -up[2]], ahead, pitch!(t) + lookY);
  [front, right] = turn(front, right, yaw!(t) * wide + lookX);
  [right, top] = turn(right, top, roll!(t));
  // The full moon climbs down to the place where the painting has it while we fall.
  const low = smooth(7, 11.5, t);
  return {
    h,
    up,
    pos,
    view: [...right, ...top, -front[0], -front[1], -front[2]],
    tan: Math.tan((fov!(t) / 2) * RAD),
    moon: sky(mix(62, 1.9, low), mix(38, 8, low)),
  };
}
