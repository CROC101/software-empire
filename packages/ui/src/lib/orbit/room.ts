/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
/** The attic room at the end: where its window is in the 1920x1080 picture and what covers the glass. */

export const ROOM = { w: 1920, h: 1080 };
/** Metres across the picture at the desk: a laptop, 34 cm wide, covers about 225 of its pixels. */
export const ROOM_WIDTH = 2.9;
/** Point of the picture the camera backs away from: in the lower right pane, over the river. */
export const EYE = { x: 1628, y: 474 };
/** Where the painted town has its vanishing point, and its focal length in picture pixels. */
export const HORIZON = { x: 1610, y: 445 };
export const FOCAL = 1713;

const path = (text: string) =>
  text.split(" ").map((p) => {
    const [x, y] = p.split(",").map(Number) as [number, number];
    return [1270 + x / 2.6, 60 + y / 2.6] as const;
  });

const GLASS = path(
  "670,88 560,125 450,185 350,265 270,355 200,450 150,560 118,660 104,760 104,830 112,930 135,1040 170,1120 230,1230 400,1400 640,1495 860,1495 1000,1470 1130,1410 1240,1320 1320,1215 1370,1110 1410,980 1432,860 1437,800 1437,742 1420,640 1385,520 1330,405 1250,295 1160,215 1060,155 960,115 860,92 745,80",
);
/** Bars, papers in the air, the croc. */
const COVER = [
  "668,40 745,40 745,1500 668,1500",
  "40,768 670,757 745,755 1450,741 1450,797 745,812 670,822 40,831",
  "0,400 60,408 170,418 100,470 40,500 0,512",
  "188,330 230,313 300,311 350,323 400,356 430,403 445,439 400,387 365,374 320,375 285,347 240,335",
  "530,418 600,431 660,428 724,414 690,482 650,547 590,582 520,609 455,619 390,604 326,578 420,543 480,498 515,453",
  "1122,613 1177,658 1222,718 1252,778 1264,830 1257,892 1232,942 1192,987 1111,1025 1116,960 1108,910 1078,850 1048,815 1016,782 1083,718 1113,658",
  "1353,1118 1490,1130 1490,1360 1415,1444 1340,1441 1260,1418 1180,1392 1250,1343 1300,1288 1338,1198",
  "0,1500 0,1303 110,1288 150,1248 205,1198 235,1148 265,1118 300,1114 320,1126 360,1116 400,1101 425,1101 455,1128 520,1135 550,1158 590,1170 605,1188 640,1198 672,1213 687,1243 707,1258 717,1288 737,1308 747,1343 772,1363 782,1393 802,1418 807,1438 832,1468 855,1500",
].map(path);

/** Opaque where one can see out, clear elsewhere, on a canvas of the given width. */
export function glassMask(w: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = (w * ROOM.h) / ROOM.w;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(w / ROOM.w, w / ROOM.w);
  [GLASS, ...COVER].forEach((line, i) => {
    if (i) ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    line.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
  });
  return canvas;
}

/** Eye above the river and distance to the bridge at the end, in km. They follow from the painting's horizon. */
export const EYE_HEIGHT = 0.014;
export const EYE_BACK = 0.42;

/** Houses of the painting: picture x, distance, width in pixels, depth in metres, ridge y, eaves y, turned, hip. */
export const PAINTED: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
])[] = [
  [1712, 130, 136, 7, 527, 566, 0, 1],
  [1675, 461, 32, 7, 462, 473, 0, 1],
  [1703, 407, 35, 7, 463, 476, 0, 1],
  [1756, 300, 68, 11, 475, 495, 1, 1],
  [1736, 583, 28, 8, 447, 456, 0, 1],
  [1569, 333, 27, 6, 478, 494, 0, 1],
  [1505, 300, 36, 6, 473, 487, 0, 1],
  [1457, 260, 62, 7, 450, 465, 0, 1],
  [1345, 300, 42, 7, 440, 453, 0, 1],
  [1365, 170, 78, 8, 466, 489, 0, 1],
  [1409, 230, 27, 3.6, 390, 431, 0, 0.02],
  [1535, 400, 26, 7, 459, 468, 0, 1],
  [1810, 250, 60, 8, 474, 494, 0, 1],
  [1300, 380, 60, 8, 452, 466, 0, 1],
];
export const PAINTED_TREES = [
  [1626, 118, 2.4],
  [1605, 128, 1.9],
  [1335, 330, 7.5],
  [1362, 350, 6.5],
  [1310, 340, 7],
  [1440, 330, 4],
  [1500, 420, 5],
  [1660, 520, 5],
  [1640, 560, 4.5],
  [1728, 420, 4.5],
  [1772, 460, 6],
  [1800, 420, 7],
  [1787, 330, 5],
  [1690, 280, 2.6],
  [1530, 340, 3.4],
  [1417, 250, 2.6],
] as const;

/** Ground that belongs to the painting: its houses, and the open view over the river. Kilometres at home. */
export function painted(x: number, y: number, margin = 0.004): boolean {
  const far = y + EYE_BACK;
  if (Math.abs(x) > 0.12 || far < -0.06 || far > 0.62) return false;
  // Open ground in front of the window; behind it only the lane the camera comes down.
  if (far < 0.05 && Math.abs(x) < (far > 0 ? 0.05 : 0.018)) return true;
  const px = (x * FOCAL) / Math.max(far, 0.02);
  if (far < 0.44 && px > -225 && px < 62) return true;
  return PAINTED.some(
    ([at, m, w, d]) =>
      Math.abs(px + HORIZON.x - at) < w / 2 + (margin * FOCAL) / far &&
      Math.abs(far * 1000 - m) < d + margin * 1000,
  );
}
