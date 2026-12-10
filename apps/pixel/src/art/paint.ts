/// Pixel art painted in code from a Look: a chibi anime figure on a 32x40 grid, facing right.
/// Shapes are filled flat, then two passes make it read as pixel art: a dark outline around the
/// silhouette, light on the top-left rim and shade on the bottom-right rim. No image files.
import { must } from "../game/must";
import type { Foe, Look } from "../game/data";

export const W = 32;
export const H = 40;
export type Grid = (string | null)[][];

const OUTLINE = "#1b1326";

export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => {
    const c = (n >> s) & 255;
    const v = amount < 0 ? c * (1 + amount) : c + (255 - c) * amount;
    return Math.round(Math.max(0, Math.min(255, v)))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

function canvas() {
  const g: Grid = Array.from({ length: H }, () => Array<string | null>(W).fill(null));
  const px = (x: number, y: number, c: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) must(g[y])[x] = c;
  };
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
  };
  /** filled ellipse in the box */
  const oval = (x: number, y: number, w: number, h: number, c: string) => {
    const cx = x + (w - 1) / 2;
    const cy = y + (h - 1) / 2;
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++)
        if (((i - cx) / (w / 2)) ** 2 + ((j - cy) / (h / 2)) ** 2 <= 1.05) px(i, j, c);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= steps; s++)
      px(
        Math.round(x0 + ((x1 - x0) * s) / (steps || 1)),
        Math.round(y0 + ((y1 - y0) * s) / (steps || 1)),
        c,
      );
  };
  return { g, px, rect, oval, line };
}

/** outline the silhouette, then light the top-left rim and shade the bottom-right rim */
function finish(g: Grid): Grid {
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= W || y >= H ? null : (must(g[y])[x] ?? null);
  const out: Grid = g.map((row) => [...row]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const row = must(g[y]);
      const c = row[x];
      if (!c) {
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) must(out[y])[x] = OUTLINE;
        continue;
      }
      if (c === OUTLINE || c === "#ffffff") continue;
      if (!at(x + 1, y) || !at(x, y + 1)) must(out[y])[x] = shade(c, -0.28);
      else if (!at(x - 1, y) || !at(x, y - 1)) must(out[y])[x] = shade(c, 0.22);
    }
  return out;
}

function weapon(p: ReturnType<typeof canvas>, look: Look) {
  const metal = "#d9e2f2";
  const grip = shade(look.trim, -0.35);
  switch (look.weapon) {
    case "sword":
      p.line(23, 26, 30, 9, metal);
      p.line(24, 26, 31, 9, shade(metal, -0.2));
      p.rect(21, 25, 5, 2, look.trim);
      p.rect(22, 27, 2, 3, grip);
      break;
    case "staff":
      p.line(25, 8, 25, 37, grip);
      p.oval(22, 3, 7, 7, look.trim);
      p.px(24, 5, "#ffffff");
      break;
    case "bow":
      for (let y = 12; y <= 34; y++)
        p.px(26 + Math.round(3 * Math.sin(((y - 12) / 22) * Math.PI)), y, grip);
      p.line(26, 12, 26, 34, "#f3f0e6");
      break;
    case "fist":
      p.rect(21, 24, 5, 5, look.trim);
      p.rect(21, 24, 5, 1, shade(look.trim, 0.3));
      break;
    case "spear":
      p.line(18, 36, 29, 4, grip);
      p.rect(28, 1, 3, 5, metal);
      p.px(29, 0, metal);
      p.rect(27, 7, 3, 1, look.trim);
      break;
    case "scythe":
      p.line(24, 6, 24, 37, grip);
      for (let i = 0; i < 9; i++)
        p.rect(24 - i, 5 + Math.round(i * 0.45), 1, 2, i < 7 ? metal : shade(metal, -0.2));
      break;
    case "daggers":
      p.line(22, 25, 27, 19, metal);
      p.rect(21, 25, 2, 2, look.trim);
      p.line(8, 26, 4, 21, metal);
      break;
  }
}

function hair(p: ReturnType<typeof canvas>, look: Look, back: boolean) {
  const c = look.hair;
  const d = shade(c, -0.25);
  if (back) {
    if (look.hairStyle === "long") p.rect(7, 10, 6, 18, d);
    if (look.hairStyle === "ponytail") {
      p.rect(4, 8, 5, 4, c);
      p.rect(3, 12, 4, 9, d);
    }
    if (look.hairStyle === "twin") {
      p.rect(5, 9, 4, 13, d);
      p.rect(22, 9, 4, 12, d);
    }
    if (look.hairStyle === "hood") p.oval(6, 2, 20, 22, look.outfit);
    if (look.cape) p.rect(9, 19, 6, 16, look.cape);
    return;
  }
  // cap of hair over the head
  p.oval(7, 2, 18, 12, c);
  p.rect(8, 7, 4, 7, c); // side lock at the back of the head
  switch (look.hairStyle) {
    case "spiky":
      for (const [x, y] of [
        [9, 0],
        [13, -1],
        [17, 0],
        [21, 1],
        [7, 3],
      ] as const)
        p.rect(x, y + 1, 3, 3, c);
      break;
    case "wild":
      for (const [x, y] of [
        [6, 2],
        [10, 0],
        [15, 0],
        [20, 1],
        [23, 4],
        [6, 8],
      ] as const)
        p.rect(x, y, 3, 3, c);
      break;
    case "bob":
      p.rect(8, 7, 3, 9, c);
      p.rect(21, 7, 3, 8, c);
      break;
    case "hood":
      p.oval(7, 1, 18, 12, look.outfit);
      p.rect(9, 8, 2, 5, c);
      break;
    default:
      break;
  }
  // fringe over the forehead, cut in steps
  p.rect(12, 8, 12, 2, c);
  p.rect(13, 10, 2, 1, c);
  p.rect(18, 10, 2, 1, c);
  p.rect(22, 10, 2, 2, c);
  if (look.horns) {
    p.rect(9, 0, 2, 4, "#f1e7d0");
    p.rect(20, 0, 2, 4, "#f1e7d0");
  }
}

/** a hero (or a boss with a hero's look), facing right */
export function paintHero(look: Look): Grid {
  const p = canvas();
  hair(p, look, true);
  // legs and boots
  p.rect(12, 30, 3, 6, shade(look.outfit, -0.3));
  p.rect(17, 30, 3, 6, shade(look.outfit, -0.3));
  p.rect(11, 35, 4, 3, shade(look.trim, -0.45));
  p.rect(17, 35, 5, 3, shade(look.trim, -0.45));
  // back arm, body, belt, front arm
  p.rect(9, 21, 3, 7, shade(look.outfit, -0.15));
  p.rect(11, 20, 10, 11, look.outfit);
  p.rect(11, 26, 10, 1, look.trim);
  p.rect(15, 20, 2, 6, look.trim);
  p.rect(20, 21, 3, 5, look.outfit);
  p.rect(21, 26, 2, 2, look.skin);
  p.rect(9, 28, 2, 1, look.skin);
  // head: big chibi face
  p.oval(9, 4, 16, 17, look.skin);
  p.rect(14, 19, 4, 2, look.skin); // neck
  hair(p, look, false);
  // eyes: tall anime eyes with a white catchlight, facing right
  for (const x of [16, 21]) {
    p.rect(x, 12, 2, 4, look.eyes);
    p.rect(x, 12, 2, 1, OUTLINE);
    p.px(x + 1, 13, "#ffffff");
  }
  p.px(15, 11, OUTLINE);
  p.px(23, 11, OUTLINE);
  p.px(19, 17, shade(look.skin, -0.4));
  p.px(22, 16, "#ff9bb0"); // blush
  p.px(15, 16, "#ff9bb0");
  weapon(p, look);
  return finish(p.g);
}

/** monsters face right too; the battle mirrors foes so they face the team */
export function paintFoe(foe: Foe): Grid {
  if (foe.boss?.look) return paintHero(foe.boss.look);
  const p = canvas();
  const c = foe.color;
  const s = foe.shade;
  const eye = (x: number, y: number) => {
    p.rect(x, y, 2, 3, "#ffffff");
    p.px(x + 1, y + 1, OUTLINE);
    p.px(x + 1, y + 2, OUTLINE);
  };
  switch (foe.shape) {
    case "slime":
      p.oval(5, 18, 22, 20, c);
      p.rect(5, 32, 22, 6, c);
      p.oval(9, 21, 6, 4, shade(c, 0.45));
      p.rect(7, 35, 18, 3, s);
      eye(16, 25);
      eye(21, 25);
      p.rect(18, 31, 3, 1, OUTLINE);
      break;
    case "wisp":
      p.oval(8, 14, 16, 18, c);
      for (const [x, y, h] of [
        [10, 6, 10],
        [15, 2, 14],
        [20, 7, 9],
      ] as const)
        p.rect(x, y, 3, h, c);
      p.oval(11, 18, 10, 10, shade(c, 0.5));
      p.rect(12, 31, 3, 4, s);
      p.rect(18, 31, 3, 6, s);
      eye(14, 21);
      eye(19, 21);
      break;
    case "golem":
      p.rect(6, 12, 20, 18, c);
      p.rect(9, 4, 14, 10, c);
      p.rect(2, 14, 5, 14, s);
      p.rect(25, 14, 5, 14, s);
      p.rect(8, 30, 6, 8, s);
      p.rect(18, 30, 6, 8, s);
      p.rect(10, 17, 12, 2, shade(c, -0.2));
      p.rect(14, 22, 5, 5, "#7fe3ff"); // core
      p.rect(15, 7, 2, 2, "#ffe066");
      p.rect(20, 7, 2, 2, "#ffe066");
      break;
    case "bat":
      p.oval(10, 14, 12, 12, c);
      for (let i = 0; i < 8; i++) {
        p.rect(1 + i, 12 + Math.abs(4 - i), 1, 10 - Math.abs(4 - i), s);
        p.rect(23 + i, 12 + Math.abs(3 - i), 1, 10 - Math.abs(3 - i), s);
      }
      p.rect(11, 10, 3, 5, c);
      p.rect(18, 10, 3, 5, c);
      eye(13, 18);
      eye(18, 18);
      p.px(16, 23, "#ffffff");
      p.px(18, 23, "#ffffff");
      break;
    case "knight":
      p.rect(10, 4, 12, 12, c);
      p.rect(13, 9, 9, 2, OUTLINE);
      p.px(18, 9, "#ff4d4d");
      p.px(20, 9, "#ff4d4d");
      p.rect(15, 0, 2, 4, "#c8323c");
      p.rect(9, 16, 14, 14, s);
      p.rect(10, 17, 12, 4, c);
      p.rect(11, 30, 4, 8, s);
      p.rect(18, 30, 4, 8, s);
      p.rect(3, 17, 7, 11, c); // shield
      p.rect(5, 19, 3, 7, "#e3c16f");
      p.line(23, 27, 30, 8, "#d9e2f2");
      p.rect(21, 26, 5, 2, "#e3c16f");
      break;
  }
  return finish(p.g);
}

/** horizontal runs of one colour, so an SVG needs ~150 rects instead of ~800 */
export function runs(g: Grid) {
  const out: { x: number; y: number; w: number; c: string }[] = [];
  g.forEach((row, y) => {
    let x = 0;
    while (x < W) {
      const c = row[x];
      if (!c) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < W && row[x + w] === c) w++;
      out.push({ x, y, w, c });
      x += w;
    }
  });
  return out;
}
