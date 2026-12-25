import { over, project, unproject } from "./camera";
import { boundsOf, CARD_RATIO } from "./layout";
import type { SpreadId } from "./reading";
import type { Pose } from "./scene-gl";

/** A card's width in table radii: the same cards on the same table, near or far. */
export const CARD = 0.067;

/** Before the ritual, while the cards are mixed and dealt, and while they are read. */
export type View = "ask" | "deal" | "read";

interface Spot {
  x: number;
  z: number;
}

/** Where everything lies on the table, in table radii. */
export interface Board {
  pose: Pose;
  /** px per table radius the cards are drawn at: their largest size on the screen */
  unit: number;
  /** the spread's own zero point, see layout.ts */
  spread: Spot;
  /** the squared deck before and after dealing */
  deck: Spot;
  /** the loose heap while the cards are washed */
  heap: Spot & { rx: number; rz: number };
  /** the arc of the fan: its circle and half its angle */
  fan: Spot & { r: number; half: number };
  owl: Spot & { tall: number; onDeck: boolean };
  /** the lowest line of the screen that belongs to the table, px */
  bottom: number;
}

const RAISE = 0.42 * CARD_RATIO;

/** How far beside the spread the owl stands on a wide screen, in card widths. */
const ASIDE = 0.8;

/** Where the owl stands beside each spread (card widths) and how tall it looks (px). */
const PERCH: Record<
  SpreadId,
  { wide: number; phone: readonly [x: number, y: number, tall: number] }
> = {
  one: { wide: 0.3, phone: [1.25, 0.35, 100] },
  yesno: { wide: 0.3, phone: [1.25, 0.35, 100] },
  three: { wide: 0.3, phone: [1.2, -1.02, 64] },
  love: { wide: -0.7, phone: [1.15, -1.1, 84] },
  celtic: { wide: -1, phone: [-1.25, -1.15, 84] },
};

/**
 * A camera that leans over the table so that the strip `from`..`to` (card widths along the table)
 * fills a part of the screen, unless it is wider than that part or the cards would get too large.
 */
function lean(
  [left, right, top, bottom]: readonly [number, number, number, number],
  degrees: number,
  long: number,
  from: number,
  to: number,
  wide: number,
  largest: number,
) {
  const f = (bottom - top) * long;
  const pitch = (degrees * Math.PI) / 180;
  const sin = Math.sin(pitch);
  const cos = Math.cos(pitch);
  const v = 1 / (2 * long);
  const k = v / (sin - v * cos) + v / (sin + v * cos);
  const half = ((to - from) * CARD) / 2;
  // the widest line has to fit where cards look largest, at the reader's end of the strip
  const near = cos * half;
  const broad = (f * CARD * wide) / (right - left);
  const away = Math.max(
    (2 * half) / k,
    (broad * (broad + 2 * near)) / (broad + near),
    (f * CARD) / largest,
  );
  const middle = (away - Math.sqrt(away * away + 4 * cos * cos * half * half)) / (2 * cos);
  return {
    camera: (at: Spot) => over((left + right) / 2, (top + bottom) / 2, f, pitch, f / away, at),
    /** how far toward the reader a line of the strip lies from the point that is looked at */
    z: (cards: number) => middle - half + (cards - from) * CARD,
    /** px per table radius there */
    scale: (z: number) => f / (away - z * cos),
  };
}

/**
 * Lays out the table for a spread. The camera sees the spread and the fan in front of it in the
 * free part of the screen, and the table is turned so that its edge crosses the top right corner,
 * where the moonlit water is. For reading only the camera moves: nothing on the table does.
 */
export function boardFor(spread: SpreadId, view: View, w: number, h: number): Board {
  const wide = w >= 1024;
  const close = !wide && view === "ask";
  const left = wide ? Math.max(0, (w - 1440) / 2) + 96 + 448 : 8;
  const right = wide ? w - 32 : w - 8;
  const top = wide ? 84 : spread === "three" && !close ? 138 : 66;
  // the questions below need about 640 px, and what a tablet has left over goes to the table
  const bottom = wide ? h - 24 : close ? Math.min(480, Math.max(290, h - 640)) : h - 292;
  const grown = close ? (bottom - top) / 224 : 1;

  // everything that must fit, in card widths from the spread's zero point
  const box = boundsOf(spread);
  const mid = close ? 0 : box.x + box.w / 2;
  const deckAt = close ? 0 : box.y + box.h + 0.4 + RAISE + CARD_RATIO / 2;
  const from = close ? -CARD_RATIO / 2 - 0.5 : box.y - 0.1;
  const to = deckAt + CARD_RATIO / 2 + (close ? 0.2 : 0.55);
  const deal = lean(
    [left, right, top, bottom],
    wide ? 50 : 52,
    close ? 4 : 2.1,
    from,
    to,
    close ? 1.1 : box.w + (wide ? 1.9 : 0.1), // the owl needs its place beside the cards
    wide ? 164 : 128 * grown,
  );

  // the table's centre, from two points of the screen that its edge passes through
  const flat = deal.camera({ x: 0, z: 0 });
  const a = unproject(flat, wide ? left + (right - left) * 0.62 : w * 0.62, wide ? 64 : 56);
  const b = unproject(flat, w, wide ? h * 0.36 : close ? top + 148 * grown : 150);
  const reach = Math.hypot(b.x - a.x, b.z - a.z) / 2;
  const down = Math.sqrt(Math.max(0, 1 - reach * reach)) / (2 * reach);
  const table = {
    x: (a.x + b.x) / 2 - (b.z - a.z) * down,
    z: (a.z + b.z) / 2 + (b.x - a.x) * down,
  };
  const perch = PERCH[spread];
  const [px0, py0, tall] = wide
    ? [box.x + box.w + ASIDE, perch.wide, 168]
    : close
      ? [1.3, 0.2, 96 * grown]
      : perch.phone;
  // nothing hangs over the edge: the farthest card and the owl pull the table along
  for (const [x, y] of [close ? [0, 0] : [box.x + box.w, box.y], [px0, py0]] as const) {
    const to = { x: (x - mid) * CARD - table.x, z: deal.z(y) - table.z };
    const pull = Math.max(0, 1 - 0.95 / Math.hypot(to.x, to.z));
    table.x += to.x * pull;
    table.z += to.z * pull;
  }
  /** a point `x`, `y` card widths from the middle of the strip */
  const spot = (x: number, y: number) => ({
    x: (x - mid) * CARD - table.x,
    z: deal.z(y) - table.z,
  });
  const far = deal.camera({ x: -table.x, z: -table.z });

  const start = wide || spread === "three" ? top : 62;
  // on a phone the heading and the first card's button stay in sight below the spread
  const largest = wide
    ? box.w > 2
      ? 208
      : 264
    : Math.min(
        150,
        (w - 16) / (box.w + 0.1),
        Math.max(64, (h - start - 270) / (box.h + 0.3) / 0.92),
      );
  const end = wide ? h - 40 : start + (box.h + 0.3) * largest * 0.92;
  const read = lean(
    [left, right, start, end],
    60,
    2.3,
    box.y - 0.15,
    box.y + box.h + 0.15,
    box.w + (wide ? 1.6 : 0.1),
    largest,
  );
  const zero = spot(0, 0);
  // beside the spread stand the owl and the rest of the deck, so the look goes between them
  const at = { x: zero.x + (mid + (wide ? 0.7 : 0)) * CARD, z: zero.z - read.z(0) };
  const near = deal.z(deckAt);
  const scale = deal.scale(near);
  const camera = view === "read" ? read.camera(at) : far;

  const span = Math.min((right - left) / scale - CARD * 1.3, CARD * 9);
  const r = Math.max(span * 1.05, CARD * 7);
  const deck = spot(mid, deckAt);
  const owl = spot(px0, py0);
  return {
    pose: {
      camera,
      moon: { x: w * 0.82, y: 40, r: 26 },
      pin: wide,
      plain: wide ? [left - 40, h * 2] : [-240, close ? bottom : 0],
    },
    unit: Math.max(scale, read.scale(read.z(box.y + box.h))) * 1.04,
    spread: zero,
    // for the reading the owl sits on the rest; on a phone it leaves the screen, text is there
    deck:
      view !== "read"
        ? deck
        : wide
          ? spot(box.x + box.w + ASIDE, perch.wide + 0.3)
          : { x: at.x - (w / 2 / scale + CARD), z: zero.z },
    heap: {
      ...spot(mid, (from + to) / 2 + 0.2),
      rx: Math.min((right - left) / scale / 2 - CARD * 0.8, CARD * 4.6),
      rz: Math.min(((to - from) * CARD) / 2 - CARD * 0.9, CARD * 2.9),
    },
    fan: { x: deck.x, z: deck.z + r, r, half: Math.asin(Math.min(0.9, span / 2 / r)) },
    owl: {
      ...owl,
      tall: tall / project(far, owl.x, owl.z).scale,
      onDeck: wide && view === "read",
    },
    bottom: view === "read" ? end : bottom,
  };
}
