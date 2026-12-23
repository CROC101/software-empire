/** A sticker on the lid: centre in % of the lid, turn in degrees. */
export type Spot = { x: number; y: number; r: number };

const inside = (v: number) => Math.min(94, Math.max(6, v));

/** Moves a sticker, keeping its centre on the lid so it can always be grabbed again. */
export const step = (s: Spot, dx: number, dy: number): Spot => ({
  ...s,
  x: inside(s.x + dx),
  y: inside(s.y + dy),
});

/** The view after dragging `dx` px from `view`; wraps round in both directions. */
export const turned = (view: number, dx: number, pxPerView: number, views: number) =>
  (((view + Math.round(dx / pxPerView)) % views) + views) % views;
