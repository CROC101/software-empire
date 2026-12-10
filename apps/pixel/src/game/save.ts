/// The save lives in this browser (localStorage). Anything that fails the schema starts a new game
/// instead of crashing; accounts and cloud saves come later.
import { must } from "./must";
import { z } from "zod";
import { makeAlly, type Bonus, type Unit } from "./battle";
import { HEROES, heroById, MAX_LEVEL, STARTERS, xpNeed } from "./data";
import { emblemValue, EMBLEM_STATS, EMBLEM_TIERS } from "./emblem";
import {
  BAG,
  CHAPTER_COUNT,
  dropBase,
  gearBase,
  GEAR,
  lines,
  MAX_PLUS,
  roll,
  SALVAGE,
  type Item,
} from "./gear";
import type { Rng } from "./rng";
import { rollRare, type Rare } from "./drops";
import { CODEX_STEPS, DAILY_GEMS, EGG_COST, hatch, petAtk, SHOP, type Pet } from "./pets";

export function buyEgg(save: Save, rng: Rng): { save: Save; pet?: Pet } {
  if (save.gems < EGG_COST) return { save };
  const pet = hatch(rng);
  return {
    save: {
      ...save,
      gems: save.gems - EGG_COST,
      pets: { ...save.pets, [pet.id]: (save.pets[pet.id] ?? 0) + 1 },
    },
    pet,
  };
}

export function claimCodex(save: Save): Save {
  const step = CODEX_STEPS[save.codex];
  if (!step || Object.keys(save.roster).length < step.need) return save;
  return { ...save, codex: save.codex + 1, gems: save.gems + step.gems };
}

export function buy(save: Save, id: string): Save {
  const it = SHOP.find((x) => x.id === id);
  if (!it || save.gems < it.cost) return save;
  const s: Save = { ...save, gems: save.gems - it.cost };
  for (const [k, v] of Object.entries(it.give) as [keyof typeof it.give, number][])
    (s as Record<string, unknown>)[k] = (s[k] as number) + v;
  return s;
}

export function claimDaily(save: Save, today: string): Save {
  return save.daily === today ? save : { ...save, daily: today, gems: save.gems + DAILY_GEMS };
}
import type { Wave } from "./waves";

// zod probes `new Function` when a schema is built; the build CSP has no 'unsafe-eval'
z.config({ jitless: true });

const KEY = "crocwork-pixel-save";
const heroIds = HEROES.map((h) => h.id) as [string, ...string[]];

const uid = z.string().max(40);
const owned = z.object({
  level: z.number().int().min(1).max(MAX_LEVEL),
  xp: z.number().int().min(0),
  dupes: z.number().int().min(0).max(5),
  // everything below came later; older saves get the defaults
  awakened: z.boolean().default(false),
  skin: z.number().int().min(0).max(1).default(0),
  gear: z.tuple([uid.nullable(), uid.nullable()]).default([null, null]),
  emblem: z
    .object({
      tier: z
        .number()
        .int()
        .min(0)
        .max(EMBLEM_TIERS.length - 1),
      stat: z.enum(EMBLEM_STATS),
    })
    .nullable()
    .default(null),
});

const item = z.object({
  uid,
  base: z.enum(GEAR.map((g) => g.id) as [string, ...string[]]),
  plus: z.number().int().min(0).max(MAX_PLUS),
  rolls: z.array(z.number().min(0).max(1)).max(3),
  locked: z.boolean(),
});
const teamOf = z.array(z.enum(heroIds).nullable()).length(4);

const schema = z.object({
  v: z.literal(1),
  gems: z.number().int().min(0),
  scrolls: z.number().int().min(0),
  pity: z.number().int().min(0),
  roster: z.partialRecord(z.enum(heroIds), owned),
  team: teamOf,
  story: z.number().int().min(0),
  best: z.number().int().min(0),
  speed: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  auto: z.boolean(),
  /** account XP from wins; older saves start at 0 */
  xp: z.number().int().min(0).default(0),
  bag: z.array(item).max(BAG).default([]),
  nextUid: z.number().int().min(1).default(1),
  ore: z.number().int().min(0).default(0),
  /** crafting shards, one count per chapter */
  shards: z.array(z.number().int().min(0)).length(CHAPTER_COUNT).default([0, 0, 0, 0]),
  /** legend tokens: 10 buy a 5-star hero of your choice */
  legend: z.number().int().min(0).default(0),
  /** emblem tokens */
  tokens: z.number().int().min(0).default(0),
  autoSell: z.boolean().default(false),
  presets: z
    .array(teamOf)
    .length(4)
    .default(() => Array.from({ length: 4 }, () => [null, null, null, null])),
  preset: z.number().int().min(0).max(3).default(0),
  pets: z.record(z.string().max(20), z.number().int().min(0)).default({}),
  codex: z.number().int().min(0).default(0),
  /** yyyy-mm-dd of the last daily reward */
  daily: z.string().max(10).default(""),
  /** rare relics from the farm modes */
  relics: z
    .object({
      legendary: z.number().int().min(0),
      mythic: z.number().int().min(0),
      secret: z.number().int().min(0),
    })
    .default({ legendary: 0, mythic: 0, secret: 0 }),
});

export type Save = z.infer<typeof schema>;
export type Owned = z.infer<typeof owned>;

export function newSave(): Save {
  return {
    v: 1,
    gems: 300,
    scrolls: 3,
    pity: 0,
    roster: Object.fromEntries(STARTERS.map((id) => [id, fresh()])),
    team: [0, 2, 1, 3].map((i) => must(STARTERS[i])),
    story: 0,
    best: 0,
    speed: 1,
    auto: false,
    xp: 0,
    bag: [],
    nextUid: 1,
    ore: 0,
    shards: [0, 0, 0, 0],
    legend: 0,
    tokens: 0,
    autoSell: false,
    presets: Array.from({ length: 4 }, () => [null, null, null, null]),
    preset: 0,
    relics: { legendary: 0, mythic: 0, secret: 0 },
    pets: {},
    codex: 0,
    daily: "",
  };
}

const fresh = (): Owned => ({
  level: 1,
  xp: 0,
  dupes: 0,
  awakened: false,
  skin: 0,
  gear: [null, null],
  emblem: null,
});

export function loadSave(store: Pick<Storage, "getItem"> = localStorage): Save {
  try {
    const parsed = schema.safeParse(JSON.parse(store.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : newSave();
  } catch {
    return newSave();
  }
}

export function writeSave(save: Save, store: Pick<Storage, "setItem"> = localStorage) {
  try {
    store.setItem(KEY, JSON.stringify(save));
  } catch {
    // private window or full storage: the game goes on, progress lasts for this page only
  }
}

/** XP into one hero; extra XP rolls over into the next levels */
export function addXp(o: Owned, xp: number): Owned {
  let { level, xp: have } = o;
  have += xp;
  while (level < MAX_LEVEL && have >= xpNeed(level)) {
    have -= xpNeed(level);
    level += 1;
  }
  return { ...o, level, xp: level === MAX_LEVEL ? 0 : have };
}

/** new heroes join at level 1; a copy you already own adds a dupe (+5% stats, up to 5) */
export function addHeroes(save: Save, ids: string[]): Save {
  const roster = { ...save.roster };
  for (const id of ids) {
    const have = roster[id];
    roster[id] = have ? { ...have, dupes: Math.min(5, have.dupes + 1) } : fresh();
  }
  return { ...save, roster };
}

/** account level from total account XP: level L needs 100 * L to reach L + 1 */
export function accountLevel(total: number) {
  let level = 1;
  let xp = total;
  while (xp >= 100 * level) {
    xp -= 100 * level;
    level += 1;
  }
  return { level, xp, need: 100 * level };
}

export const SCROLL_XP = 200;

/* ---------- gear, emblems, awakening: what they add to a hero ---------- */

export const AWAKEN_LEVEL = 30;
export const AWAKEN_ORE = 200;
/** awakening adds this percent to hp, attack and defence */
export const AWAKEN_BONUS = 20;

export const itemOf = (save: Save, id: string | null) =>
  id ? save.bag.find((i) => i.uid === id) : undefined;

/** who wears an item, if anyone */
export const wearer = (save: Save, itemUid: string) =>
  Object.entries(save.roster).find(([, o]) => o?.gear.includes(itemUid))?.[0];

export function bonusOf(save: Save, id: string): Bonus {
  const o = save.roster[id];
  const b: Bonus = {};
  if (!o) return b;
  const add = (stat: keyof Bonus, v: number) => (b[stat] = (b[stat] ?? 0) + v);
  for (const g of o.gear) {
    const it = itemOf(save, g);
    if (it) for (const l of lines(it)) add(l.stat, l.value);
  }
  if (o.emblem) add(o.emblem.stat, emblemValue(o.emblem));
  if (o.awakened) for (const s of ["hp", "atk", "def"] as const) add(s, AWAKEN_BONUS);
  const pa = petAtk(save.pets);
  if (pa) add("atk", pa);
  return b;
}

export function allyOf(save: Save, id: string, slot: number): Unit | undefined {
  const o = save.roster[id];
  if (!o) return undefined;
  const u = makeAlly(id, o.level, o.dupes, slot, bonusOf(save, id));
  // same key as skinRef in ui/sprite
  const v = o.awakened ? { ...u, evo: true } : u;
  return o.skin ? { ...v, art: `${id}~${o.skin}` } : v;
}

/** one number to compare heroes and teams by */
export const power = (u: Unit) =>
  Math.round(
    (u.maxHp * 0.25 + u.atk * 3 + u.def * 2 + u.spd * 4) * (1 + u.crit + u.life + u.dodge),
  );

export const teamPower = (save: Save) =>
  save.team.reduce((sum, id, slot) => {
    const u = id ? allyOf(save, id, slot) : undefined;
    return sum + (u ? power(u) : 0);
  }, 0);

/** put an item on a hero's slot; an item lives on one hero, so it leaves whoever wore it */
export function equip(save: Save, id: string, slot: 0 | 1, itemUid: string | null): Save {
  const roster = { ...save.roster };
  for (const [hid, o] of Object.entries(roster))
    if (o && itemUid && o.gear.includes(itemUid))
      roster[hid] = { ...o, gear: o.gear.map((g) => (g === itemUid ? null : g)) as Owned["gear"] };
  const o = roster[id];
  if (!o) return save;
  const gear: Owned["gear"] = [...o.gear];
  gear[slot] = itemUid;
  roster[id] = { ...o, gear };
  return { ...save, roster };
}

/** sell items for gems; locked and worn items stay */
export function sell(save: Save, uids: string[]): { save: Save; gems: number } {
  let gems = 0;
  const bag = save.bag.filter((it) => {
    const go = uids.includes(it.uid) && !it.locked && !wearer(save, it.uid);
    if (go) gems += SALVAGE[gearBase(it.base).tier];
    return !go;
  });
  return { save: { ...save, bag, gems: save.gems + gems }, gems };
}

/** add a new item; a full bag (or auto sell on a common piece) turns it into gems */
export function stash(
  save: Save,
  it: Omit<Item, "uid">,
): { save: Save; item?: Item; gems: number } {
  const tier = gearBase(it.base).tier;
  if (save.bag.length >= BAG || (save.autoSell && tier === "common")) {
    const gems = SALVAGE[tier];
    return { save: { ...save, gems: save.gems + gems }, gems };
  }
  const item = { ...it, uid: `i${save.nextUid}` };
  return { save: { ...save, bag: [...save.bag, item], nextUid: save.nextUid + 1 }, item, gems: 0 };
}

export type Loot = {
  item?: Item;
  salvaged: number;
  ore: number;
  shards: number;
  chapter: number;
  legend: number;
  tokens: number;
  rare?: Rare;
};

/** what a won wave drops besides gems and XP */
export function loot(
  save: Save,
  w: Wave,
  firstClear: boolean,
  rng: Rng,
): { save: Save; loot: Loot } {
  const chapter = Math.floor((w.n - 1) / 10) % CHAPTER_COUNT;
  const ore = (w.boss ? 40 : 6) + chapter * 4;
  const shards = w.boss ? 10 : 2;
  const legend = w.boss && firstClear ? 1 : 0;
  const tokens = w.boss ? 3 : 0;
  let s: Save = {
    ...save,
    ore: save.ore + ore,
    shards: save.shards.map((n, i) => (i === chapter ? n + shards : n)),
    legend: save.legend + legend,
    tokens: save.tokens + tokens,
  };
  const base = dropBase(chapter, w.boss, rng);
  let item: Item | undefined;
  let salvaged = 0;
  if (base) {
    const got = stash(s, roll(base, rng, ""));
    s = got.save;
    item = got.item;
    salvaged = got.gems;
  }
  // relics only drop in the farm modes
  const rare = w.mode === "farm" || w.mode === "bossfarm" ? rollRare(rng) : undefined;
  if (rare) s = { ...s, relics: { ...s.relics, [rare]: s.relics[rare] + 1 } };
  return { save: s, loot: { item, salvaged, ore, shards, chapter, legend, tokens, rare } };
}

export const LEGEND_PRICE = 10;
export const FIVE_STARS = HEROES.filter((h) => h.stars === 5).map((h) => h.id);

/** spend legend tokens on a 5-star hero; one you own gets a dupe */
export function buyLegend(save: Save, id: string): Save {
  if (save.legend < LEGEND_PRICE || heroById(id)?.stars !== 5) return save;
  return { ...addHeroes(save, [id]), legend: save.legend - LEGEND_PRICE };
}

/** switch team preset: the current team is kept in its slot, an empty preset copies it */
export function applyPreset(save: Save, n: number): Save {
  const presets = save.presets.map((t, i) => (i === save.preset ? [...save.team] : t));
  const next = must(presets[n]);
  const team = next.some(Boolean) ? next : [...save.team];
  return { ...save, presets, preset: n, team };
}

/** awaken a hero at AWAKEN_LEVEL for AWAKEN_ORE ore: +AWAKEN_BONUS% hp, attack and defence */
export function awaken(save: Save, id: string): Save {
  const o = save.roster[id];
  if (!o || o.awakened || o.level < AWAKEN_LEVEL || save.ore < AWAKEN_ORE) return save;
  return {
    ...save,
    ore: save.ore - AWAKEN_ORE,
    roster: { ...save.roster, [id]: { ...o, awakened: true } },
  };
}
