/// The owner's edits from the studio: kept in localStorage, checked with zod, laid over the game
/// data in place before the first render. Export / import as a JSON file.
import { z } from "zod";
import type { Grid } from "@/art/paint";
import { H, W } from "@/art/paint";
import { BOSSES, CHAPTERS, ELEMENTS, FOES, HEROES } from "./data";
import { FX, SKILLS } from "./tuning";
import { DROPS } from "./drops";

z.config({ jitless: true });

const KEY = "crocwork-pixel-mod";
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const stat = z.number().min(0).max(99999);
const base = z.object({ hp: stat, atk: stat, def: stat, spd: stat }).partial();
const ult = z.enum(["blast", "strike", "heal", "guard", "rally", "timestop"]);

const heroEdit = z
  .object({
    name: z.string().max(30),
    title: z.string().max(60),
    element: z.enum(ELEMENTS),
    role: z.enum(["front", "back"]),
    stars: z.union([z.literal(3), z.literal(4), z.literal(5)]),
    base,
    ult,
    ultName: z.string().max(40),
    look: z
      .object({
        skin: hex,
        hair: hex,
        outfit: hex,
        trim: hex,
        eyes: hex,
        cape: hex,
        horns: hex,
        weapon: z.enum(["sword", "staff", "bow", "fist", "spear", "scythe", "daggers"]),
        hairStyle: z.enum(["spiky", "long", "short", "ponytail", "twin", "hood", "bob", "wild"]),
      })
      .partial(),
  })
  .partial();

const foeEdit = z
  .object({
    name: z.string().max(30),
    element: z.enum(ELEMENTS),
    shape: z.enum(["slime", "wisp", "golem", "bat", "knight"]),
    role: z.enum(["front", "back"]),
    base,
    color: hex,
    shade: hex,
    ultName: z.string().max(40),
  })
  .partial();

const chapterEdit = z
  .object({
    name: z.string().max(40),
    sky: z.tuple([hex, hex, hex]),
    hills: z.tuple([hex, hex]),
    ground: z.tuple([hex, hex]),
    light: z.enum(["sun", "moon"]),
    foes: z.array(z.string().max(40)).min(1).max(8),
    boss: z.string().max(40),
  })
  .partial();

const num = z.number().min(0).max(100);
const schema = z.object({
  heroes: z.record(z.string().max(40), heroEdit).default({}),
  foes: z.record(z.string().max(40), foeEdit).default({}),
  chapters: z.record(z.string().max(2), chapterEdit).default({}),
  skills: z
    .object({
      blast: z.object({ mult: num, bossMult: num }).partial(),
      strike: z.object({ mult: num }).partial(),
      heal: z.object({ hpPct: num, atkMult: num }).partial(),
      guard: z.object({ shieldPct: num, mult: num }).partial(),
      rally: z.object({ mult: num, turns: z.number().int().min(1).max(9) }).partial(),
      timestop: z.object({ knives: z.number().int().min(1).max(20), mult: num }).partial(),
    })
    .partial()
    .default({}),
  fx: z
    .object({
      sparks: z.number().int().min(0).max(40),
      sparksBig: z.number().int().min(0).max(60),
      radius: z.number().min(0).max(200),
      radiusBig: z.number().min(0).max(300),
      ring: z.boolean(),
      slash: z.boolean(),
      shake: z.boolean(),
      embers: z.boolean(),
      pixel: z.boolean(),
    })
    .partial()
    .default({}),
  /** relic drop percents per farm win */
  drops: z.object({ legendary: num, mythic: num, secret: num }).partial().default({}),
  // a repainted sprite: H rows of W cells, a colour or empty
  sprites: z
    .record(z.string().max(40), z.array(z.array(hex.nullable()).length(W)).length(H))
    .default({}),
});
export type Mod = z.infer<typeof schema>;

export const emptyMod = (): Mod => schema.parse({});

/** the game as shipped, for "reset" and for showing what changed */
export const DEFAULTS = structuredClone({ HEROES, FOES, BOSSES, CHAPTERS, SKILLS, FX, DROPS });

/** repainted sprites by ref; `gridOf` looks here first */
export const SPRITES: Record<string, Grid> = {};

export function parseMod(raw: unknown): Mod | null {
  const r = schema.safeParse(raw);
  return r.success ? r.data : null;
}

export function loadMod(store: Pick<Storage, "getItem"> = localStorage): Mod {
  try {
    return parseMod(JSON.parse(store.getItem(KEY) ?? "{}")) ?? emptyMod();
  } catch {
    return emptyMod();
  }
}

export function writeMod(mod: Mod, store: Pick<Storage, "setItem"> = localStorage) {
  try {
    store.setItem(KEY, JSON.stringify(mod));
    return true;
  } catch {
    return false;
  }
}

/** lay the edits over the data in place; ids that no longer exist are skipped */
export function applyMod(mod: Mod) {
  for (const h of HEROES) {
    const e = mod.heroes[h.id];
    if (!e) continue;
    const { base: b, look, ...rest } = e;
    Object.assign(h, rest);
    if (b) Object.assign(h.base, b);
    if (look) Object.assign(h.look, look);
  }
  for (const f of [...FOES, ...BOSSES]) {
    const e = mod.foes[f.id];
    if (!e) continue;
    const { base: b, ultName, ...rest } = e;
    Object.assign(f, rest);
    if (b) Object.assign(f.base, b);
    if (ultName && f.boss) f.boss.ultName = ultName;
  }
  CHAPTERS.forEach((c, i) => {
    const e = mod.chapters[String(i)];
    if (e) Object.assign(c, e);
  });
  for (const [k, v] of Object.entries(mod.skills))
    Object.assign(SKILLS[k as keyof typeof SKILLS], v);
  Object.assign(FX, mod.fx);
  Object.assign(DROPS, mod.drops);
  Object.assign(SPRITES, mod.sprites);
}
