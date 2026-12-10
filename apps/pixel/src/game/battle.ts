/// The fight: everyone alive acts once per round, fastest first. Allies charge a gauge; at 100 the
/// player (or auto) fires the ultimate. Bosses fire theirs by themselves. Pure: the UI plays the
/// returned events one by one.
import { must } from "./must";
import { foeById, heroById, matchup, type Element, type Role, type Ult } from "./data";
import type { Stat } from "./gear";
import type { Rng } from "./rng";
import { SKILLS } from "./tuning";

export type Side = "ally" | "foe";

export type Unit = {
  /** awakened: the final form, drawn with an aura */
  evo?: boolean;
  uid: string;
  side: Side;
  ref: string;
  name: string;
  element: Element;
  row: Role;
  slot: number;
  level: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  gauge: number;
  ult?: Ult;
  ultName?: string;
  boss: boolean;
  shield: number;
  /** rounds of +30% attack left */
  rally: number;
  /** turns it still skips, frozen by a time stop */
  frozen: number;
  /** sprite key when it differs from ref (a hero skin) */
  art?: string;
  /** extra crit chance, lifesteal and dodge, 0..1 (gear and emblems) */
  crit: number;
  life: number;
  dodge: number;
};

/** gear, emblem and awakening bonuses of one hero: percents, speed flat */
export type Bonus = Partial<Record<Stat, number>>;

export type BattleEvent =
  | { kind: "act"; from: string }
  | { kind: "ult"; from: string; name: string; ult: Ult }
  | {
      kind: "hit";
      from: string;
      to: string;
      dmg: number;
      crit: boolean;
      /** dodged: no damage */
      miss?: boolean;
      edge: 1 | 0 | -1;
      big: boolean;
    }
  | { kind: "heal"; to: string; amount: number }
  | { kind: "shield"; to: string; amount: number }
  | { kind: "rally"; to: string }
  | { kind: "freeze"; to: string }
  | { kind: "down"; uid: string }
  | { kind: "end"; winner: Side };

export type Battle = { units: Unit[]; queue: string[]; round: number; winner?: Side };

export const GAUGE_FULL = 100;
/** every unit crits this often before gear and emblems */
export const BASE_CRIT = 0.12;
const growth = (level: number) => 1 + 0.09 * (level - 1);
const rowOf = (slot: number): Role => (slot < 2 ? "front" : "back");

/** a hero in a team slot; standing in the row it was made for gives +10% */
export function makeAlly(
  id: string,
  level: number,
  dupes: number,
  slot: number,
  bonus: Bonus = {},
): Unit {
  const hero = heroById(id);
  if (!hero) throw new Error(`unknown hero ${id}`);
  const row = rowOf(slot);
  const g = growth(level) * (hero.role === row ? 1.1 : 1) * (1 + 0.05 * dupes);
  const pct = (s: Stat) => 1 + (bonus[s] ?? 0) / 100;
  const maxHp = Math.round(hero.base.hp * g * pct("hp"));
  return {
    uid: `a${slot}`,
    side: "ally",
    ref: id,
    name: hero.name,
    element: hero.element,
    row,
    slot,
    level,
    maxHp,
    hp: maxHp,
    atk: Math.round(hero.base.atk * g * pct("atk")),
    def: Math.round(hero.base.def * g * pct("def")),
    spd: hero.base.spd + Math.floor(level / 10) + (bonus.spd ?? 0),
    gauge: 0,
    ult: hero.ult,
    ultName: hero.ultName,
    boss: false,
    shield: 0,
    rally: 0,
    frozen: 0,
    crit: (bonus.crit ?? 0) / 100,
    life: (bonus.life ?? 0) / 100,
    // a hero that never gets hit breaks the game: dodge stops at 40%
    dodge: Math.min(0.4, (bonus.dodge ?? 0) / 100),
  };
}

export function makeFoe(id: string, level: number, slot: number): Unit {
  const foe = foeById(id);
  if (!foe) throw new Error(`unknown foe ${id}`);
  const g = growth(level);
  const maxHp = Math.round(foe.base.hp * g);
  return {
    uid: `f${slot}`,
    side: "foe",
    ref: id,
    name: foe.name,
    element: foe.element,
    row: rowOf(slot),
    slot,
    level,
    maxHp,
    hp: maxHp,
    atk: Math.round(foe.base.atk * g),
    def: Math.round(foe.base.def * g),
    spd: foe.base.spd + Math.floor(level / 10),
    gauge: 0,
    ult: foe.boss?.ult,
    ultName: foe.boss?.ultName,
    boss: !!foe.boss,
    shield: 0,
    rally: 0,
    frozen: 0,
    crit: 0,
    life: 0,
    dodge: 0,
  };
}

export const newBattle = (allies: Unit[], foes: Unit[]): Battle => ({
  units: [...allies, ...foes],
  queue: [],
  round: 0,
});

const alive = (b: Battle, side: Side) => b.units.filter((u) => u.side === side && u.hp > 0);
const unit = (b: Battle, uid: string) =>
  must(
    b.units.find((u) => u.uid === uid),
    uid,
  );
const other = (side: Side): Side => (side === "ally" ? "foe" : "ally");
const weakest = (list: Unit[]) => list.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a));

/** the front row shields the back row; back-row attackers snipe the weakest anywhere */
export function pickTarget(b: Battle, attacker: Unit): Unit | undefined {
  const foes = alive(b, other(attacker.side));
  if (!foes.length) return undefined;
  if (attacker.row === "back") return weakest(foes);
  const front = foes.filter((u) => u.row === "front");
  return weakest(front.length ? front : foes);
}

function hit(b: Battle, from: Unit, to: Unit, mult: number, rng: Rng, big: boolean): BattleEvent[] {
  const edge = matchup(from.element, to.element);
  // foes never dodge, so their fights draw the same numbers as before
  if (to.dodge > 0 && rng() < to.dodge)
    return [
      { kind: "hit", from: from.uid, to: to.uid, dmg: 0, crit: false, edge, big, miss: true },
    ];
  const crit = rng() < BASE_CRIT + from.crit;
  const raw =
    from.atk *
    (from.rally > 0 ? 1.3 : 1) *
    mult *
    (edge === 1 ? 1.3 : edge === -1 ? 0.75 : 1) *
    (crit ? 1.5 : 1) *
    (0.92 + rng() * 0.16) *
    (40 / (40 + to.def));
  const dmg = Math.max(1, Math.round(raw));
  const absorbed = Math.min(to.shield, dmg);
  to.shield -= absorbed;
  to.hp = Math.max(0, to.hp - (dmg - absorbed));
  to.gauge = Math.min(GAUGE_FULL, to.gauge + 8);
  const out: BattleEvent[] = [{ kind: "hit", from: from.uid, to: to.uid, dmg, crit, edge, big }];
  if (to.hp === 0) out.push({ kind: "down", uid: to.uid });
  const drain = from.hp > 0 ? Math.min(from.maxHp - from.hp, Math.round(dmg * from.life)) : 0;
  if (drain > 0) {
    from.hp += drain;
    out.push({ kind: "heal", to: from.uid, amount: drain });
  }
  return out;
}

function finish(b: Battle, events: BattleEvent[]): BattleEvent[] {
  if (b.winner) return events;
  if (!alive(b, "foe").length) b.winner = "ally";
  else if (!alive(b, "ally").length) b.winner = "foe";
  if (b.winner) events.push({ kind: "end", winner: b.winner });
  return events;
}

export const ultReady = (u: Unit) => u.hp > 0 && !!u.ult && u.gauge >= GAUGE_FULL;

/** the ultimate of a unit with a full gauge; the player's tap or auto calls this for allies */
export function fireUlt(b: Battle, uid: string, rng: Rng): BattleEvent[] {
  const u = unit(b, uid);
  if (b.winner || !ultReady(u) || !u.ult) return [];
  u.gauge = 0;
  const events: BattleEvent[] = [{ kind: "ult", from: u.uid, name: u.ultName ?? "", ult: u.ult }];
  const friends = alive(b, u.side);
  const target = () => pickTarget(b, u);
  switch (u.ult) {
    case "blast":
      for (const t of alive(b, other(u.side)))
        events.push(...hit(b, u, t, u.boss ? SKILLS.blast.bossMult : SKILLS.blast.mult, rng, true));
      break;
    case "strike": {
      const t = weakest(alive(b, other(u.side)));
      events.push(...hit(b, u, t, SKILLS.strike.mult, rng, true));
      break;
    }
    case "heal":
      for (const f of friends) {
        const amount = Math.min(
          f.maxHp - f.hp,
          Math.round(u.maxHp * SKILLS.heal.hpPct + u.atk * SKILLS.heal.atkMult),
        );
        f.hp += amount;
        events.push({ kind: "heal", to: f.uid, amount });
      }
      break;
    case "guard": {
      for (const f of friends) {
        f.shield += Math.round(u.maxHp * SKILLS.guard.shieldPct);
        events.push({
          kind: "shield",
          to: f.uid,
          amount: Math.round(u.maxHp * SKILLS.guard.shieldPct),
        });
      }
      const t = target();
      if (t) events.push(...hit(b, u, t, SKILLS.guard.mult, rng, true));
      break;
    }
    case "rally": {
      for (const f of friends) {
        f.rally = SKILLS.rally.turns;
        events.push({ kind: "rally", to: f.uid });
      }
      const t = target();
      if (t) events.push(...hit(b, u, t, SKILLS.rally.mult, rng, true));
      break;
    }
    case "timestop": {
      // every foe loses its next turn, then five knives find whoever is weakest
      for (const f of alive(b, other(u.side))) {
        f.frozen = 1;
        events.push({ kind: "freeze", to: f.uid });
      }
      for (let k = 0; k < SKILLS.timestop.knives; k++) {
        const foes = alive(b, other(u.side));
        if (!foes.length) break;
        events.push(...hit(b, u, weakest(foes), SKILLS.timestop.mult, rng, true));
      }
      break;
    }
  }
  return finish(b, events);
}

/** speed order for a new round: fastest first, allies win ties, then by slot */
export function roundOrder(b: Battle): string[] {
  return b.units
    .filter((u) => u.hp > 0)
    .sort(
      (x, y) => y.spd - x.spd || (x.side === y.side ? x.slot - y.slot : x.side === "ally" ? -1 : 1),
    )
    .map((u) => u.uid);
}

/** the next unit in the round takes its turn: a basic attack, or a boss ultimate when charged */
export function step(b: Battle, rng: Rng): BattleEvent[] {
  if (b.winner) return [];
  for (;;) {
    if (!b.queue.length) {
      b.round += 1;
      for (const u of b.units) if (u.rally > 0) u.rally -= 1;
      b.queue = roundOrder(b);
    }
    const u = unit(b, must(b.queue.shift()));
    if (u.hp <= 0) continue;
    if (u.frozen > 0) {
      u.frozen -= 1;
      continue;
    }
    if (u.side === "foe" && ultReady(u)) return fireUlt(b, u.uid, rng);
    const t = pickTarget(b, u);
    if (!t) return finish(b, []);
    const events: BattleEvent[] = [{ kind: "act", from: u.uid }, ...hit(b, u, t, 1, rng, false)];
    u.gauge = Math.min(GAUGE_FULL, u.gauge + (u.boss ? 20 : 25));
    return finish(b, events);
  }
}
