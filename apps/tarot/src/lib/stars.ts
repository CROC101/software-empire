/**
 * The star map printed on the zodiac wheel. Every star stands where it stands in the sky: right
 * ascension in hours, declination in degrees (J2000) and magnitude, then which stars are joined.
 */
const ZODIAC: Record<string, [stars: string, lines: string]> = {
  aries: ["2.120 23.46 2.0,1.911 20.81 2.6,1.892 19.29 3.9,2.833 27.26 3.6", "3-0-1-2"],
  taurus: [
    "4.599 16.51 .9,5.438 28.61 1.7,5.627 21.14 3,4.330 15.63 3.7,4.382 17.54 3.8,4.477 19.18 3.5,4.478 15.87 3.4,4.011 12.49 3.5,3.414 9.03 3.6,3.453 9.73 3.7,3.791 24.11 2.9,4.704 22.96 4.3",
    "1-11-5-4-3-6-0-2 3-7-9-8",
  ],
  gemini: [
    "7.577 31.89 1.6,7.755 28.03 1.1,6.629 16.40 1.9,7.335 21.98 3.5,6.732 25.13 3,7.069 20.57 3.8,6.248 22.51 3.3,6.383 22.51 2.9,7.186 30.25 4.4,6.755 12.90 3.4,7.302 16.54 3.6,7.741 24.40 3.6,7.599 26.90 4.1,6.483 20.21 4.2,6.880 33.96 3.6,7.429 27.80 3.8",
    "0-8-4-7-6 4-13 14-8-15-12-1 12-3-5-2 3-10-9 12-11",
  ],
  cancer: [
    "8.975 11.86 4.3,8.275 9.19 3.5,8.745 18.15 3.9,8.721 21.47 4.7,8.778 28.76 4",
    "4-3-2-0 2-1",
  ],
  leo: [
    "10.140 11.97 1.4,10.122 16.76 3.5,10.333 19.84 2,10.278 23.42 3.4,9.879 26.01 3.9,9.764 23.77 3,11.237 15.43 3.3,11.235 20.52 2.6,11.818 14.57 2.1",
    "5-4-3-2-1-0-6-8-7-2 6-7",
  ],
  virgo: [
    "13.420 -11.16 1,12.694 -1.45 2.7,13.036 10.96 2.8,12.927 3.40 3.4,13.578 -.60 3.4,13.166 -5.54 4.4,12.332 -.67 3.9,11.845 1.77 3.6,11.764 6.53 4,14.027 1.55 4.3,14.771 1.89 3.7,14.267 -6 4.1,14.718 -5.66 3.9",
    "2-3-1-6-7-8 1-5-0 3-4-9-10 4-11-12",
  ],
  libra: [
    "14.848 -16.04 2.8,15.284 -9.38 2.6,15.592 -14.79 3.9,15.068 -25.28 3.3,15.617 -28.14 3.6,15.644 -29.78 3.7",
    "3-0-1-2-4-5 0-2",
  ],
  scorpio: [
    "16.490 -26.43 1,16.091 -19.81 2.5,16.006 -22.62 2.3,15.981 -26.11 2.9,15.948 -29.21 3.9,16.353 -25.59 2.9,16.598 -28.22 2.8,16.836 -34.29 2.3,16.865 -38.05 3,16.910 -42.36 3.6,17.203 -43.24 3.3,17.622 -43 1.9,17.793 -40.13 3,17.708 -39.03 2.4,17.560 -37.10 1.6,17.513 -37.30 2.7",
    "1-2-3-4 2-5-0-6-7-8-9-10-11-12-13-14-15",
  ],
  sagittarius: [
    "18.403 -34.39 1.9,18.350 -29.83 2.7,18.466 -25.42 2.8,18.097 -30.42 3,18.921 -26.30 2.1,19.044 -29.88 2.6,18.761 -26.99 3.2,19.116 -27.67 3.3,18.294 -36.76 3.1,18.229 -21.06 3.9,19.163 -21.02 2.9,18.962 -21.11 3.5",
    "9-2-1-3-0-1-6-2 6-4-7-5-6 5-0-8 4-11-10",
  ],
  capricorn: [
    "20.301 -12.55 3.6,20.350 -14.78 3.1,20.768 -25.27 4.1,20.864 -26.92 4.1,21.444 -22.41 3.7,21.099 -17.23 4.1,21.371 -16.84 4.3,21.668 -16.66 3.7,21.784 -16.13 2.9,21.618 -19.47 4.5",
    "0-1-2-3-4-9-8-7-6-5-0",
  ],
  aquarius: [
    "21.526 -5.57 2.9,22.096 -.32 3,22.361 -1.39 3.8,22.481 -.02 3.7,22.589 -.12 4,22.421 1.38 4.7,22.911 -15.82 3.3,22.877 -7.58 3.7,20.795 -9.50 3.8,22.281 -7.78 4.2,22.827 -13.59 4,23.157 -21.17 3.7",
    "8-0-1-2-3-4 3-5 1-9-7-10-6-11",
  ],
  pisces: [
    "2.034 2.76 3.8,1.525 15.35 3.6,23.286 3.28 3.7,23.989 6.86 4,23.666 5.63 4.1,23.466 6.38 4.3,23.449 1.26 5,23.701 1.78 4.5,.811 7.59 4.4,1.049 7.89 4.3,1.229 7.58 4.9,1.503 6.14 4.8,1.691 5.49 4.5,1.757 9.16 4.3,1.191 21.04 4.7,1.229 24.58 4.7,1.194 30.09 4.5,1.324 27.26 4.7",
    "2-6-7-4-5-2 4-3-8-9-10-11-12-0-13-1-14-15-16-17-15",
  ],
};

/** The rest of the northern sky, as far as the wheel shows it. */
const NORTH: [stars: string, lines: string][] = [
  // the great bear, the little bear, Cassiopeia, Cepheus, and the dragon round the middle
  [
    "11.062 61.75 1.8,11.031 56.38 2.4,11.897 53.70 2.4,12.257 57.03 3.3,12.901 55.96 1.8,13.399 54.93 2,13.792 49.31 1.9",
    "6-5-4-3-0-1-2-3",
  ],
  [
    "2.530 89.26 2,17.537 86.59 4.4,16.766 82.04 4.2,15.734 77.80 4.3,14.845 74.16 2.1,15.346 71.83 3.1,16.292 75.76 5",
    "0-1-2-3-4-5-6-3",
  ],
  [".153 59.15 2.3,.675 56.54 2.2,.945 60.72 2.5,1.430 60.24 2.7,1.907 63.67 3.4", "0-1-2-3-4"],
  [
    "21.310 62.59 2.5,21.478 70.56 3.2,23.656 77.63 3.2,22.828 66.20 3.5,22.181 58.20 3.4",
    "0-1-2-3-4-0 1-3",
  ],
  [
    "11.523 69.33 3.8,12.558 69.79 3.9,14.073 64.38 3.7,15.416 58.97 3.3,16.032 58.57 4,16.400 61.51 2.7,17.146 65.72 3.2,18.351 72.73 3.6,19.803 70.27 3.8,19.209 67.66 3.1,17.892 56.87 3.8,17.536 55.18 4.9,17.507 52.30 2.8,17.943 51.49 2.2",
    "0-1-2-3-4-5-6-7-8-9-10-11-12-13-10",
  ],
  // the swan, the lyre, the eagle, the dolphin
  [
    "20.691 45.28 1.3,20.371 40.26 2.2,20.770 33.97 2.5,19.750 45.13 2.9,19.512 27.96 3.1",
    "0-1-4 2-1-3",
  ],
  [
    "18.616 38.78 0,18.746 37.61 4.4,18.908 36.90 4.3,18.982 32.69 3.2,18.835 33.36 3.5",
    "0-1-2-3-4-1",
  ],
  [
    "19.771 10.61 2.7,19.846 8.87 .8,19.922 6.41 3.7,19.090 13.86 3,19.425 3.12 3.4,19.104 -4.88 3.4,20.188 -.82 3.2",
    "0-1-2-6 3-4-5 1-4",
  ],
  [
    "20.554 11.30 4,20.626 14.60 3.6,20.661 15.91 3.8,20.778 16.12 4.3,20.724 15.08 4.4",
    "0-1-2-3-4-1",
  ],
  // Hercules, the northern crown, the herdsman, the hunting dogs, the serpent bearer
  [
    "16.688 31.60 2.8,16.715 38.92 3.5,17.251 36.81 3.2,17.005 30.93 3.9,16.504 21.49 2.8,17.251 24.84 3.1",
    "4-0-1-2-3-0 3-5",
  ],
  [
    "15.549 31.36 4.1,15.464 29.11 3.7,15.578 26.72 2.2,15.712 26.30 3.8,15.827 26.07 4.6,15.960 26.88 4.2",
    "0-1-2-3-4-5",
  ],
  [
    "14.261 19.18 0,14.750 27.07 2.4,15.258 33.32 3.5,15.032 40.39 3.5,14.535 38.31 3,14.531 30.37 3.6,13.911 18.40 2.7",
    "6-0-1-2-3-4-5-0",
  ],
  ["12.934 38.32 2.9,12.562 41.36 4.3", "0-1"],
  [
    "17.582 12.56 2.1,16.961 9.38 3.2,16.239 -3.69 2.8,16.619 -10.57 2.6,17.173 -15.73 2.4,17.725 4.57 2.8,16.515 1.98 3.8",
    "0-1-6-2-3-4-5-0",
  ],
  // Andromeda with the winged horse, the triangle, Perseus, the charioteer
  [
    ".140 29.09 2.1,23.063 28.08 2.4,23.079 15.21 2.5,.221 15.18 2.8,.656 30.86 3.3,1.162 35.62 2.1,2.065 42.33 2.2,22.691 10.83 3.4,22.170 6.20 3.5,21.736 9.88 2.4,22.717 30.22 2.9",
    "10-1-2-3-0-1 0-4-5-6 2-7-8-9",
  ],
  ["1.885 29.58 3.4,2.159 34.99 3,2.289 33.85 4", "0-1-2-0"],
  [
    "3.405 49.86 1.8,3.080 53.51 2.9,2.845 55.90 3.8,3.715 47.79 3,3.964 40.01 2.9,3.902 31.88 2.9,3.136 40.96 2.1,3.086 38.84 3.4",
    "2-1-0-3-4-5 0-6-7",
  ],
  [
    "5.278 46.00 .1,5.992 44.95 1.9,5.995 37.21 2.6,5.438 28.61 1.7,4.950 33.17 2.7,5.033 43.82 3",
    "0-1-2-3-4-5-0",
  ],
  // on the southern edge: Orion's shoulders, the little dog, the whale's head, the water snake's
  // head and heart, the raven, Fomalhaut
  ["5.920 7.41 .5,5.419 6.35 1.6,5.586 9.93 3.4", "0-1-2-0"],
  ["7.655 5.23 .3,7.453 8.29 2.9", "0-1"],
  ["3.038 4.09 2.5,2.722 3.24 3.5,2.469 8.46 4.3,2.749 10.11 4.3,2.995 8.91 4.7", "0-1-2-3-4-0"],
  [
    "8.923 5.95 3.1,8.780 6.42 3.4,8.628 5.70 4.1,8.646 3.34 4.4,8.720 3.40 4.3,9.460 -8.66 2",
    "0-1-2-3-4-0",
  ],
  ["12.263 -17.54 2.6,12.498 -16.52 3,12.573 -23.40 2.7,12.169 -22.62 3", "0-1-2-3-0"],
  ["22.961 -29.62 1.2", ""],
];

const RAD = Math.PI / 180;
/** The tilt of the earth's axis, which is the angle between the equator and the sun's path. */
const TILT = 23.4393 * RAD;
/** Where เมษ begins on the sun's path of J2000: the sun stands there about 14 April. */
const ARIES = 23.9;
/** The map ends this many degrees south of the sun's path. */
const EDGE = 23;

/** A star's place along the sun's path, counted from the start of เมษ, and how far north of it. */
export function eclipticOf(ra: number, dec: number) {
  const a = ra * 15 * RAD;
  const d = dec * RAD;
  const lon = Math.atan2(Math.sin(a) * Math.cos(TILT) + Math.tan(d) * Math.sin(TILT), Math.cos(a));
  const lat = Math.asin(Math.sin(d) * Math.cos(TILT) - Math.cos(d) * Math.sin(TILT) * Math.sin(a));
  return { deg: (lon / RAD - ARIES + 720) % 360, lat: lat / RAD };
}

/** How far from the middle a latitude lies. Stereographic, as on an astrolabe: shapes stay true. */
export const farOf = (lat: number) =>
  Math.tan((45 - lat / 2) * RAD) / Math.tan((45 + EDGE / 2) * RAD);

/**
 * A point of the wheel, `far` from its middle at `deg` degrees from the start of เมษ. The signs
 * run against the clock, as they do in the sky and on a Thai chart, and เมษ is at the top.
 */
export function onWheel(deg: number, far: number): [x: number, y: number] {
  const a = (deg - 15) * RAD;
  return [-Math.sin(a) * far, -Math.cos(a) * far];
}

export interface Figure {
  /** x and y with the map's radius as 1, and the magnitude */
  stars: [x: number, y: number, mag: number][];
  /** chains of stars, by index */
  lines: number[][];
}

type Place = (ra: number, dec: number) => [x: number, y: number];

const wheel: Place = (ra, dec) => {
  const { deg, lat } = eclipticOf(ra, dec);
  return onWheel(deg, farOf(lat));
};

function figureOf([stars, lines]: [string, string], place = wheel): Figure {
  return {
    stars: stars.split(",").map((star) => {
      const [ra = 0, dec = 0, mag = 0] = star.split(" ").map(Number);
      return [...place(ra, dec), mag];
    }),
    lines: lines ? lines.split(" ").map((chain) => chain.split("-").map(Number)) : [],
  };
}

export const ZODIAC_FIGURES = Object.fromEntries(
  Object.entries(ZODIAC).map(([id, raw]) => [id, figureOf(raw)]),
);
export const NORTH_FIGURES = NORTH.map((raw) => figureOf(raw));

/** Bangkok's latitude, by which the paths of the rising stars lean to the south there. */
const LEAN = 13.75 * RAD;

/**
 * A sign as it rises in the east over Bangkok: what comes up first is on top, south is on the
 * right. As large as fits a box 1 wide and `tall` high round 0, 0.
 */
export function risingFigure(id: string, tall: number): Figure | null {
  const raw = ZODIAC[id];
  if (!raw) return null;
  const [ra0 = 0, dec0 = 0] = raw[0].split(" ").map(Number);
  const figure = figureOf(raw, (ra, dec) => {
    // the hours run on past midnight
    const later = (((ra - ra0 + 36) % 24) - 12) * 15 * Math.cos(dec0 * RAD);
    const south = dec0 - dec;
    return [
      south * Math.cos(LEAN) - later * Math.sin(LEAN),
      later * Math.cos(LEAN) + south * Math.sin(LEAN),
    ];
  });
  const xs = figure.stars.map(([x]) => x);
  const ys = figure.stars.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(1 / (right - left), tall / (bottom - top));
  return {
    ...figure,
    stars: figure.stars.map(([x, y, mag]) => [
      (x - (left + right) / 2) * scale,
      (y - (top + bottom) / 2) * scale,
      mag,
    ]),
  };
}
