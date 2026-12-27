/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { clamp, gauss, mix, random, smooth, toMap, type Vec2 } from "./geo";

/**
 * Chiang Mai as lists of things to draw. River, moat, main roads, temples and airport stand where they really are;
 * streets, houses, trees and lamps between them grow by rule, thick or thin as the lights that NASA sees there.
 * Kilometres, x east, y north, from the bridge over the Ping.
 */

/** Half width of the square that gets streets and houses. */
export const TOWN = 9;
const CELL = 0.003;
const SIDE = Math.round((2 * TOWN) / CELL);
/** What stands on a cell of the ground. */
const [ROAD, WATER, KEEP, HOUSE, MAIN] = [1, 2, 3, 4, 5];

const line = (text: string) =>
  text.split(" ").map((p) => {
    const [lat, lon] = p.split(",").map(Number) as [number, number];
    return toMap(99 + lon, 18 + lat);
  });
/** A smooth curve through the points: no road here was drawn with a ruler. */
const curve = (points: Vec2[], pieces = 8): Vec2[] => [
  points[0]!,
  ...points.slice(1).flatMap((b, i) => {
    const a = points[i]!;
    const p = points[i - 1] ?? a;
    const n = points[i + 2] ?? b;
    return Array.from({ length: pieces }, (_, k): Vec2 => {
      const s = (k + 1) / pieces;
      const at = (j: 0 | 1) =>
        a[j] +
        ((b[j] - p[j]) * s +
          (2 * p[j] - 5 * a[j] + 4 * b[j] - n[j]) * s * s +
          (3 * a[j] - p[j] - 3 * b[j] + n[j]) * s ** 3) /
          2;
      return [at(0), at(1)];
    });
  }),
];

/** Corners of the old town, clockwise from the north west. */
export const MOAT = line(".7953,-.0217 .7955,-.0065 .7810,-.0065 .7812,-.0215");
const PING = curve(
  [
    ...line("1.02,-.045 .95,-.02 .90,-.013 .868,-.018 .845,.0005 .825,-.007 .812,.002 .803,.0015"),
    [-0.03, 1.3],
    [-0.02, 0.54],
    [0, 0],
    [-0.012, -0.28],
    [-0.07, -0.75],
    [-0.02, -1.25],
    ...line(".768,.006 .756,-.003 .744,.002 .725,-.012 .70,-.015 .66,-.04 .60,-.06"),
  ],
  6,
);
/** Half width of the river. */
export const bank = (y: number) =>
  0.046 + 0.008 * Math.sin(y * 2.1 + 1) + 0.005 * Math.sin(y * 5.3);
export const RIVER = PING.map(([x, y]) => [x, y, bank(y)] as const);
/** Middle of the river where it passes `y`. */
export const riverAt = (y: number) => {
  const i = Math.max(
    1,
    RIVER.findIndex(([, v]) => v <= y),
  );
  const [a, b] = [RIVER[i - 1]!, RIVER[i]!];
  return mix(a[0], b[0], clamp((a[1] - y) / (a[1] - b[1])));
};

/** Mae Rim and Chiang Dao, San Sai, Doi Saket, San Kamphaeng, Lamphun, Hang Dong, the road to Huay Kaew, the superhighway. */
const RADIALS = [
  ".7953,-.012 .83,-.022 .87,-.03 .91,-.055 .99,-.066 1.12,-.058 1.25,-.045 1.37,-.035",
  ".7955,-.0065 .81,.005 .835,.012 .875,.02 .90,.013 .96,.03",
  ".7955,.0085 .80,.02 .83,.055 .87,.12 .90,.17 .95,.25 1.02,.34",
  ".788,-.0065 .788,.0045 .7855,.02 .765,.07 .745,.12 .742,.19 .77,.28",
  ".7810,-.0065 .772,.0095 .75,.012 .70,.015 .64,.02 .58,.01 .53,-.06",
  ".7812,-.0215 .765,-.031 .74,-.047 .69,-.08 .63,-.10 .52,-.17 .42,-.32",
  ".7953,-.0217 .8055,-.0325 .8105,-.053",
  ".86,-.044 .82,-.0405 .8055,-.0325 .8105,-.015 .8068,.018 .790,.0225 .765,.030 .74,.04 .68,.045 .62,.06 .57,.115 .50,.16 .45,.22 .38,.30 .30,.42",
].map(line);
const TEMPLE_ROAD = line(
  ".8105,-.053 .812,-.056 .809,-.0585 .8125,-.0605 .8135,-.064 .8095,-.0635 .8075,-.067 .811,-.069 .8115,-.072 .8085,-.0715 .806,-.0745 .8075,-.0765 .805,-.078",
);
/** The temple on the mountain. */
export const SUTHEP = line(".805,-.078")[0]!;
const RUNWAY = { x: -4.37, y: -2.34, half: 1.55, turn: 1.55 };
/** Temples of the town: latitude and longitude past 18 N 99 E, height of the chedi in metres. */
const WATS = line(
  ".787,-.0135 .7885,-.0183 .7937,-.011 .788,-.0322 .809,-.028 .7912,.0002 .7787,.0022 .7879,-.0012 .7883,-.0038 .7888,-.0052 .7845,-.0098 .7826,-.0145 .7912,-.0171 .7921,-.0152 .7869,-.0172 .7845,-.0185 .7842,.0062 .7822,.0068 .7805,-.0012 .7765,-.0105 .7995,.0028 .8012,-.0052 .7965,-.0052 .7762,-.0205 .7985,-.0175 .7902,-.0115 .7852,-.0135 .7829,-.0092",
);
/** Night bazaar, Tha Phae gate, Nimman, the malls on the ring and by the airport, the market by the river. */
const KNOTS = line(
  ".785,.0005 .7885,-.0045 .798,-.0325 .8075,.0175 .769,-.0245 .7905,-.0002 .816,-.0415 .7925,.0215 .7775,.0015 .795,.0035",
);

type Street = { points: Vec2[]; width: number; kind: 0 | 1 | 2 };

export interface Plan {
  /** ax ay bx by, heights of both ends, width, kind: 0 main road, 1 street, 2 lane, 3 moat, 4 runway. */
  roads: Float32Array;
  /** x y base turn, length depth height roof, kind + chance: 0 house, 1 shops, 2 hotel, 3 temple, 4 concrete, 5 gold. */
  houses: Float32Array;
  /** x y height, 1 gold or 0 brick, turn. */
  chedis: Float32Array;
  /** x y radius height chance. */
  trees: Float32Array;
  /** x y height strength, red green blue. */
  lamps: Float32Array;
  /** x y height, speed east and north, side of the road light: 1 white, 0 red, chance. */
  cars: Float32Array;
}

/** `lamp`: how bright the night is at a place, 0 to 1, from the satellite. */
export function createPlan(lamp: (x: number, y: number) => number): Plan {
  const rnd = random(5);
  const between = (a: number, b: number) => a + (b - a) * rnd();
  const grid = new Uint8Array(SIDE * SIDE);
  const cell = (x: number, y: number) => {
    const [i, j] = [Math.floor((x + TOWN) / CELL), Math.floor((y + TOWN) / CELL)];
    return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i;
  };
  /** Marks a turned rectangle; without `value` it asks if the place is free. */
  const box = (x: number, y: number, turn: number, w: number, d: number, value = 0) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [nu, nv] = [Math.ceil((w / CELL) * 1.4), Math.ceil((d / CELL) * 1.4)];
    for (let u = 0; u <= nu; u++)
      for (let v = 0; v <= nv; v++) {
        const [a, b] = [(u / nu - 0.5) * w, (v / nv - 0.5) * d];
        const k = cell(x + a * c - b * s, y + a * s + b * c);
        if (value) {
          if (k >= 0) grid[k] = value;
        } else if (k < 0 || grid[k]) return false;
      }
    return true;
  };

  /** Smooth chance from 0 to 1: gardens here, crowded lanes there. */
  const table = Array.from({ length: 4096 }, rnd);
  const quarter = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const at = (a: number, b: number) => table[((i + a) & 63) * 64 + ((j + b) & 63)]!;
    const u = smooth(0, 1, x - i);
    return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), smooth(0, 1, y - j));
  };
  const old = (x: number, y: number) =>
    x > MOAT[0]![0] - 0.03 &&
    x < MOAT[1]![0] + 0.03 &&
    y < MOAT[0]![1] + 0.03 &&
    y > MOAT[2]![1] - 0.03;
  // The way that streets run: like the main road next to them, square to it, or in between.
  const F = 150;
  const step = (2 * TOWN) / F;
  const flow = new Float32Array(F * F * 2);
  const pull = (x: number, y: number): Vec2 => {
    const [a, b] = [(x + TOWN) / step - 0.5, (y + TOWN) / step - 0.5];
    const [i, j] = [clamp(Math.floor(a), 0, F - 2), clamp(Math.floor(b), 0, F - 2)];
    const at = (k: number) =>
      mix(
        mix(flow[(j * F + i) * 2 + k]!, flow[(j * F + i + 1) * 2 + k]!, clamp(a - i)),
        mix(flow[(j * F + F + i) * 2 + k]!, flow[(j * F + F + i + 1) * 2 + k]!, clamp(a - i)),
        clamp(b - j),
      );
    return [at(0), at(1)];
  };
  /** How closely the place is built on, 0 fields to 1 centre: the middle, bands along the main roads, quarters between. */
  const thick = (x: number, y: number) => {
    const l = lamp(x, y);
    const patch = quarter(x * 1.4 + 9, y * 1.4) * 0.6 + quarter(x * 3.3, y * 3.3 + 5) * 0.4;
    const core = smooth(5.4, 1.3, Math.hypot(x + 0.5, y * 0.92));
    const band = clamp(Math.hypot(...pull(x, y)) / 0.016);
    const built =
      core * (0.35 + 0.95 * patch) + band * (0.1 + 0.6 * patch) + 0.85 * smooth(0.45, 0.8, patch);
    const edge = smooth(TOWN, TOWN - 1.6, Math.hypot(x, y) + 1.2 * quarter(x * 0.8, y * 0.8));
    const foot = smooth(-7.2, -6.2, x + 0.5 * quarter(y, x));
    return edge * foot * smooth(0.1, 0.42, l) * clamp(built + (old(x, y) ? 0.3 : 0));
  };

  const streets: Street[] = [];
  const roads: number[] = [];
  const houses: number[] = [];
  const over = (x: number, y: number) => {
    let near = 9;
    for (const [rx, ry, b] of RIVER) near = Math.min(near, Math.hypot(x - rx, (y - ry) * 0.6) - b);
    return near;
  };
  const add = (points: Vec2[], width: number, kind: Street["kind"]) => {
    streets.push({ points, width, kind });
    const z = points.map(([x, y]) =>
      kind === 0 && Math.abs(y) < 8 ? 0.0065 * smooth(0.09, 0.012, over(x, y)) : 0,
    );
    points.slice(1).forEach((b, i) => {
      const a = points[i]!;
      roads.push(...a, ...b, z[i]!, z[i + 1]!, width, kind);
      const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.abs(x) > TOWN || Math.abs(y) > TOWN) return;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      box(
        x,
        y,
        Math.atan2(b[1] - a[1], b[0] - a[0]),
        long + width * 0.6,
        width,
        kind ? ROAD : MAIN,
      );
    });
  };

  // Water and the airfield first: nothing may stand there.
  const wet = (points: Vec2[], width: (y: number) => number) => {
    points.slice(1).forEach((b, i) => {
      const a = points[i]!;
      const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.abs(x) > TOWN + 1 || Math.abs(y) > TOWN + 1) return;
      const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
      box(x, y, turn, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.02, width(y), WATER);
    });
  };
  wet(curve(PING, 4), (y) => 2 * bank(y) + 0.012);
  const ring = [...MOAT, MOAT[0]!];
  wet(ring, () => 0.03);
  ring.slice(1).forEach((b, i) => {
    roads.push(...ring[i]!, ...b, 0, 0, 0.026, 3);
  });
  {
    const [c, s] = [Math.cos(RUNWAY.turn), Math.sin(RUNWAY.turn)];
    box(RUNWAY.x, RUNWAY.y, RUNWAY.turn, 2 * RUNWAY.half + 0.3, 0.42, KEEP);
    const strip = (off: number, half: number, w: number) => {
      const [x, y] = [RUNWAY.x - off * s, RUNWAY.y + off * c];
      // In short pieces: one long straight one would dip under the round earth.
      const step = half / 8;
      for (let a = -half; a < half - 1e-6; a += step)
        roads.push(x + a * c, y + a * s, x + (a + step) * c, y + (a + step) * s, 0, 0, w, 4);
    };
    strip(0, RUNWAY.half, 0.045);
    strip(-0.17, RUNWAY.half * 0.9, 0.023);
    strip(-0.27, 0.42, 0.16);
  }

  const away = (d: number) =>
    ring.map(([x, y]): Vec2 => [x + (x < -2 ? -d : d), y + (y < 0 ? -d : d)]);
  const quay = (side: number, from: number, to: number) =>
    curve(PING, 4)
      .filter(([, y]) => y <= from && y >= to)
      .map(([x, y]): Vec2 => [x + side * (bank(y) + 0.03), y]);
  RADIALS.forEach((p, i) => {
    add(curve(p, 14), i === 7 ? 0.034 : 0.02, 0);
  });
  add(curve(line(".838,-.015 .835,.03 .79,.055 .745,.04 .735,-.015 .745,-.045"), 14), 0.028, 0);
  add(curve(line(".885,-.02 .86,.06 .79,.09 .71,.07 .68,-.02 .70,-.07"), 14), 0.026, 0);
  add(curve(line(".88,-.055 .80,-.05 .765,-.047 .70,-.055"), 14), 0.018, 0);
  add(away(0.034), 0.014, 0);
  add(away(-0.03), 0.011, 0);
  add(quay(-1, 3.2, -2.4), 0.012, 0);
  add(quay(1, 2.6, -1.9), 0.01, 0);
  // Straight through the old town, and the bridges to the east.
  add(line(".7882,-.0217 .788,-.0065"), 0.013, 0);
  add(line(".7953,-.0142 .7811,-.0135"), 0.01, 0);
  add(line(".7836,-.0065 .7834,.0062 .7830,.018"), 0.012, 0);
  add(line(".7955,-.0065 .7937,.0008 .7930,.0095 .7925,.0225"), 0.014, 0);
  const steep = curve(TEMPLE_ROAD, 10);
  streets.push({ points: steep, width: 0.008, kind: 1 });
  steep.slice(1).forEach((b, i) => {
    roads.push(...steep[i]!, ...b, 0.0015, 0.0015, 0.008, 1);
  });

  for (const { points, width } of streets)
    points.slice(1).forEach((b, i) => {
      const a = points[i]!;
      const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.abs(x) > TOWN + 1 || Math.abs(y) > TOWN + 1) return;
      const turn = 4 * Math.atan2(b[1] - a[1], b[0] - a[0]);
      const weight = Math.hypot(b[0] - a[0], b[1] - a[1]) * width;
      for (let v = -10; v <= 10; v++)
        for (let u = -10; u <= 10; u++) {
          const [p, q] = [Math.floor((x + TOWN) / step) + u, Math.floor((y + TOWN) / step) + v];
          if (p < 0 || q < 0 || p >= F || q >= F) continue;
          const w = weight * Math.exp(-((u * u + v * v) * step * step) / 0.3);
          flow[(q * F + p) * 2]! += w * Math.cos(turn);
          flow[(q * F + p) * 2 + 1]! += w * Math.sin(turn);
        }
    });
  const heading = (x: number, y: number) => {
    if (old(x, y)) return 0.012 * Math.sin(x * 9 + y * 5);
    const [p, q] = pull(x, y);
    const wild = quarter(x * 0.7 + 30, y * 0.7 + 7) * 12;
    // Each quarter was laid out by somebody else: its streets are turned a little against those of the next one.
    const own =
      table[
        (Math.floor(x * 1.3 + 0.8 * quarter(y * 2, x * 2)) & 63) * 64 +
          (Math.floor(y * 1.5 + 0.8 * quarter(x * 2, y * 2 + 9)) & 63)
      ]!;
    const loose = 1 - 0.8 * clamp(Math.hypot(p, q) / 0.02);
    return (
      Math.atan2(q + 3e-4 * Math.sin(wild), p + 3e-4 * Math.cos(wild)) / 4 +
      loose * (0.7 * (own - 0.5) + 0.3 * (quarter(x * 3.1, y * 3.1 + 20) - 0.5))
    );
  };

  // Streets at an even distance from each other (Jobard, Lefer): a new one starts where there is room and runs on
  // until it comes too near to its neighbour, to water or to a bigger road.
  const FINE = 0.01;
  const M = Math.round((2 * TOWN) / FINE);
  const HOP = 0.012;
  const taken = [new Uint8Array(M * M), new Uint8Array(M * M)];
  const claim = (side: number, x: number, y: number, gap: number) => {
    const n = Math.ceil(gap / FINE);
    const [i, j] = [Math.floor((x + TOWN) / FINE), Math.floor((y + TOWN) / FINE)];
    for (let v = -n; v <= n; v++)
      for (let u = -n; u <= n; u++) {
        const d = Math.hypot(u, v) * FINE;
        const [p, q] = [i + u, j + v];
        if (d > gap || p < 0 || q < 0 || p >= M || q >= M) continue;
        const k = q * M + p;
        taken[side]![k] = Math.max(taken[side]![k]!, d < gap * 0.55 ? 2 : 1);
      }
  };
  const free = (side: number, x: number, y: number) =>
    taken[side]![Math.floor((y + TOWN) / FINE) * M + Math.floor((x + TOWN) / FINE)] ?? 2;
  const QUARTER = Math.PI / 2;
  const airy = (x: number, y: number) => 0.8 + 1.5 * quarter(x * 2.3 + 40, y * 2.3) ** 2;
  const claimAll = (gap: (k: number, side: number) => number) => {
    taken.forEach((t) => t.fill(0));
    for (const { points } of streets)
      points.slice(1).forEach((b, i) => {
        const a = points[i]!;
        if (Math.abs(a[0]) > TOWN - 0.1 || Math.abs(a[1]) > TOWN - 0.1) return;
        const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const side = Math.abs(Math.round((turn - heading(...a)) / QUARTER)) % 2;
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03);
        for (let k = 0; k < n; k++) {
          const [x, y] = [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)];
          claim(side, x, y, gap(thick(x, y), side) * airy(x, y));
        }
      });
  };
  const grow = (
    kind: 1 | 2,
    tries: number,
    least: number,
    gap: (k: number, side: number) => number,
  ) => {
    claimAll(gap);
    for (let n = 0; n < tries; n++) {
      const [x0, y0] = [between(-TOWN, TOWN) * 0.98, between(-TOWN, TOWN) * 0.98];
      const side = kind === 2 && n > tries * 0.6 ? 1 : n % 2 && kind === 1 ? 1 : 0;
      if (thick(x0, y0) < least || free(side, x0, y0) || grid[cell(x0, y0)]) continue;
      const walk = (back: number) => {
        const out: Vec2[] = [];
        let [x, y] = [x0, y0];
        let turn = heading(x, y) + side * QUARTER + back * Math.PI;
        for (let i = 0; i < 500; i++) {
          const h = heading(x, y);
          turn = h + Math.round((turn - h) / QUARTER) * QUARTER;
          x += Math.cos(turn) * HOP;
          y += Math.sin(turn) * HOP;
          const k = cell(x, y);
          if (k < 0 || grid[k] === WATER || grid[k] === KEEP) break;
          if (free(side, x, y) === 2 || thick(x, y) < least * 0.7) break;
          out.push([x, y]);
          if (grid[k] === MAIN || (grid[k] === ROAD && i > 3 && rnd() < 0.2)) break;
        }
        return out;
      };
      const points = [...walk(1).reverse(), [x0, y0] as Vec2, ...walk(0)];
      if (points.length < 6) continue;
      // Two hops make one piece of road; the last point stays.
      const kept = points.filter((_, i) => i % 2 === 0 || i === points.length - 1);
      add(kept, kind === 1 ? 0.0085 : between(0.0042, 0.006), kind);
      const room = between(0.7, 1.8);
      for (const [x, y] of points) claim(side, x, y, gap(thick(x, y), side) * airy(x, y) * room);
    }
  };

  // Temples: gold among old trees. The square around them stays free.
  const chedis: number[] = [];
  const wats = [...WATS, SUTHEP].map(([x, y], i) => ({
    x,
    y,
    turn: heading(x, y),
    size: i < 6 ? 1.3 : between(0.7, 1),
  }));
  for (const [i, { x, y, turn, size }] of wats.entries()) {
    box(x, y, turn, 0.075 * size, 0.055 * size, KEEP);
    const hall = (off: number, w: number, d: number, h: number, roof: number) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      houses.push(
        x + off * c,
        y + off * s,
        0,
        turn,
        w * size,
        d * size,
        h * size,
        roof * size,
        3 + rnd() * 0.99,
      );
    };
    const high = i === 0 ? 0.052 : between(0.017, 0.028) * size;
    chedis.push(
      x - 0.02 * size * Math.cos(turn),
      y - 0.02 * size * Math.sin(turn),
      high,
      i !== 0 && rnd() < 0.62 ? 1 : 0,
      turn,
    );
    hall(0.016, 0.03, 0.017, 0.0045, 0.0052);
    hall(0.016, 0.026, 0.012, 0.0078, 0.0058);
    hall(0.016, 0.019, 0.0085, 0.0112, 0.0062);
  }

  grow(1, 9000, 0.08, (k) => mix(0.6, 0.24, k));
  grow(2, 90000, 0.16, (k, side) => (side ? mix(0.42, 0.14, k) : mix(0.15, 0.058, k)));

  // Houses along both sides of every street, and a second row behind them.
  const along = (s: Street, visit: (x: number, y: number, turn: number, at: number) => number) => {
    let left = between(0.002, 0.012);
    let gone = 0;
    s.points.slice(1).forEach((b, i) => {
      const a = s.points[i]!;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
      while (left < long) {
        const k = left / long;
        left += visit(mix(a[0], b[0], k), mix(a[1], b[1], k), turn, gone + left);
      }
      left -= long;
      gone += long;
    });
  };
  const inside = (x: number, y: number) => Math.abs(x) < TOWN && Math.abs(y) < TOWN;
  const put = (
    x: number,
    y: number,
    turn: number,
    w: number,
    d: number,
    h: number,
    roof: number,
    kind: number,
  ) => {
    // Half of the old town is trees and yards.
    if (old(x, y) && rnd() < 0.5) return false;
    if (!box(x, y, turn, w + 0.0012, d + 0.0012)) return false;
    box(x, y, turn, w, d, HOUSE);
    houses.push(x, y, 0, turn, w, d, h, roof, kind + rnd() * 0.99);
    return true;
  };
  for (const [x, y] of KNOTS)
    for (let i = 0; i < 9; i++) {
      const [a, r] = [rnd() * 6.283, 0.25 * Math.sqrt(rnd())];
      const [px, py] = [x + r * Math.cos(a), y + r * Math.sin(a)];
      put(
        px,
        py,
        heading(px, py),
        between(0.022, 0.05),
        between(0.016, 0.026),
        between(0.018, 0.046),
        0,
        2,
      );
    }
  // Halls, markets, schools: large roofs, which are what one makes out first from far above.
  for (const s of streets) {
    if (s.kind === 2) continue;
    along(s, (x, y, turn) => {
      if (rnd() < 0.3 && inside(x, y) && thick(x, y) > 0.15 && !old(x, y)) {
        const [w, d, side] = [between(0.035, 0.13), between(0.025, 0.075), rnd() < 0.5 ? -1 : 1];
        const off = side * (s.width / 2 + between(0.008, 0.03) + d / 2);
        put(
          x - off * Math.sin(turn),
          y + off * Math.cos(turn),
          turn,
          w,
          d,
          between(0.007, 0.012),
          d * 0.12,
          1,
        );
      }
      return between(0.1, 0.3);
    });
  }
  for (const s of streets)
    for (const side of [-1, 1])
      along(s, (x, y, turn) => {
        if (!inside(x, y)) return 0.05;
        const k = thick(x, y);
        const shops = s.kind < 2 && rnd() < k * (s.kind === 0 ? 1.5 : 0.8);
        const big = s.kind === 0 && rnd() < 0.03 + 0.03 * k;
        const w = big
          ? between(0.024, 0.055)
          : shops
            ? between(0.012, 0.036)
            : between(0.007, 0.0145);
        const d = big
          ? between(0.018, 0.034)
          : shops
            ? between(0.011, 0.015)
            : between(0.007, 0.0125);
        const h = big
          ? between(0.007, 0.017)
          : shops
            ? 0.0033 * Math.round(between(2, 4.4))
            : rnd() < 0.45
              ? between(0.0032, 0.004)
              : between(0.006, 0.0072);
        const roof = big || (shops && rnd() < 0.7) ? 0 : Math.min(w, d) * between(0.17, 0.34);
        const off = side * (s.width / 2 + (shops ? 0.0028 : between(0.003, 0.007)) + d / 2);
        const [c, n] = [Math.cos(turn), Math.sin(turn)];
        const tilt = shops || big ? 0 : (rnd() - 0.5) * 0.16;
        if (rnd() < 0.42 + 0.6 * k)
          put(x - off * n, y + off * c, turn + tilt, w, d, h, roof, big ? 2 : shops ? 1 : 0);
        if (rnd() < 0.25 + 0.7 * k) {
          const [w2, d2] = [between(0.006, 0.0125), between(0.006, 0.011)];
          const far = off + side * (d / 2 + between(0.003, 0.007) + d2 / 2);
          const turned = turn + (rnd() < 0.3 ? QUARTER : 0) + (rnd() - 0.5) * 0.2;
          put(
            x - far * n,
            y + far * c,
            turned,
            w2,
            d2,
            rnd() < 0.6 ? 0.0036 : 0.0065,
            Math.min(w2, d2) * between(0.17, 0.34),
            0,
          );
        }
        return w + (shops ? (rnd() < 0.2 ? 0.006 : 0.0012) : between(0.0015, 0.007));
      });

  // Yards and back lanes fill up with whatever fits.
  for (let i = 0; i < 1300000; i++) {
    const [x, y] = [between(-TOWN, TOWN), between(-TOWN, TOWN)];
    if (rnd() > thick(x, y) * 1.3 || grid[cell(x, y)]) continue;
    const [w, d] = [between(0.0055, 0.015), between(0.005, 0.011)];
    const h = rnd() < 0.6 ? between(0.003, 0.004) : between(0.006, 0.0095);
    put(
      x,
      y,
      heading(x, y) + (rnd() - 0.5) * 0.3,
      w,
      d,
      h,
      rnd() < 0.2 ? 0 : Math.min(w, d) * between(0.15, 0.32),
      0,
    );
  }

  // Bridges: the deck under the road, and its piers.
  for (let i = 0; i < roads.length; i += 8) {
    const [ax, ay, bx, by, za, zb, width] = roads.slice(i, i + 8) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (Math.max(za, zb) < 0.004) continue;
    const turn = Math.atan2(by - ay, bx - ax);
    const long = Math.hypot(bx - ax, by - ay);
    // Short pieces follow the road up and down.
    const parts = Math.ceil(long / 0.01);
    for (let i = 0; i < parts; i++) {
      const k = (i + 0.5) / parts;
      const [x, y, z] = [mix(ax, bx, k), mix(ay, by, k), mix(za, zb, k)];
      if (z < 0.002) continue;
      houses.push(x, y, z - 0.0016, turn, long / parts + 5e-4, width + 0.0014, 0.0014, 0, 4.5);
      if (i % 3 === 1 && over(x, y) < 0)
        houses.push(x, y, 0, turn, 0.002, width * 0.8, z - 0.001, 0, 4.5);
    }
  }

  // Trees: everywhere between the houses, thickest along water and around temples, in rows out in the fields.
  const trees: number[] = [];
  const tree = (x: number, y: number, r: number) => {
    const g = grid[cell(x, y)];
    if (g === undefined || g === WATER || g === HOUSE || g === ROAD || g === MAIN) return;
    trees.push(x, y, r, r * between(1.7, 2.6), rnd());
  };
  for (const { x, y, size } of wats)
    for (let i = 0; i < 12; i++) {
      const [a, r] = [rnd() * 6.283, between(0.028, 0.05) * size];
      tree(x + r * Math.cos(a), y + r * Math.sin(a), between(0.004, 0.0065));
    }
  for (let i = 0; i < 680000; i++) {
    // The last seconds look at the part around the river from close by.
    const [x, y] =
      i < 520000
        ? [between(-TOWN, TOWN), between(-TOWN, TOWN)]
        : [between(-1.9, 1.5), between(-1, 2.6)];
    if (x < -6.4 || grid[cell(x, y)] === KEEP) continue;
    const k = thick(x, y);
    const green = quarter(x * 6, y * 6) * quarter(x * 1.3 + 5, y * 1.3 + 3);
    if (rnd() < (k > 0.08 ? 0.3 + 1.7 * green : 0.9 * green ** 2))
      tree(x, y, 0.0019 + 0.0042 * rnd() ** 1.7);
  }
  // The old town is a garden with roofs in it.
  for (let i = 0; i < 26000; i++)
    tree(
      between(MOAT[0]![0], MOAT[1]![0]),
      between(MOAT[2]![1], MOAT[0]![1]),
      between(0.0028, 0.0058),
    );
  for (const side of [-1, 1])
    for (let y = -4; y < 5; y += 0.0085)
      if (rnd() < 0.8)
        tree(riverAt(y) + side * (bank(y) + between(0.007, 0.022)), y, between(0.003, 0.0062));
  ring.slice(1).forEach((b, i) => {
    const a = ring[i]!;
    for (let k = 0; k < 1; k += 0.006)
      for (const d of [-0.017, 0.018]) {
        const [x, y] = [mix(a[0], b[0], k), mix(a[1], b[1], k)];
        const flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
        const sign = flat ? (y > 0 ? d : -d) : x < -2 ? -d : d;
        if (rnd() < 0.75) tree(flat ? x : x + sign, flat ? y + sign : y, between(0.0025, 0.005));
      }
  });

  // Lamps: strings of beads on the main roads, few and uneven ones in the lanes, dim ones at the doors.
  const lamps: number[] = [];
  const COLOURS = [
    [1, 0.5, 0.16],
    [1, 0.62, 0.29],
    [1, 0.86, 0.66],
    [0.86, 0.95, 1],
    [0.8, 1, 0.85],
  ] as const;
  /** At doors and in yards most lamps are warm. */
  const door = () => [1, 1, 1, 1, 0, 2, 2, 2, 3, 3, 4][Math.floor(rnd() * 11)]!;
  const shine = (x: number, y: number, z: number, strength: number, colour: number) => {
    // Inside the moat it is dark: yards of temples, old trees, low houses.
    lamps.push(x, y, z, old(x, y) ? strength * 0.35 : strength, ...COLOURS[colour]!);
  };
  for (const s of streets) {
    // Warm ones along the river, where the film ends.
    const strip = rnd() < 0.85 || s.points.some(([x, y]) => Math.hypot(x, y) < 1.5) ? 0 : 2;
    // Whole lanes have no lamps at all, others got new white ones.
    const lit =
      s.kind === 0
        ? between(0.65, 1.35)
        : s.kind === 1
          ? rnd() < 0.2
            ? 0
            : between(0.35, 1.7)
          : rnd() < 0.42
            ? 0
            : between(0.4, 1.7);
    const white = rnd() < 0.4;
    const every = s.kind === 0 ? 0.034 : s.kind === 1 ? 0.042 : 0.05;
    let turnabout = 1;
    along(s, (x, y, turn) => {
      const far = Math.hypot(x, y);
      const [l, k] = [lamp(x, y), thick(x, y)];
      // Out in the country only the towns and crossings have street lamps, and lanes through fields have none.
      if (!inside(x, y) && rnd() > smooth(0.1, 0.5, l)) return 0.12;
      if (s.kind === 2 && rnd() > 0.06 + 1.5 * k) return 0.1;
      turnabout = -turnabout;
      const [c, n] = [Math.cos(turn), Math.sin(turn)];
      // Trees, broken lamps, new lamps: no stretch of a road is as bright as the next one.
      const stretch = 0.12 + 3.6 * quarter(x * 2.6 + 70, y * 2.6) * quarter(x * 7 + 11, y * 7);
      const post = (side: number, strength: number, colour: number) => {
        const off = side * (s.width / 2 + 0.0006);
        if (rnd() > (s.kind === 0 ? 0.12 : 0.25))
          shine(
            x - off * n,
            y + off * c,
            0.0085,
            0.8 * stretch * strength * between(0.35, 1.7),
            colour,
          );
      };
      if (s.kind === 0) {
        if (s.width > 0.016 && far < 14) post(-turnabout, lit, strip);
        post(turnabout, lit, strip);
        return every * between(0.8, 1.3);
      }
      if (lit && rnd() < 0.85)
        post(
          turnabout,
          (s.kind === 1 ? 0.5 : 0.22) * lit * (0.35 + 1.2 * k) * between(0.6, 1.3),
          white ? 3 : rnd() < 0.8 ? 1 : 2,
        );
      return every * between(0.7, 1.7);
    });
  }
  for (let i = 0; i < houses.length; i += 9) {
    const [x, y, , turn, , d, h] = houses.slice(i, i + 7) as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const kind = Math.floor(houses[i + 8]!);
    const chance = kind === 1 ? 0.45 : kind === 2 ? 0.9 : kind === 0 ? 0.09 : 0;
    if (rnd() > chance) continue;
    const off = (d / 2 + 0.0015) * (rnd() < 0.5 ? -1 : 1);
    const strength =
      (kind === 0 ? 0.06 : kind === 1 ? 0.2 : 0.6) *
      (0.3 + 2 * rnd() ** 4) *
      (0.3 + 1.2 * thick(x, y));
    shine(
      x - off * Math.sin(turn),
      y + off * Math.cos(turn),
      kind === 2 ? h * rnd() : 0.0032,
      strength,
      door(),
    );
  }
  // Markets, malls and their car parks: rows of strong lamps.
  for (const [x, y] of KNOTS)
    for (let n = 0; n < 5; n++) {
      const [px, py] = [x + between(-0.2, 0.2), y + between(-0.2, 0.2)];
      const [turn, w, d, colour] = [
        heading(px, py),
        between(0.03, 0.16),
        between(0.02, 0.07),
        Math.floor(1 + rnd() * 2.99),
      ];
      for (let u = -w / 2; u <= w / 2; u += 0.016)
        for (let v = -d / 2; v <= d / 2; v += 0.017)
          if (rnd() < 0.85)
            shine(
              px + u * Math.cos(turn) - v * Math.sin(turn),
              py + u * Math.sin(turn) + v * Math.cos(turn),
              0.008,
              between(0.3, 0.9),
              colour,
            );
    }
  for (const { x, y, size } of wats)
    for (const [u, v] of [
      [0.03, 0.02],
      [-0.03, 0.02],
      [0.03, -0.02],
      [-0.03, -0.02],
    ] as const)
      shine(x + u * size, y + v * size, 0.004, 0.5, 1);
  for (let i = 0; i < 8; i++)
    shine(SUTHEP[0] + between(-0.03, 0.03), SUTHEP[1] + between(-0.03, 0.03), 0.01, 2.2, 1);
  // The rest of the valley: villages where the satellite sees light, each a street or two with houses along it.
  const villages: Vec2[] = [];
  for (let i = 0; i < 60000 && villages.length < 900; i++) {
    const [x, y] = [between(-62, 62), between(-62, 62)];
    const l = lamp(x, y);
    if (rnd() > l * 1.4 || l < 0.05 || thick(x, y) > 0.12) continue;
    // Doi Suthep is forest: only the winding road and the temple have lamps.
    if (x < -6.2 && x > -24 && y > -9) continue;
    if (villages.some(([a, b]) => Math.hypot(a - x, b - y) < mix(1.6, 0.5, l))) continue;
    villages.push([x, y]);
    const ways = 1 + Math.floor(rnd() * 3.4 * (0.4 + l));
    for (let w = 0; w < ways; w++) {
      let [px, py, turn] = [x, y, rnd() * 6.283];
      const [long, every, lit, colour] = [
        between(0.25, 1.5) * (0.5 + l),
        between(0.04, 0.075),
        between(0.2, 0.9),
        rnd() < 0.6 ? 1 : 3,
      ];
      for (let s = 0; s < long; s += every) {
        turn += (rnd() - 0.5) * 0.35;
        const [c, n] = [Math.cos(turn), Math.sin(turn)];
        px += c * every;
        py += n * every;
        if (rnd() < 0.8) shine(px, py, 0.008, lit * between(0.4, 1.2), colour);
        for (let k = 0; k < 3; k++) {
          const off = gauss(rnd) * 0.09;
          if (rnd() < 0.6)
            shine(px - off * n, py + off * c, 0.0035, 0.04 + 0.3 * rnd() ** 4, door());
        }
      }
    }
  }

  // Krathongs: small rafts of flowers with a candle, set on the water in the same night, thickest near the bridge.
  for (let i = 0; i < 1000; i++) {
    const y = i % 3 ? -0.25 + 1.1 * rnd() ** 1.5 : between(-0.6, 3);
    shine(
      riverAt(y) + bank(y) * 0.84 * (rnd() < 0.6 ? -1 : 1) * (1 - 0.9 * rnd() ** 1.7),
      y,
      0.0002,
      0.005 + 0.012 * rnd(),
      0,
    );
  }

  // Cars drive on the left; seen from above they are a white light in front and a red one behind.
  const cars: number[] = [];
  for (const s of streets) {
    if (s.kind === 2) continue;
    for (const side of [-1, 1])
      along(s, (x, y, turn) => {
        if (Math.hypot(x, y) > 16) return 0.5;
        const [c, n] = [Math.cos(turn), Math.sin(turn)];
        const speed = side * between(0.006, s.kind === 0 ? 0.017 : 0.01);
        const off = side * s.width * between(0.14, 0.34);
        const z = over(x, y) < 0.02 && s.kind === 0 ? 0.0068 : 0.0002;
        cars.push(x - off * n, y + off * c, z, speed * c, speed * n, rnd());
        return s.kind === 0 ? between(0.012, 0.16) : between(0.05, 0.5);
      });
  }

  return {
    roads: new Float32Array(roads),
    houses: new Float32Array(houses),
    chedis: new Float32Array(chedis),
    trees: new Float32Array(trees),
    lamps: new Float32Array(lamps),
    cars: new Float32Array(cars),
  };
}
