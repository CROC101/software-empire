/** The market's own units; the drawing and every position on it use them. */
export const WORLD = { w: 1600, h: 1000 } as const;

export type Point = { x: number; y: number };

/** Where a stall stands (middle of its floor). Two rows, the lower one in the gaps of the upper. */
export const SLOTS: readonly Point[] = [
  ...Array.from({ length: 6 }, (_, i) => ({ x: 140 + i * 264, y: i % 2 ? 268 : 292 })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 272 + i * 264, y: i % 2 ? 712 : 688 })),
];

/** The spot on the water in front of a stall. */
export const dock = (stall: Point): Point => ({ x: stall.x, y: stall.y + 165 });

const SPEED = 420;
/** The water a stall takes up; the raft goes round it. */
const HULL = { x: 118, y: 62 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Any point on the picture, moved to the nearest place the raft may be. */
export const onWater = (p: Point): Point => ({
  x: clamp(p.x, 100, WORLD.w - 100),
  y: clamp(p.y, 330, WORLD.h - 90),
});

const inHull = (p: Point, stalls: readonly Point[]) =>
  stalls.find((s) => Math.hypot((p.x - s.x) / HULL.x, (p.y - s.y) / HULL.y) < 1);

/** Where the raft can go for a tap at `p`: that spot, or the dock when a stall is on it. */
export const aim = (p: Point, stalls: readonly Point[]): Point => {
  const spot = onWater(p);
  const stall = inHull(spot, stalls);
  return stall ? dock(stall) : spot;
};

/** One step of `dt` seconds from `at` towards `goal`, sliding round the stalls in between. */
export function sail(at: Point, goal: Point, dt: number, stalls: readonly Point[]): Point {
  const dx = goal.x - at.x;
  const dy = goal.y - at.y;
  const left = Math.hypot(dx, dy);
  // the first frame can be stamped before the press, and a negative step ends in 0/0
  const go = SPEED * Math.max(0, dt);
  if (left <= go) return goal;
  const to = { x: at.x + (dx / left) * go, y: at.y + (dy / left) * go };
  const hit = inHull(to, stalls);
  if (!hit) return onWater(to);
  // sideways along the hull, on the side the goal is on, and a little outwards
  const side = goal.x >= hit.x ? 1 : -1;
  const out = at.y >= hit.y ? 1 : -1;
  return onWater({ x: at.x + side * go, y: at.y + out * go * 0.25 });
}

/** Which of the crocodile's 8 pictures faces the way he sails (0 = towards us, then his left). */
export const facing = (dx: number, dy: number) =>
  (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;

/** The stall the raft is moored at, or null out on open water. */
export function moored(at: Point, stalls: readonly Point[]): number | null {
  const i = stalls.findIndex((s) => Math.hypot(at.x - s.x, at.y - dock(s).y) < 70);
  return i < 0 ? null : i;
}
