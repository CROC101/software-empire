/// Pets from eggs, the hero codex rewards and the gem shop. Everything costs in-game currency only.
import type { Rng } from "./rng";

export const PET_TIERS = ["rare", "epic", "legend", "mythic", "secret"] as const;
export type PetTier = (typeof PET_TIERS)[number];
export const PET_TIER_TH: Record<PetTier, string> = {
  rare: "หายาก",
  epic: "อีพิก",
  legend: "ตำนาน",
  mythic: "เทพนิยาย",
  secret: "ความลับ",
};
/** percent per egg; the rest of 100 is rare */
export const EGG_RATES: Record<Exclude<PetTier, "rare">, number> = {
  epic: 22,
  legend: 1,
  mythic: 0.01,
  secret: 0.001,
};
export const EGG_COST = 500;

export type Pet = { id: string; name: string; tier: PetTier; atk: number; glyph: string };
/** atk: team attack percent the pet gives while you own it (first copy only) */
export const PETS: Pet[] = [
  { id: "puff", name: "ปุยเมฆ", tier: "rare", atk: 1, glyph: "☁" },
  { id: "pebble", name: "ก้อนหินจิ๋ว", tier: "rare", atk: 1, glyph: "◆" },
  { id: "sprout", name: "หน่อกล้า", tier: "rare", atk: 1, glyph: "♣" },
  { id: "ember", name: "ลูกไฟน้อย", tier: "epic", atk: 2, glyph: "✦" },
  { id: "ripple", name: "ระลอกคลื่น", tier: "epic", atk: 2, glyph: "≈" },
  { id: "gale", name: "นกพายุ", tier: "legend", atk: 4, glyph: "➶" },
  { id: "eclipse", name: "จันทร์ดับ", tier: "mythic", atk: 8, glyph: "☾" },
  { id: "void", name: "ผู้เฝ้าความว่าง", tier: "secret", atk: 15, glyph: "✷" },
];

export function hatchTier(rng: Rng): PetTier {
  const r = rng() * 100;
  let edge = 0;
  for (const k of ["secret", "mythic", "legend", "epic"] as const) {
    edge += EGG_RATES[k];
    if (r < edge) return k;
  }
  return "rare";
}

export function hatch(rng: Rng): Pet {
  const tier = hatchTier(rng);
  const pool = PETS.filter((p) => p.tier === tier);
  return pool[Math.floor(rng() * pool.length)] ?? (PETS[0] as Pet);
}

/** team attack percent from every distinct pet owned */
export const petAtk = (pets: Record<string, number>) =>
  PETS.reduce((s, p) => s + ((pets[p.id] ?? 0) > 0 ? p.atk : 0), 0);

/** codex: own N heroes, claim gems once per step */
export const CODEX_STEPS = [
  { need: 4, gems: 300 },
  { need: 8, gems: 800 },
  { need: 12, gems: 1500 },
  { need: 16, gems: 3000 },
  { need: 20, gems: 5000 },
  { need: 25, gems: 10000 },
];

/** gem shop: free currency only, no real money anywhere */
export const SHOP = [
  { id: "scroll", label: "คัมภีร์อัญเชิญ x1", cost: 300, give: { scrolls: 1 } },
  { id: "ore", label: "แร่ x100", cost: 400, give: { ore: 100 } },
  { id: "token", label: "เหรียญตรา x3", cost: 600, give: { tokens: 3 } },
  { id: "legend", label: "เหรียญตำนาน x1", cost: 2500, give: { legend: 1 } },
] as const;

export const DAILY_GEMS = 200;
