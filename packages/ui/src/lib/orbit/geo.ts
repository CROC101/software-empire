/**
 * One flat map for the whole flight: kilometres on a Lambert azimuthal plane centred on the end of the journey, the
 * bridge over the Ping river. Equal area over the hemisphere we ever see, and exact (tiny numbers) where we land.
 */
export const R = 6371;
export const HOME = { lon: 99.0045, lat: 18.788 };

export type Vec2 = [x: number, y: number];
export type Vec3 = [x: number, y: number, z: number];

const RAD = Math.PI / 180;
const [sinLat, cosLat] = [Math.sin(HOME.lat * RAD), Math.cos(HOME.lat * RAD)];

/** Unit vector in the home frame: x east, y north, z up at home. */
export function unit(lon: number, lat: number): Vec3 {
  const l = (lon - HOME.lon) * RAD;
  const f = lat * RAD;
  const c = Math.cos(f) * Math.cos(l);
  return [
    Math.cos(f) * Math.sin(l),
    Math.sin(f) * cosLat - c * sinLat,
    Math.sin(f) * sinLat + c * cosLat,
  ];
}

/** Longitude and latitude to map kilometres. */
export function toMap(lon: number, lat: number): Vec2 {
  const [x, y, z] = unit(lon, lat);
  const k = R * Math.sqrt(2 / Math.max(1e-6, 1 + z));
  return [x * k, y * k];
}

/** Columns: home frame to geographic frame (z = north pole, x = home meridian on the equator). */
export const GEO = [0, 1, 0, -sinLat, 0, cosLat, cosLat, 0, sinLat];

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const normalize = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];

/** Small seeded generator: the same flight gives the same picture every time. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal-distributed number from two uniform ones. */
export const gauss = (rnd: () => number) =>
  Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2831853 * rnd());
