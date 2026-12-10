/// The save lives in this browser (localStorage). Anything that fails the schema starts a new game
/// instead of crashing; accounts and cloud saves come later.
import { must } from "./must";
import { z } from "zod";
import { HEROES, MAX_LEVEL, STARTERS, xpNeed } from "./data";

// zod probes `new Function` when a schema is built; the build CSP has no 'unsafe-eval'
z.config({ jitless: true });

const KEY = "crocwork-pixel-save";
const heroIds = HEROES.map((h) => h.id) as [string, ...string[]];

const owned = z.object({
  level: z.number().int().min(1).max(MAX_LEVEL),
  xp: z.number().int().min(0),
  dupes: z.number().int().min(0).max(5),
});

const schema = z.object({
  v: z.literal(1),
  gems: z.number().int().min(0),
  scrolls: z.number().int().min(0),
  pity: z.number().int().min(0),
  roster: z.partialRecord(z.enum(heroIds), owned),
  team: z.array(z.enum(heroIds).nullable()).length(4),
  story: z.number().int().min(0),
  best: z.number().int().min(0),
  speed: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  auto: z.boolean(),
  /** account XP from wins; older saves start at 0 */
  xp: z.number().int().min(0).default(0),
});

export type Save = z.infer<typeof schema>;
export type Owned = z.infer<typeof owned>;

export function newSave(): Save {
  return {
    v: 1,
    gems: 300,
    scrolls: 3,
    pity: 0,
    roster: Object.fromEntries(STARTERS.map((id) => [id, { level: 1, xp: 0, dupes: 0 }])),
    team: [0, 2, 1, 3].map((i) => must(STARTERS[i])),
    story: 0,
    best: 0,
    speed: 1,
    auto: false,
    xp: 0,
  };
}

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
    roster[id] = have
      ? { ...have, dupes: Math.min(5, have.dupes + 1) }
      : { level: 1, xp: 0, dupes: 0 };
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
