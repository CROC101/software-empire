/// Gear. Story foes drop pieces of their chapter; a raid boss always drops a legend piece. Each
/// piece has stat lines rolled inside a range: the forge rerolls them, ore adds + levels (each
/// +10% of the line), chapter shards craft a new piece. A full bag turns new drops into gems.
import { must } from "./must";
import { pick, type Rng } from "./rng";

export type Stat = "atk" | "hp" | "def" | "spd" | "crit" | "life" | "dodge";
export type Tier = "common" | "epic" | "legend";
export type Grade = "C" | "B" | "A" | "S" | "X";

export const STAT_TH: Record<Stat, string> = {
  atk: "โจมตี",
  hp: "พลังชีวิต",
  def: "ป้องกัน",
  spd: "ความเร็ว",
  crit: "คริติคอล",
  life: "ดูดเลือด",
  dodge: "หลบหลีก",
};
/** speed is a flat number, every other stat is a percent */
export const unit = (s: Stat) => (s === "spd" ? "" : "%");

export const TIER_TH: Record<Tier, string> = { common: "ธรรมดา", epic: "หายาก", legend: "ตำนาน" };
export const GRADES: Grade[] = ["C", "B", "A", "S", "X"];

type Line = { stat: Stat; min: number; max: number };
export type GearBase = { id: string; name: string; chapter: number; tier: Tier; lines: Line[] };

// one base per tier per chapter; later chapters roll higher
const KINDS: { tier: Tier; names: string[]; lines: Line[] }[] = [
  {
    tier: "common",
    names: ["แหวนกก", "ตุ้มหูเถ้า", "ขนนกพายุ", "เข็มกลัดเงา"],
    lines: [{ stat: "atk", min: 2, max: 6 }],
  },
  {
    tier: "common",
    names: ["เกราะเปลือกหอย", "ผ้าคลุมกันไฟ", "รองเท้าลม", "โล่หินดำ"],
    lines: [{ stat: "hp", min: 3, max: 8 }],
  },
  {
    tier: "epic",
    names: ["ดาบใบกก", "กำไลลาวา", "ธนูเมฆ", "มีดจันทร์ดับ"],
    lines: [
      { stat: "atk", min: 4, max: 10 },
      { stat: "crit", min: 2, max: 6 },
    ],
  },
  {
    tier: "epic",
    names: ["หมวกเมือก", "เสื้อเกล็ดไฟ", "ผ้าพันคอพายุ", "หน้ากากเงา"],
    lines: [
      { stat: "def", min: 4, max: 10 },
      { stat: "spd", min: 1, max: 3 },
    ],
  },
  {
    tier: "legend",
    names: ["มงกุฎราชาบึง", "คทาแม่มดเถ้า", "ปีกเจ้าพายุ", "ตราสุริยคราส"],
    lines: [
      { stat: "atk", min: 8, max: 16 },
      { stat: "life", min: 3, max: 8 },
      { stat: "dodge", min: 2, max: 6 },
    ],
  },
];

export const CHAPTER_COUNT = 4;

export const GEAR: GearBase[] = Array.from({ length: CHAPTER_COUNT }, (_, chapter) =>
  KINDS.map((k, i) => ({
    id: `g${chapter}-${i}`,
    name: must(k.names[chapter]),
    chapter,
    tier: k.tier,
    // each chapter rolls 40% higher than the one before
    lines: k.lines.map((l) => ({
      ...l,
      min: Math.round(l.min * (1 + 0.4 * chapter)),
      max: Math.round(l.max * (1 + 0.4 * chapter)),
    })),
  })),
).flat();

export const gearBase = (id: string) =>
  must(
    GEAR.find((g) => g.id === id),
    id,
  );

export type Item = { uid: string; base: string; plus: number; rolls: number[]; locked: boolean };

export const BAG = 100;
export const MAX_PLUS = 10;
const TIER_X: Record<Tier, number> = { common: 1, epic: 2, legend: 4 };
export const SALVAGE: Record<Tier, number> = { common: 5, epic: 15, legend: 40 };
export const CRAFT: Record<Tier, number> = { common: 15, epic: 50, legend: 150 };
export const upgradeCost = (it: Item) => 10 * (it.plus + 1) * TIER_X[gearBase(it.base).tier];
export const reforgeCost = (it: Item) => 5 * TIER_X[gearBase(it.base).tier];

export function roll(base: string, rng: Rng, uid: string): Item {
  return { uid, base, plus: 0, rolls: gearBase(base).lines.map(() => rng()), locked: false };
}

/** the value of every line, + levels included */
export function lines(it: Item) {
  return gearBase(it.base).lines.map((l, i) => {
    const raw = l.min + (l.max - l.min) * (it.rolls[i] ?? 0);
    const v = raw * (1 + 0.1 * it.plus);
    return { stat: l.stat, value: l.stat === "spd" ? Math.round(v) : Math.round(v * 10) / 10 };
  });
}

/** how good the rolls are, 0..100 */
export const quality = (it: Item) =>
  Math.round((it.rolls.reduce((a, b) => a + b, 0) / Math.max(1, it.rolls.length)) * 100);

export function grade(it: Item): Grade {
  const q = quality(it) / 100;
  return q >= 0.95 ? "X" : q >= 0.8 ? "S" : q >= 0.6 ? "A" : q >= 0.4 ? "B" : "C";
}

/** a drop for a won wave of a chapter: bosses always drop a legend, other waves half the time */
export function dropBase(chapter: number, boss: boolean, rng: Rng): string | undefined {
  const c = chapter % CHAPTER_COUNT;
  if (boss)
    return pick(
      rng,
      GEAR.filter((g) => g.chapter === c && g.tier === "legend"),
    ).id;
  if (rng() >= 0.5) return undefined;
  const tier: Tier = rng() < 0.15 ? "epic" : "common";
  return pick(
    rng,
    GEAR.filter((g) => g.chapter === c && g.tier === tier),
  ).id;
}

export function craftBase(chapter: number, tier: Tier, rng: Rng) {
  return pick(
    rng,
    GEAR.filter((g) => g.chapter === chapter && g.tier === tier),
  ).id;
}

/**
 * reroll until the grade reaches `target` or the ore runs out; one try when no target.
 * shortcut: stops after 300 tries so a tap never hangs, raise it if people ask for longer runs
 */
export function reforge(it: Item, ore: number, rng: Rng, target?: Grade) {
  const cost = reforgeCost(it);
  let item = it;
  let spent = 0;
  let tries = 0;
  const goal = target ? GRADES.indexOf(target) : -1;
  while (ore - spent >= cost && tries < 300) {
    item = { ...item, rolls: item.rolls.map(() => rng()) };
    spent += cost;
    tries += 1;
    if (goal < 0 || GRADES.indexOf(grade(item)) >= goal) break;
  }
  return { item, spent, tries };
}
