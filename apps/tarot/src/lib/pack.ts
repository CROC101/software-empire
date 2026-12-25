import { CARD, type Board } from "./board";
import { LAYOUT } from "./layout";
import { draw, type Drawn, type SpreadId } from "./reading";

export const DECK_SIZE = 78;

/** How something lies on the table: table radii, and degrees in its own plane and up from it. */
export interface Lie {
  x: number;
  z: number;
  y: number;
  a: number;
  lean: number;
  /** 0 face down, 180 face up */
  turn: number;
}
const KEYS = ["x", "z", "y", "a", "lean"] as const;

interface Body {
  at: Lie;
  v: Lie;
  /** the position in the spread it was taken for, or -1 */
  pick: number;
  since: number;
  /** when it begins to turn over */
  turned: number;
}

/** What the hand does with the pack: squared, washed on the table, lifted for the cut, fanned. */
export type PackStage = "deck" | "heap" | "cut" | "fan";

const THICK = (CARD * 0.38) / DECK_SIZE;
const FLIGHT = 0.52;
const SWEEP = 0.75;
const TURN = 0.66;

const lie = (x = 0, z = 0, y = 0, a = 0, lean = 0): Lie => ({ x, z, y, a, lean, turn: 0 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Critically damped: goes to its place and stays there, at any frame rate. */
function pull(b: Body, to: Lie, omega: number, dt: number) {
  const e = Math.exp(-omega * dt);
  let rest = 0;
  for (const k of KEYS) {
    const d = b.at[k] - to[k];
    const c = b.v[k] + omega * d;
    b.at[k] = to[k] + (d + c * dt) * e;
    b.v[k] = (b.v[k] - omega * c * dt) * e;
    rest +=
      (Math.abs(b.at[k] - to[k]) + Math.abs(b.v[k]) * 0.05) *
      (k === "a" || k === "lean" ? 0.01 : 1);
  }
  return rest > 0.0004;
}

/**
 * A fan of `n` cards along 0..1 that opens round card `at`: the ends and the card itself stay where
 * they are, its neighbours move apart until they are `gap` from one another.
 */
export function fanned(j: number, at: number, n: number, gap: number) {
  if (n < 2) return 0.5;
  const base = 1 / (n - 1);
  const room = (j < at ? at : n - 1 - at) * base;
  if (j === at || room === 0) return j * base;
  const k = clamp(gap / base - 1, 0, 6);
  const x = (Math.abs(j - at) * base) / room;
  return at * base + Math.sign(j - at) * room * (((1 + k) * x) / (1 + k * x));
}

/** The pack of cards as a thing: 78 bodies with weight. The order of the cards is really theirs. */
export function createPack() {
  // small irregularities, always the same: no deck is ever perfectly square
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wob = Array.from(
    { length: DECK_SIZE },
    () => [rand() - 0.5, rand() - 0.5, rand()] as const,
  );
  const loose = wob.map(([a, b, c]) => ({
    r: Math.sqrt(c),
    turn: (a + b + c) * Math.PI * 4,
    a: (a + 0.5 * b) * 240,
  }));

  const body = (): Body => ({ at: lie(), v: lie(), pick: -1, since: 0, turned: Infinity });
  let bodies: Body[] = wob.map(body);
  /** the stitched places of the spread, which move when another spread is chosen */
  const marks = Array.from({ length: 10 }, body);
  const owl = body();
  // bottom card first; which card is which is decided by the browser's own secure randomness
  let order: Drawn[] = draw(DECK_SIZE);
  let chosen: Drawn[] = [];
  let stage: PackStage = "deck";
  let since = 0;
  let cut = 0;
  let swapped = true;
  let placed = false;
  let spilled = false;
  let mixed = 0;
  let wash = -Infinity;
  let raised = -1;
  const hand = { x: 0, z: 0, px: 0, pz: 0, vx: 0, vz: 0, down: false, moved: 0 };

  const rest = () => bodies.flatMap((b, i) => (b.pick < 0 ? [i] : []));

  /** Hands in the heap: cards under them are dragged along and turned, and glide when let go. */
  function washed(b: Body, i: number, dt: number, still: boolean, board: Board) {
    const { heap } = board;
    if (hand.down) {
      const dx = b.at.x - hand.x;
      const dz = b.at.z - hand.z;
      const near = Math.exp(-(dx * dx + dz * dz) / (CARD * (still ? 1.9 : 1.15)) ** 2);
      const grip = 1 - Math.exp(-(9 + (13 * i) / DECK_SIZE) * near * dt);
      // a hand that rests turns the cards round itself
      const [tx, tz] = still ? [-dz * 5.2 - dx * 0.6, dx * 5.2 - dz * 0.6] : [hand.vx, hand.vz];
      b.v.x += (tx - b.v.x) * grip;
      b.v.z += (tz - b.v.z) * grip;
      const spin = still ? 190 : ((dx * hand.vz - dz * hand.vx) / (CARD * CARD)) * 34;
      b.v.a += (clamp(spin, -420, 420) - b.v.a) * grip * 0.8;
    }
    const qx = (b.at.x - heap.x) / heap.rx;
    const qz = (b.at.z - heap.z) / heap.rz;
    const over = Math.hypot(qx, qz) - 1;
    if (over > 0) {
      b.v.x -= qx * heap.rx * over * 60 * dt;
      b.v.z -= qz * heap.rz * over * 60 * dt;
    }
    const drag = Math.exp(-3.4 * dt);
    for (const k of ["x", "z", "a"] as const) {
      b.v[k] *= drag;
      b.at[k] += b.v[k] * dt;
    }
    const speed = Math.hypot(b.v.x, b.v.z);
    mixed += speed * dt;
    b.at.y += (i * THICK * 0.3 - b.at.y) * Math.min(1, dt * 12);
    b.at.lean *= drag;
    return speed > 0.002 || Math.abs(b.v.a) > 1;
  }

  return {
    get bodies(): readonly Body[] {
      return bodies;
    },
    marks: marks as readonly Body[],
    owl: owl as Readonly<Body>,
    /** bottom card first */
    get order(): readonly Drawn[] {
      return order;
    },
    /** how far the cards have been moved in the heap, in table radii per card */
    get mixed() {
      return mixed / DECK_SIZE;
    },
    get left() {
      return rest().length;
    },
    /** the cards of the spread, first position first */
    get chosen(): readonly Drawn[] {
      return chosen;
    },

    /** A hand is laid on the cards, moves over them, and is taken away. */
    press(x: number, z: number) {
      Object.assign(hand, { x, z, px: x, pz: z, vx: 0, vz: 0, down: true });
    },
    drag(x: number, z: number) {
      [hand.x, hand.z] = [x, z];
    },
    release() {
      hand.down = false;
    },

    go(next: PackStage, time: number, cards = 0) {
      if (next === stage && placed && next !== "deck") return;
      if (stage === "heap" && next !== "heap") {
        // gathering: the cards go onto the pile as the hand meets them, so the washing decides
        const met = bodies.map((b, i) => [b.at.x * 0.8 + b.at.z * 0.6, i] as const);
        met.sort((a, b) => a[0] - b[0]);
        order = met.flatMap(([, i]) => order[i] ?? []);
      }
      if (next === "heap") {
        order = draw(DECK_SIZE);
        mixed = 0;
        spilled = false;
      }
      if (next === "heap") this.reset();
      stage = next;
      since = time;
      cut = cards;
      swapped = !(next === "fan" && cards > 0);
      hand.down = false;
    },

    /** Puts everything back into one deck, for a new question. */
    reset() {
      chosen = [];
      for (const b of bodies) [b.pick, b.turned, b.at.turn] = [-1, Infinity, 0];
    },

    /** Turns over the first `shown` cards of the spread, one after another. */
    turnTo(shown: number, time: number) {
      const closed = bodies.filter((b) => b.pick >= 0 && b.pick < shown && b.turned === Infinity);
      closed.sort((a, b) => a.pick - b.pick);
      closed.forEach((b, i) => {
        b.turned = time + i * 120;
      });
    },

    /** Lifts one card of the spread a little, the one that is being read. */
    raise(pick: number) {
      raised = pick;
    },

    lift(cards: number) {
      cut = cards;
    },

    washAlone(time: number) {
      wash = time;
    },

    shake(x: number, z: number) {
      bodies.forEach((b, i) => {
        const [a, c, k] = wob[(i * 7 + Math.floor(mixed * 9)) % DECK_SIZE] ?? [0, 0, 0];
        b.v.x += (x * (0.4 + k) + a * 0.9) * 0.5;
        b.v.z += (z * (0.4 + k) + c * 0.9) * 0.5;
        b.v.a += (a + c) * 420;
      });
    },

    /** Takes the card `at` (counted along the fan) for the next position of the spread. */
    take(at: number, time: number) {
      const index = rest()[at] ?? -1;
      const [b, card] = [bodies[index], order[index]];
      if (!b || !card) return undefined;
      b.pick = chosen.length;
      b.since = time;
      chosen = [...chosen, card];
      return { index, card };
    },

    /** One frame. False when everything lies still and nothing more will move by itself. */
    frame(
      time: number,
      step: number,
      board: Board,
      spread: SpreadId,
      fan: { at: number; pull: number },
      calm: boolean,
    ): boolean {
      const t = calm ? 99 : (time - since) / 1000;
      const dt = calm || !placed ? 9 : step;
      let busy = false;

      // the lower part goes on top: count the cards anew while both piles lie apart
      if (stage === "fan" && !swapped && t > 0.46) {
        const at = DECK_SIZE - cut;
        bodies = [...bodies.slice(at), ...bodies.slice(0, at)];
        order = [...order.slice(at), ...order.slice(0, at)];
        swapped = true;
      }

      if (stage === "heap") {
        const w = (time - wash) / 1000;
        const alone = w >= 0 && w < 1.7;
        if (alone) {
          const turn = w * 7.4;
          hand.x = board.heap.x + Math.cos(turn) * board.heap.rx * (0.75 - w * 0.2);
          hand.z = board.heap.z + Math.sin(turn * 1.31) * board.heap.rz * 0.8;
          if (!hand.down) [hand.px, hand.pz] = [hand.x, hand.z];
          hand.down = true;
        } else if (wash > -Infinity) {
          wash = -Infinity;
          hand.down = false;
        }
        const quick = Math.min(1, step * 22);
        hand.vx += (clamp((hand.x - hand.px) / Math.max(step, 0.004), -3, 3) - hand.vx) * quick;
        hand.vz += (clamp((hand.z - hand.pz) / Math.max(step, 0.004), -3, 3) - hand.vz) * quick;
        if (Math.hypot(hand.x - hand.px, hand.z - hand.pz) > CARD * 0.02) hand.moved = time;
        [hand.px, hand.pz] = [hand.x, hand.z];
        busy = hand.down || t < 1.1;
      }
      const still = time - hand.moved > 160;

      const lying = rest();
      const m = lying.length;
      const place = new Map(lying.map((i, j) => [i, j]));
      const start = cut > 0 ? 0.98 : 0.34;
      const swept = clamp((t - start - 0.22) / SWEEP, 0, 1);
      const front = 1 - (1 - swept) ** 2;
      if (stage === "fan" && swept < 1) busy = true;

      const seat = board.owl.onDeck && stage === "deck" ? m * THICK : 0;
      busy = pull(owl, lie(board.owl.x, board.owl.z, seat), 6, dt) || busy;
      marks.forEach((b, i) => {
        const p = LAYOUT[spread][i] ?? { x: 0, y: 0 };
        const to = lie(
          board.spread.x + p.x * CARD,
          board.spread.z + p.y * CARD,
          0,
          p.crossed ? 90 : 0,
        );
        busy = pull(b, to, 9, dt) || busy;
      });

      bodies.forEach((b, i) => {
        const [wx, wz] = wob[i] ?? [0, 0];
        if (b.pick >= 0) {
          const p = LAYOUT[spread][b.pick] ?? { x: 0, y: 0 };
          const u = calm ? 1 : clamp((time - b.since) / 1000 / FLIGHT, 0, 1);
          const up = Math.sin(Math.PI * u);
          const q =
            b.turned === Infinity ? 0 : calm ? 1 : clamp((time - b.turned) / 1000 / TURN, 0, 1);
          b.at.turn = 180 * q * q * (3 - 2 * q);
          const high = up * 1.3 + Math.sin(Math.PI * q) * 0.85 + (raised === b.pick ? 0.16 : 0);
          const to = lie(
            board.spread.x + (p.x + wx * 0.02) * CARD,
            board.spread.z + (p.y + wz * 0.02) * CARD,
            THICK * (b.pick + 1) + high * CARD,
            (p.crossed ? 90 : 0) + wx * 2.6,
            up * -16,
          );
          busy = pull(b, to, 11, dt) || u < 1 || (b.turned < Infinity && q < 1) || busy;
          return;
        }
        const j = place.get(i) ?? 0;
        const deck = lie(
          board.deck.x + wx * CARD * 0.035,
          board.deck.z + wz * CARD * 0.03,
          j * THICK,
          -3 + wx * 1.6,
        );
        if (stage === "deck") {
          busy = pull(b, deck, 10, dt) || busy;
          return;
        }
        if (stage === "heap") {
          if (spilled) {
            busy = washed(b, i, step, still, board) || busy;
            if (calm) b.v = lie();
            return;
          }
          const l = loose[i] ?? { r: 0, turn: 0, a: 0 };
          const wait = ((DECK_SIZE - i) / DECK_SIZE) * 0.3;
          if (t < wait) return;
          const to = lie(
            board.heap.x + Math.cos(l.turn) * l.r * board.heap.rx * 0.86,
            board.heap.z + Math.sin(l.turn) * l.r * board.heap.rz * 0.86,
            i * THICK * 0.3,
            l.a,
          );
          pull(b, to, 8, dt);
          return;
        }

        // squared in the middle of the table, for the cut
        const pile = lie(
          board.heap.x + wx * CARD * 0.035,
          board.heap.z + wz * CARD * 0.03,
          i * THICK,
          -2 + wx * 1.6,
        );
        if (stage === "cut") {
          if (t < (i / DECK_SIZE) * 0.22) {
            busy = true;
            return;
          }
          if (i >= DECK_SIZE - cut) {
            pile.y += CARD * 0.62;
            pile.x += CARD * 0.1;
            pile.a += 2.4;
          }
          busy = pull(b, pile, 12, dt) || busy;
          return;
        }

        if (t < start) {
          const side = CARD * 1.32;
          if (cut === 0) {
            // knocking on the deck: two small jumps of the upper cards
            pile.y += Math.abs(Math.sin((t / start) * Math.PI * 2)) * THICK * i * 0.16;
          } else if (!swapped) {
            const at = DECK_SIZE - cut;
            if (i >= at) {
              pile.x -= side;
              pile.y = (i - at) * THICK + Math.sin(Math.PI * clamp(t / 0.4, 0, 1)) * CARD * 0.9;
            }
          } else {
            pile.x -= side;
            if (i >= cut) pile.y += Math.sin(Math.PI * clamp((t - 0.46) / 0.42, 0, 1)) * CARD * 0.9;
          }
          busy = pull(b, pile, 15, dt) || busy;
          return;
        }

        // the ribbon: the deck stands at the left end, a hand sweeps it out to the right
        const at = clamp(fan.at, 0, m - 1);
        const open = swept >= 1 ? (CARD * 0.23) / (2 * board.fan.half * board.fan.r) : 0;
        const own = fanned(j, at, m, open);
        const phi = (Math.min(own, front) * 2 - 1) * board.fan.half;
        const off = j - at;
        const raise =
          swept < 1
            ? 0
            : off === 0
              ? 0.42 + fan.pull * 0.9
              : 0.13 * Math.exp(-((Math.abs(off) / 2.4) ** 2));
        const r = board.fan.r + (raise + wz * 0.012) * CARD * 1.74;
        const to = lie(
          board.fan.x + Math.sin(phi) * r,
          board.fan.z - Math.cos(phi) * r,
          own > front ? j * THICK : j * THICK * 0.25 + (off === 0 ? THICK * 6 : 0),
          (phi * 180) / Math.PI + wx * 1.2 * (off === 0 ? 0 : 1),
        );
        busy = pull(b, to, swept < 1 ? 20 : 17, dt) || busy;
      });
      if (stage === "heap" && (t > 0.85 || hand.down)) spilled = true;
      placed = true;
      return busy;
    },
  };
}
