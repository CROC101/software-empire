import type { SpreadId } from "./reading";

/** Where a card of a spread lies: x right and y down from the middle, in card widths. */
export interface Place {
  x: number;
  y: number;
  /** quarter turn, for the card that crosses another */
  crossed?: boolean;
}

/** A card's height for a width of 1, the size of the scans. */
export const CARD_RATIO = 731 / 420;

const COL = 1.16;
const ROW = CARD_RATIO + 0.14;

/** The five spreads as they are laid on a table, in the order of their positions. */
export const LAYOUT: Record<SpreadId, readonly Place[]> = {
  one: [{ x: 0, y: 0 }],
  yesno: [{ x: 0, y: 0 }],
  three: [-1, 0, 1].map((i) => ({ x: i * COL, y: 0 })),
  love: [
    { x: -COL, y: 0 },
    { x: COL, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: ROW },
    { x: 0, y: -ROW },
  ],
  // the cross, then the staff beside it from the bottom up
  celtic: [
    { x: 0, y: 0 },
    { x: 0, y: 0, crossed: true },
    { x: 0, y: ROW },
    { x: -1.46, y: 0 },
    { x: 0, y: -ROW },
    { x: 1.46, y: 0 },
    { x: 2.86, y: ROW * 1.5 },
    { x: 2.86, y: ROW * 0.5 },
    { x: 2.86, y: -ROW * 0.5 },
    { x: 2.86, y: -ROW * 1.5 },
  ],
};

/** The box a spread fills, in card widths. */
export function boundsOf(id: SpreadId) {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const { x, y, crossed } of LAYOUT[id]) {
    const [hw, hh] = crossed ? [CARD_RATIO / 2, 0.5] : [0.5, CARD_RATIO / 2];
    x0 = Math.min(x0, x - hw);
    x1 = Math.max(x1, x + hw);
    y0 = Math.min(y0, y - hh);
    y1 = Math.max(y1, y + hh);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
