/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { clamp, gauss, mix, random, smooth, toMap, type Vec2 } from "./geo";
import { SCREEN_VS, type Gl, type Program, type Texture, type Uniform } from "./gl";
import { NOISE } from "./glsl";
import { LIGHT_LAYOUT, Lights } from "./lights";
import { painted } from "./room";

/** Chiang Mai: streets, houses and lamps around the bridge at the origin. Kilometres everywhere. */

const line = (text: string) =>
  text.split(" ").map((p) => {
    const [lat, lon] = p.split(",").map(Number) as [number, number];
    return toMap(99 + lon, 18 + lat);
  });

/** Corners of the old town, clockwise from the north west. */
const MOAT = line(".7953,-.0217 .7955,-.0065 .7810,-.0065 .7812,-.0215");
/** The Ping; near the bridge it follows the painting. */
const PING: Vec2[] = [
  ...line("1.02,-.045 .95,-.02 .90,-.013 .868,-.018 .845,.0005 .825,-.007 .812,.002 .803,.0015"),
  [-0.03, 1.3],
  [-0.011, 0.536],
  [-0.008, 0.309],
  [-0.003, 0.105],
  [0.0023, 0],
  [0.0047, -0.023],
  [0.0076, -0.07],
  [0.0023, -0.158],
  [-0.0035, -0.228],
  [-0.0085, -0.283],
  [-0.022, -0.42],
  [-0.07, -0.75],
  [-0.02, -1.25],
  ...line(".768,.006 .756,-.003 .744,.002 .725,-.012 .70,-.015 .66,-.04 .60,-.06"),
];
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
const RIVER = curve(PING, 4);
/** Out of town: Mae Rim and Chiang Dao, San Sai, Doi Saket, San Kamphaeng, Lamphun, Hang Dong, the road to Lampang. */
const RADIALS = [
  ".7953,-.012 .83,-.022 .87,-.03 .91,-.055 .99,-.066 1.12,-.058 1.25,-.045 1.37,-.035",
  ".7955,-.0065 .81,.005 .835,.012 .875,.02 .90,.013 .96,.03",
  ".7955,.0085 .80,.02 .83,.055 .87,.12 .90,.17 .95,.25 1.02,.34",
  ".788,-.0065 .788,.0045 .7855,.02 .765,.07 .745,.12 .742,.19 .77,.28",
  ".7810,-.0065 .772,.0045 .75,.010 .70,.015 .64,.02 .58,.01 .53,-.06",
  ".7812,-.0215 .765,-.031 .74,-.047 .69,-.08 .63,-.10 .52,-.17 .42,-.32",
  ".7953,-.0217 .8055,-.0325 .8105,-.053",
  ".86,-.044 .82,-.0405 .8055,-.0325 .8105,-.015 .8068,.018 .790,.0225 .765,.030 .74,.04 .68,.045 .62,.06 .57,.115 .50,.16 .45,.22 .38,.30 .30,.42",
].map(line);
const around = (away: number): Vec2[] =>
  [...MOAT, MOAT[0]!].map(([x, y]) => [x + (x < -2 ? -away : away), y + (y < 0 ? -away : away)]);
/** Along the river, where no painted house stands. */
const quay = (side: number, from: number, to: number) =>
  RIVER.filter(([, y]) => y <= from && y >= to).map(([x, y]): Vec2 => [
    x + side * (bank(y) + 0.036),
    y,
  ]);
type Road = [points: Vec2[], width: number, light: number];
const ROADS: Road[] = [
  ...RADIALS.map((points, i): Road => [curve(points), i === 7 ? 0.04 : 0.024, i === 7 ? 3.6 : 2.4]),
  // Middle ring, outer ring, canal road.
  [curve(line(".838,-.015 .835,.03 .79,.055 .745,.04 .735,-.015 .745,-.045")), 0.034, 2.8],
  [curve(line(".885,-.02 .86,.06 .79,.09 .71,.07 .68,-.02 .70,-.07")), 0.03, 1.5],
  [curve(line(".88,-.055 .80,-.05 .765,-.047 .70,-.055")), 0.022, 1.5],
  // On both sides of the moat, with grass and old trees between the lamps and the water.
  [around(0.044), 0.016, 2.6],
  [around(-0.036), 0.012, 1.6],
];
/** Quarters: smooth chance from 0 to 1 that makes one part of town bright and leaves the next one to trees and fields. */
const chance = Array.from({ length: 4096 }, random(5));
const quarter = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const at = (a: number, b: number) => chance[((i + a) & 63) * 64 + ((j + b) & 63)]!;
  const u = smooth(0, 1, x - i);
  return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), smooth(0, 1, y - j));
};
/** Places with a light of their own: latitude and longitude past 18 N 99 E, radius in km, strength. */
const TOWNS = [
  [0.85, 0.03, 1.5, 0.7],
  [0.905, -0.055, 1.3, 0.8],
  [0.87, 0.13, 1.2, 0.8],
  [0.745, 0.12, 1.4, 0.8],
  [0.715, 0.035, 1.3, 0.7],
  [0.688, -0.08, 1.3, 0.8],
  [0.898, 0.013, 1, 0.6],
]
  .map(([lat, lon, r, k]) => [...toMap(99 + lon!, 18 + lat!), r!, k!] as const)
  // Villages between the fields.
  .concat(
    Array.from({ length: 46 }, (_, i) => {
      const c = (k: number) => chance[i + 64 * k]!;
      return [mix(-6, 14, c(0)), mix(-14, 14, c(1)), 0.22 + 0.45 * c(2) ** 2, 0.3 + 0.5 * c(3)];
    }),
  );
/** Night bazaar, Tha Phae gate, Nimman, the malls on the ring and by the airport, the market by the river. */
const KNOTS = [
  [0.785, 0.0005, 0.16, 150],
  [0.7885, -0.0045, 0.1, 60],
  [0.798, -0.0325, 0.2, 130],
  [0.8075, 0.0175, 0.16, 140],
  [0.769, -0.0245, 0.15, 110],
  [0.7905, -0.0002, 0.08, 60],
  [0.816, -0.0415, 0.12, 60],
  [0.7925, 0.0215, 0.13, 70],
] as const;
const TEMPLE = line(".805,-.078")[0]!;
const TEMPLE_ROAD = line(
  ".8105,-.053 .812,-.056 .809,-.0585 .8125,-.0605 .8135,-.064 .8095,-.0635 .8075,-.067 .811,-.069 .8115,-.072 .8085,-.0715 .806,-.0745 .8075,-.0765 .805,-.078",
);
const RUNWAY = { x: -4.37, y: -2.34, half: 1.55 };

const near = (p: Vec2, points: Vec2[]) => {
  // The hottest loop of the whole bake: no tuples and no hypot in here.
  let best = 1e9;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const x = p[0] - a[0];
    const y = p[1] - a[1];
    const s = clamp((x * dx + y * dy) / (dx * dx + dy * dy));
    best = Math.min(best, (x - dx * s) ** 2 + (y - dy * s) ** 2);
  }
  return Math.sqrt(best);
};
/** Half width of the river: a stream between the painted quays, wide outside of town. */
export const bank = (y: number) => mix(0.0098, 0.034, smooth(0.35, 1.6, Math.abs(y)));
/** Middle of the river at a place along it, where it runs from north to south. */
export const riverAt = (y: number) => {
  const i = Math.max(
    1,
    RIVER.findIndex(([, v]) => v <= y),
  );
  const [a, b] = [RIVER[i - 1]!, RIVER[i]!];
  return mix(a[0], b[0], (a[1] - y) / (a[1] - b[1]));
};
const wet = (p: Vec2, extra: number) => near(p, RIVER) < bank(p[1]) + extra;

/** Everything flat that is stamped into the maps: x y half-length half-width | cos sin | r g b kind */
const STAMP_LAYOUT = [4, 2, 4] as const;
const KIND = { road: 0, roof: 1, tree: 2, pool: 3, water: 4, yard: 5 };
class Stamps {
  data: number[] = [];
  add(
    x: number,
    y: number,
    l: number,
    w: number,
    angle: number,
    rgb: readonly number[],
    kind: number,
  ) {
    this.data.push(x, y, l, w, Math.cos(angle), Math.sin(angle), rgb[0]!, rgb[1]!, rgb[2]!, kind);
  }
  segment(a: Vec2, b: Vec2, width: number, rgb: readonly number[], kind: number) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.add(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      l / 2 + width / 2,
      width / 2,
      Math.atan2(b[1] - a[1], b[0] - a[0]),
      rgb,
      kind,
    );
  }
}

const STAMP_VS = `layout(location=0) in vec4 box; layout(location=1) in vec2 dir; layout(location=2) in vec4 look; uniform vec3 uRect; uniform float uMin,uField; out vec2 k; flat out vec4 c; flat out vec2 size; flat out float seed;
void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1., s=max(box.zw,vec2(uMin)); if(look.a>2.5&&look.a<3.5) s=max(box.zw,vec2(uMin*2.2));
  if(look.a>3.5&&look.a<4.5) s=box.zw+uField;
  float thin=look.a>2.5&&look.a<3.5?box.z*box.z/(s.x*s.x):1.; k=p; size=s; c=vec4(look.rgb*thin,look.a); seed=fract(box.x*913.7+box.y*517.3); vec2 q=p*s; q=vec2(q.x*dir.x-q.y*dir.y,q.x*dir.y+q.y*dir.x); gl_Position=vec4((box.xy+q-uRect.xy)/uRect.z,0,1); }`;
const STAMP_FS = `${NOISE}
in vec2 k; flat in vec4 c; flat in vec2 size; flat in float seed; out vec4 o; uniform float uTexel,uField,uShade;
void main(){
  vec2 edge=(1.-abs(k))*size/uTexel; float a=clamp(min(edge.x,edge.y)+.5,0.,1.); vec3 rgb=c.rgb;
  if(c.a<.5){ rgb*=1.+.35*noise(k*size*90.).x; }
  else if(c.a<1.5){ rgb*=(k.y>0.?1.12:.74)*(1.-.35*smoothstep(.12,.0,abs(k.y))); }
  else if(c.a<2.5){ vec2 n=fbm(k*2.2+seed*40.,4,.6); a=smoothstep(.0,.16,.82-length(k)+n.x*.5); rgb*=.55+.9*smoothstep(-.6,.7,k.y*.5-k.x*.4+n.y); }
  else if(c.a<3.5){ float r=dot(k,k); a=1.; rgb*=pow(1.+r*9.,-1.5)*smoothstep(1.,.55,r); }
  // Close to the bridge the map holds the distance to the bank, from -uField on land to uField in the water.
  else if(c.a<4.5&&uField>0.){ a=clamp(.5+(size.y-uField-length(vec2(max(abs(k.x*size.x)-size.x+size.y,0.),k.y*size.y)))/uField*.5,0.,1.); }
  else if(c.a>4.5){ vec2 n=fbm(k*size*22.+seed*9.,5,.6); rgb*=1.+1.1*n.x; a*=.85; }
  // Street lamps stand lower than roofs and tree tops.
  if(uShade>0.) a*=c.a>.5&&c.a<1.5?.88:c.a>1.5&&c.a<2.5?.6:0.;
  o=vec4(rgb,a);
}`;

const RELIEF_FS = `${NOISE} in vec2 uv; out vec4 o; uniform vec4 uRidge[7]; uniform vec2 uTall[7];
void main(){
  vec2 q=(uv-.5)*90.; vec2 w=q+4.*fbm(q/16.+3.,3,.5); float h=0.;
  for(int i=0;i<7;i++){ vec2 a=uRidge[i].xy, d=uRidge[i].zw-a; float s=clamp(dot(w-a,d)/dot(d,d),0.,1.), r=length(w-a-d*s)/uTall[i].x; h+=pow(uTall[i].y*exp(-r*r*1.6),3.); } h=pow(h,1./3.);
  h+=.55*smoothstep(26.,44.,length(q*vec2(1.,.8)));
  float crest=ridged(q/5.2+1.7,6,.5); h*=.42+.62*crest; h=max(0.,h-.05)*smoothstep(4.5,8.5,length(q-vec2(1.,0)))*smoothstep(45.,34.,max(abs(q.x),abs(q.y)));
  o=vec4(h);
}`;

export interface City {
  /** Uniforms for the planet shader. */
  maps: Record<string, Uniform>;
  lamps: { vao: WebGLVertexArrayObject; count: number };
  cars: { vao: WebGLVertexArrayObject; count: number };
  /** x y half-length half-width angle | eaves, roof rise, hip 0..1, seed; only near the bridge. */
  houses: number[];
  trees: number[];
  /** Light sent out by the lamps, to match the one city light of the far view. */
  flux: number;
}
type Poly = Vec2[];

/** How much town there is: a full centre, ribbons along the roads out, small towns, dark holes everywhere. */
const urban = (p: Vec2) => {
  const d = Math.hypot(p[0] + 1.3, p[1] * 0.9);
  const way = Math.min(...RADIALS.map((r) => near(p, r)));
  let k = 1.2 * Math.exp(-((d / 3.1) ** 2)) + 0.5 * Math.exp(-((d / 6.8) ** 2));
  k += 0.6 * Math.exp(-way / 0.3 - (d / 13) ** 2);
  for (const [x, y, r, w] of TOWNS) k += w * Math.exp(-((Math.hypot(p[0] - x, p[1] - y) / r) ** 2));
  k *= 0.25 + 0.95 * quarter(p[0] / 1.6 + 9, p[1] / 1.6) + 0.55 * quarter(p[0] / 0.55, p[1] / 0.55);
  if (p[0] < -6.2) k *= smooth(-8.4, -6.2, p[0]);
  return Math.min(1, k);
};

export function* bakeCity(
  g: Gl,
  noise: Texture,
  small: boolean,
  wait: (p: Program) => Generator<void>,
): Generator<void, City> {
  const { gl } = g;
  const rnd = random(11);
  const flat = new Stamps();
  const pools = new Stamps();
  const water = new Stamps();
  const lamps = new Lights();
  const cars: number[] = [];
  const houses: number[] = [];
  const trees: number[] = [];
  const asphalt = [0.085, 0.08, 0.075];

  /** With an angle the lamp hangs over a road and lights it lengthwise. */
  const lamp = (
    x: number,
    y: number,
    flux: number,
    colour: number,
    pool: number,
    angle?: number,
  ) => {
    // By the river one stands right under them: brighter bulbs, and posts to carry them.
    const close = Math.hypot(x, y + 0.2) < 0.42;
    const warm = clamp(colour);
    lamps.add(x, y, close ? flux * 4 : flux, warm, 0);
    if (close) houses.push(x, y, 0.00006, 0.00006, 0, 0.0051, 0.0003, 1, 0);
    pools.add(
      x,
      y,
      angle === undefined ? pool : 1.6 * pool,
      angle === undefined ? pool : 0.75 * pool,
      angle ?? 0,
      [flux, flux * mix(0.42, 0.74, warm), flux * mix(0.1, 0.42, warm)],
      KIND.pool,
    );
  };
  /** Lamps along a street, each a little off its place, some of them dark. */
  const lit = (
    a: Vec2,
    b: Vec2,
    gap: number,
    flux: number,
    colour: number,
    side: number,
    pool: number,
  ) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.floor(l / gap + rnd());
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const along = Math.atan2(-nx, ny);
    for (let i = 0; i < n; i++) {
      if (rnd() < 0.08) continue;
      const s = (i + 0.5 + (rnd() - 0.5) * 0.3) / n;
      const off = side * (i % 2 ? 1 : -1);
      const p: Vec2 = [mix(a[0], b[0], s) + nx * off, mix(a[1], b[1], s) + ny * off];
      if (wet(p, -0.004)) continue;
      // On main roads a tree hides one here and there, in the lanes no two are alike.
      const power = flux > 1 ? 1.45 * rnd() ** 0.55 : Math.min(6, 0.4 * (1 - rnd()) ** -0.6);
      lamp(p[0], p[1], flux * power, clamp(colour + gauss(rnd) * 0.12), pool, along);
    }
  };

  // Water first: river and moat.
  RIVER.slice(1).forEach((b, i) =>
    water.segment(RIVER[i]!, b, bank((RIVER[i]![1] + b[1]) / 2) * 2, [0, 0, 0], KIND.water),
  );
  MOAT.forEach((a, i) => water.segment(a, MOAT[(i + 1) % 4]!, 0.024, [0, 0, 0], KIND.water));

  // Blocks: cut the land in two along streets until every piece is as small as its part of town wants it.
  const inside = (p: Vec2) =>
    p[0] > MOAT[3]![0] && p[0] < MOAT[1]![0] && p[1] > MOAT[2]![1] && p[1] < MOAT[0]![1];
  const [x0, x1, y0, y1] = [
    MOAT[0]![0] - 0.054,
    MOAT[1]![0] + 0.054,
    MOAT[2]![1] - 0.054,
    MOAT[1]![1] + 0.054,
  ];
  /** Streets bend with the land. The roads by the moat and the town around the bridge stay where they are. */
  const drift = ([x, y]: Vec2): Vec2 => {
    const ring = Math.max(
      Math.abs(x - (x0 + x1) / 2) * 2 - x1 + x0,
      Math.abs(y - (y0 + y1) / 2) * 2 - y1 + y0,
    );
    const k = smooth(0, 1.2, Math.abs(ring)) * smooth(0.8, 2.2, Math.hypot(x, y));
    const by = (o: number) =>
      k *
      (0.34 * quarter(x / 0.95 + o, y / 0.95 + o) + 0.07 * quarter(x / 0.3 + o, y / 0.3) - 0.205);
    return [x + by(31), y + by(47)];
  };
  const street = (a: Vec2, b: Vec2, piece: (a: Vec2, b: Vec2) => void) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1);
    let from = drift(a);
    for (let i = 1; i <= n; i++) {
      const to = drift([mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]);
      piece(from, to);
      from = to;
    }
  };
  const S = 14;
  const box = (a: number, b: number, c: number, d: number): Poly => [
    [a, b],
    [c, b],
    [c, d],
    [a, d],
  ];
  const work: { poly: Poly; angle: number; depth: number }[] = [
    box(x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1),
    box(-S, -S, x0, S),
    box(x1, -S, 0, S),
    box(0, -S, S, 0),
    box(0, 0, S, S),
    box(x0, y1, x1, S),
    box(x0, -S, x1, y0),
  ].map((poly) => ({ poly, angle: 0, depth: 0 }));
  const centre = (p: Poly): Vec2 => [
    p.reduce((s, v) => s + v[0], 0) / p.length,
    p.reduce((s, v) => s + v[1], 0) / p.length,
  ];
  const area = (p: Poly) =>
    Math.abs(
      p.reduce(
        (s, v, i) => s + v[0] * p[(i + 1) % p.length]![1] - v[1] * p[(i + 1) % p.length]![0],
        0,
      ),
    ) / 2;
  const reach = 1.45;
  let done = 0;
  while (work.length) {
    const { poly, angle, depth } = work.pop()!;
    if (++done % 50 === 0) yield;
    const m = centre(poly);
    const k = urban(m);
    const size = area(poly);
    const want = mix(
      0.0032,
      mix(0.3, inside(m) ? 0.0048 : 0.0068, Math.sqrt(k)),
      smooth(0.2, 1.3, Math.hypot(m[0], m[1] + 0.1)),
    );
    if (size < want * (0.75 + 0.7 * rnd())) {
      block(poly.map(drift), k, drift(m));
      continue;
    }
    // Cut across the longer side.
    const spread = (a: number) => {
      const s = poly.map((p) => p[0] * Math.cos(a) + p[1] * Math.sin(a));
      return [Math.min(...s), Math.max(...s)] as const;
    };
    const [s0, s1] = spread(angle);
    const [q0, q1] = spread(angle + Math.PI / 2);
    const across = s1 - s0 > q1 - q0 ? angle : angle + Math.PI / 2;
    const [lo, hi] = across === angle ? [s0, s1] : [q0, q1];
    // Every district of a few square kilometres has a direction of its own.
    const turn = size > 2.5 && size < 12 && Math.hypot(m[0], m[1]) > 2.6 ? 0.45 : 0.045;
    const cutAngle = across + gauss(rnd) * turn;
    const [cx, cy] = [Math.cos(cutAngle), Math.sin(cutAngle)];
    const pivot = mix(lo, hi, 0.5 + (rnd() - 0.5) * 0.26);
    const at =
      pivot + (m[0] * cx + m[1] * cy) - (m[0] * Math.cos(across) + m[1] * Math.sin(across));
    const sides: [Poly, Poly] = [[], []];
    const cut: Vec2[] = [];
    poly.forEach((p, i) => {
      const n = poly[(i + 1) % poly.length]!;
      const dp = p[0] * cx + p[1] * cy - at;
      const dn = n[0] * cx + n[1] * cy - at;
      sides[dp > 0 ? 1 : 0].push(p);
      if (dp > 0 !== dn > 0) {
        const s = dp / (dp - dn);
        const c: Vec2 = [mix(p[0], n[0], s), mix(p[1], n[1], s)];
        cut.push(c);
        sides[0].push(c);
        sides[1].push(c);
      }
    });
    if (cut.length === 2 && sides[0].length > 2 && sides[1].length > 2) {
      const major = size > 1.2 ? 2 : size > 0.12 ? 1 : 0;
      const [a, b] = cut as [Vec2, Vec2];
      const width = [0.0062, 0.009, 0.014][major]!;
      const awake = rnd() / [0.8, 1.5, 2.4][major]!;
      // One street is orange from end to end, the next one nearly white.
      const tone = 0.28 * Math.sin(a[0] * 913 + a[1] * 517);
      street(a, b, (p, q) => {
        flat.segment(p, q, width, asphalt, KIND.road);
        // A street has lamps where it runs through a part of town that is alive.
        const u = urban(p);
        if (u > Math.max(awake, 0.1 + 0.08 * rnd()))
          lit(
            p,
            q,
            [0.044, 0.038, 0.034][major]! / mix(0.4, 1, u),
            [0.26, 0.8, 2][major]! * (0.1 + 1.25 * u),
            [0.3, 0.48, 0.72][major]! + tone,
            width * 0.42,
            0.017 + 0.004 * major,
          );
        if (major === 2) traffic(p, q, 8 * u);
      });
    }
    for (const side of sides)
      if (side.length > 2)
        work.push({
          poly: side,
          angle: across === angle ? cutAngle : cutAngle - Math.PI / 2,
          depth: depth + 1,
        });
  }

  /** Houses along the edges of a block, gardens and trees between them. */
  function block(poly: Poly, k: number, m: Vec2) {
    if (Math.abs(m[0] - RUNWAY.x) < 0.42 && Math.abs(m[1] - RUNWAY.y) < 1.75) return;
    if (rnd() > k * 2 - 0.1) return;
    const town = Math.abs(m[0]) < reach && m[1] > -reach && m[1] < 2.2;
    const size = Math.sqrt(area(poly));
    flat.add(
      m[0],
      m[1],
      size * 0.62,
      size * 0.62,
      0,
      [0.036 + 0.02 * rnd(), 0.037 + 0.018 * rnd(), 0.027],
      KIND.yard,
    );
    const park = rnd() < (inside(m) ? 0.1 : 0.06);
    const n = Math.ceil((size * size * (park ? 5200 : 1500)) / (town ? 1 : 2));
    for (let i = 0; i < n; i++) {
      const p: Vec2 = [m[0] + gauss(rnd) * size * 0.3, m[1] + gauss(rnd) * size * 0.3];
      if (wet(p, 0.003) || (town && painted(p[0], p[1], 0.002))) continue;
      // Nothing near the window grows higher than the window looks.
      const r = 0.0017 + (Math.hypot(p[0], p[1] + 0.3) < 0.3 ? 0.001 : 0.0052) * rnd() ** 1.7;
      flat.add(p[0], p[1], r, r, rnd() * 6, [0.018, 0.034 + 0.012 * rnd(), 0.014], KIND.tree);
      if (town) trees.push(p[0], p[1], r * 1.25, rnd());
    }
    if (park) return;
    // What spills out of doors and windows, stronger in one block than in the next.
    const spill = 0.5 * k * rnd() ** 2;
    pools.add(m[0], m[1], size * 0.8, size * 0.8, 0, [spill, spill * 0.6, spill * 0.27], KIND.pool);
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const sign = (m[0] - a[0]) * -uy + (m[1] - a[1]) * ux > 0 ? 1 : -1;
      const angle = Math.atan2(uy, ux);
      let s = 0.009 + rnd() * 0.004;
      while (s < l - 0.009) {
        const big = rnd() < 0.05 * k && !town;
        // Small family houses; between them rows of shops, blocks of flats and now and then a temple hall.
        const kind = town ? (Math.hypot(a[0], a[1] + 0.3) < 0.28 ? 0.17 + 0.83 * rnd() : rnd()) : 1;
        const [w, d, eaves, rise] = big
          ? [0.013 + 0.012 * rnd(), 0.009 + 0.006 * rnd(), 0, 0]
          : kind < 0.09
            ? [0.01 + 0.011 * rnd(), 0.0046, 0.0072 + 0.002 * rnd(), 0.0022]
            : kind < 0.15
              ? [0.006 + 0.004 * rnd(), 0.0056, 0.011 + 0.007 * rnd(), 0.0007]
              : kind < 0.168
                ? [0.0058, 0.0125, 0.0055, 0.0085]
                : [
                    0.003 + 0.0032 * rnd(),
                    0.003 + 0.002 * rnd(),
                    0.0032 + 0.0042 * rnd(),
                    0.0022 + 0.002 * rnd(),
                  ];
        s += w;
        const back = 0.0062 + d + rnd() * 0.002;
        const x = a[0] + ux * s - uy * back * sign;
        const y = a[1] + uy * s + ux * back * sign;
        s += w + (rnd() < 0.25 ? 0.006 : 0.0006) / Math.max(0.3, k);
        if (rnd() > 0.35 + k * 0.62 || wet([x, y], 0.007)) continue;
        if (town && painted(x, y)) continue;
        const red = rnd();
        const turn = angle + (kind > 0.168 && rnd() < 0.25 ? Math.PI / 2 : 0);
        flat.add(
          x,
          y,
          w,
          d,
          angle,
          [mix(0.1, 0.17, red), mix(0.085, 0.075, red), mix(0.08, 0.055, red)],
          KIND.roof,
        );
        if (town)
          houses.push(x, y, w, d, turn, eaves, rise, kind < 0.15 || rnd() < 0.2 ? 0.45 : 1, rnd());
        // A lit window or porch, a few of them as white as a tube lamp.
        if (rnd() < 0.34)
          lamps.add(
            x - uy * -d * sign,
            y + ux * -d * sign,
            (big ? 0.3 : 0.055) * Math.min(12, (1 - rnd()) ** -0.8),
            rnd() < 0.1 ? -1 : 0.3 + 0.7 * rnd(),
            0,
          );
      }
    });
  }

  /** Cars: a point that runs from a to b again and again. x y | flux colour 0 | to-x to-y phase speed */
  function traffic(a: Vec2, b: Vec2, perKm: number) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * 0.004, ((b[0] - a[0]) / l) * 0.004];
    for (let i = rnd(); i < l * perKm; i++) {
      const [p, q, s] = rnd() < 0.5 ? [a, b, 1] : [b, a, -1];
      const back = rnd() < 0.45;
      cars.push(
        p[0] + nx * s,
        p[1] + ny * s,
        back ? 0.28 : 0.55,
        back ? 3 : 0.95,
        0,
        q[0] + nx * s,
        q[1] + ny * s,
        rnd(),
        ((0.011 + 0.008 * rnd()) / l) * 2,
      );
    }
  }

  for (const [points, width, light] of ROADS)
    points.slice(1).forEach((b, i) => {
      const a = points[i]!;
      // Lamps stand close in town; farther out only where people live by the road.
      const out = smooth(5, 12, Math.hypot(a[0] + 1.3, a[1]));
      const lonely = out > 0.6 && quarter(a[0] / 1.3, a[1] / 1.3 + 7) < 0.5;
      flat.segment(a, b, width, asphalt, KIND.road);
      lit(
        a,
        b,
        mix(0.03, lonely ? 0.5 : 0.07, out),
        light * mix(1, 0.4, out),
        mix(0.74, 0.4, out),
        width * 0.36,
        0.026,
      );
      traffic(a, b, mix(14, 3, out));
    });
  for (const [side, from, to] of [
    [-1, 9, 0.6],
    [1, 6, 0.6],
    [-1, -0.7, -5],
    [1, -0.7, -7],
  ] as const)
    curve(quay(side, from, to)).forEach((b, i, all) => {
      if (i) lit(all[i - 1]!, b, 0.036, 1.5, 0.6, 0.004, 0.022);
    });
  // The banks on the night of the lanterns: stone paths with lamps, hedges, boats, candles on the water.
  const stone = [0.17, 0.155, 0.13];
  const banks = RIVER.filter(([, y]) => y < 0.32 && y > -0.75);
  for (const side of [-1, 1])
    for (const off of side < 0 ? [0.0028, 0.021] : [0.0028])
      banks.slice(1).forEach((q, i) => {
        const p = banks[i]!;
        const a: Vec2 = [p[0] + side * (bank(p[1]) + off), p[1]];
        const b: Vec2 = [q[0] + side * (bank(q[1]) + off), q[1]];
        if (off < 0.01) flat.segment(p, q, bank(p[1]) * 2 + 0.0016, stone, KIND.road);
        flat.segment(a, b, 0.0026, stone, KIND.road);
        lit(a, b, 0.017, 0.34, 0.55, 0.0016, 0.0085);
        for (let s = 0; s < 1; s += 0.0021 / Math.hypot(b[0] - a[0], b[1] - a[1])) {
          if (off < 0.01 || quarter(a[1] / 0.02, s * 2) < 0.4) continue;
          const at: Vec2 = [mix(a[0], b[0], s) - 0.003, mix(a[1], b[1], s)];
          const r = 0.0009 + 0.0007 * rnd();
          flat.add(at[0], at[1], r, r, rnd() * 6, [0.02, 0.04, 0.016], KIND.tree);
          trees.push(at[0], at[1], r, rnd());
        }
        if (off > 0.01 && i % 3 === 0)
          flat.segment(a, [p[0] - bank(p[1]) - 0.0028, p[1] + 0.002], 0.002, stone, KIND.road);
      });
  // Market stalls under their lamps, and low bushes on the grass behind them.
  for (let y = -0.39; y < 0.1; y += 0.0052) {
    for (const side of [-1, 1]) {
      const x = riverAt(y) + side * (bank(y) + 0.0088);
      if (quarter(y / 0.035 + 9, side * 3.5) < 0.42 || rnd() < 0.12) continue;
      houses.push(
        x,
        y,
        0.0013 + 0.0005 * rnd(),
        0.0012,
        Math.PI / 2 + 0.1 * rnd(),
        0.0021,
        0.0011,
        1,
        rnd(),
      );
      pools.add(x - side * 0.0021, y, 0.006, 0.006, 0, [0.22, 0.13, 0.055], KIND.pool);
    }
    for (let i = 0; i < 3; i++) {
      const x = riverAt(y) + bank(y) + 0.013 + 0.05 * rnd();
      const r = 0.0007 + 0.0013 * rnd() ** 2;
      if (quarter(x / 0.012, y / 0.012 + 40) < 0.55) continue;
      flat.add(x, y, r, r, rnd() * 6, [0.02, 0.04, 0.016], KIND.tree);
      trees.push(x, y, r, rnd());
    }
  }
  for (const [y, side, w] of [
    [-0.33, -1, 0.0052],
    [-0.3, -1, 0.0044],
    [-0.215, 1, 0.005],
    [-0.12, -1, 0.0056],
    [-0.5, 1, 0.005],
    [-0.56, -1, 0.0056],
  ] as const)
    houses.push(
      riverAt(y) + side * 0.0076,
      y,
      w,
      0.0009,
      Math.PI / 2 + 0.05 * side,
      0.0008,
      0.0007,
      0.45,
      rnd(),
    );
  for (let i = 0; i < 700; i++) {
    const y = 1 - 1.75 * rnd();
    const off = bank(y) * 0.86 * (rnd() * 2 - 1);
    cars.push(
      riverAt(y) + off,
      y,
      0.03,
      0.8,
      -0.0001,
      riverAt(y - 0.03) + off,
      y - 0.03,
      0.3 * rnd(),
      0.008 + 0.01 * rnd(),
    );
  }
  // The house with the attic, from behind.
  houses.push(0, -0.4335, 0.0064, 0.0052, 0, 0.0086, 0.0052, 1, 0.31);

  for (const [lat, lon, r, n] of KNOTS) {
    const [x, y] = toMap(99 + lon, 18 + lat);
    for (let i = 0; i < n; i++) {
      const p: Vec2 = [x + gauss(rnd) * r, y + gauss(rnd) * r];
      if (!wet(p, 0.004) && !painted(p[0], p[1]))
        lamp(p[0], p[1], Math.min(6, 0.8 * (1 - rnd()) ** -0.6), 0.6 + 0.4 * rnd(), 0.024);
    }
  }
  // The air over the town glows with it.
  for (let i = 0; i < 90; i++) {
    const p: Vec2 = [-1.3 + gauss(rnd) * 3.6, gauss(rnd) * 3.6];
    lamps.add(p[0], p[1], 70 * urban(p), 0.22, 0.9);
  }
  yield;
  TEMPLE_ROAD.slice(1).forEach((b, i) => {
    const a = TEMPLE_ROAD[i]!;
    for (let s = 0; s < 14; s++)
      if (rnd() < 0.8)
        lamps.add(
          mix(a[0], b[0], s / 14),
          mix(a[1], b[1], s / 14) + 0.02 * Math.sin(s * 0.9 + i),
          0.55,
          0.45,
          0,
        );
  });
  for (let i = 0; i < 90; i++)
    lamps.add(
      TEMPLE[0] + gauss(rnd) * 0.05,
      TEMPLE[1] + gauss(rnd) * 0.05,
      1.6 * rnd() + 0.4,
      0.75 + 0.25 * rnd(),
      0,
    );

  // Airport: runway edge lights, approach lights, a bright apron.
  flat.segment(
    [RUNWAY.x, RUNWAY.y - RUNWAY.half],
    [RUNWAY.x, RUNWAY.y + RUNWAY.half],
    0.36,
    [0.035, 0.05, 0.022],
    KIND.yard,
  );
  flat.segment(
    [RUNWAY.x, RUNWAY.y - RUNWAY.half],
    [RUNWAY.x, RUNWAY.y + RUNWAY.half],
    0.045,
    [0.07, 0.07, 0.075],
    KIND.road,
  );
  for (let s = -RUNWAY.half; s <= RUNWAY.half; s += 0.06)
    for (const o of [-0.026, 0.026]) lamps.add(RUNWAY.x + o, RUNWAY.y + s, 0.9, -1, 0);
  for (let i = 1; i < 9; i++)
    for (const o of [-0.03, 0, 0.03])
      lamps.add(RUNWAY.x + o, RUNWAY.y - RUNWAY.half - i * 0.06, 1.1, -1, 0);
  flat.add(RUNWAY.x + 0.34, RUNWAY.y + 0.65, 0.13, 0.52, 0, [0.09, 0.088, 0.085], KIND.roof);
  for (let i = 0; i < 26; i++)
    lamp(
      RUNWAY.x + 0.25 + 0.17 * rnd(),
      RUNWAY.y + 0.2 + 0.034 * i,
      0.5 + 1.4 * rnd() ** 2,
      0.8 + 0.2 * rnd(),
      0.04,
    );

  const stamp = g.program(STAMP_VS, STAMP_FS);
  const relief = g.program(SCREEN_VS, RELIEF_FS);
  yield* wait(relief);
  const hills = g.texture("r16f", 1024, 1024);
  g.bind(g.target(hills));
  relief.use({
    uRnd: noise,
    // Doi Suthep and Pui, the ranges east, north and south west of the plain.
    uRidge: [
      -12, 3.4, -13, 9, -14, 9, -15, 24, -13, -3, -17, -14, 24, 12, 30, -10, 26, 14, 34, 40, 6, 44,
      20, 38, -10, 36, -22, 44,
    ],
    uTall: [4.6, 1.75, 6, 1.25, 5, 1, 6, 0.95, 8, 1.1, 7, 1, 8, 1.2],
  });
  g.screen();
  yield;

  yield* wait(stamp);
  const edge = small ? 1024 : 2048;
  const layers: { vao: WebGLVertexArrayObject; count: number }[] = [];
  for (const { data } of [flat, pools, water]) {
    layers.push({
      vao: g.buffer(new Float32Array(data), STAMP_LAYOUT, 1),
      count: data.length / 10,
    });
    yield;
  }
  const maps: Record<string, Uniform> = { uRelief: hills };
  for (const [name, half, x, y] of [
    ["uC0", 8.5, -1.4, 0],
    ["uC1", 2, -0.5, 0],
    ["uC2", 0.4, 0, -0.25],
  ] as const) {
    const ground = g.texture("rgba8", edge, edge, { mips: true });
    const light = g.texture("rgba16f", edge, edge, { mips: true });
    const rect = [x, y, half];
    const texel = (2 * half) / edge;
    for (const [i, target] of [ground, light].entries()) {
      const into = g.target(target);
      g.bind(into);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const layer of i ? [1, 0, 2] : [0]) {
        g.bind(into);
        gl.enable(gl.BLEND);
        if (i === 0)
          gl.blendFuncSeparate(
            gl.SRC_ALPHA,
            gl.ONE_MINUS_SRC_ALPHA,
            gl.ONE,
            gl.ONE_MINUS_SRC_ALPHA,
          );
        else if (layer) gl.blendFunc(gl.ONE, gl.ONE);
        else gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        gl.colorMask(layer < 2, layer < 2, layer < 2, !i || layer === 2);
        if (layer === 2) gl.blendEquation(gl.MAX);
        stamp.use({
          uRnd: noise,
          uRect: rect,
          uTexel: texel,
          uMin: texel * 0.5,
          uField: half < 1 ? 0.008 : 0,
          uShade: i && !layer ? 1 : 0,
        });
        gl.bindVertexArray(layers[layer]!.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, layers[layer]!.count);
        gl.blendEquation(gl.FUNC_ADD);
        gl.colorMask(true, true, true, true);
        gl.disable(gl.BLEND);
        yield;
      }
      g.mips(target);
      yield;
    }
    Object.assign(maps, { [`${name}g`]: ground, [`${name}l`]: light, [`${name}r`]: rect });
  }

  const points = lamps.take();
  let flux = 0;
  for (let i = 2; i < points.length; i += 5) flux += points[i]!;
  return {
    maps,
    lamps: { vao: g.buffer(points, LIGHT_LAYOUT, 1), count: lamps.count },
    cars: { vao: g.buffer(new Float32Array(cars), [2, 3, 4], 1), count: cars.length / 9 },
    houses,
    trees,
    flux,
  };
}
