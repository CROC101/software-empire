/// Emblems: one per hero, rolled with emblem tokens from raid bosses. A roll picks a rarity by the
/// odds below and a stat; auto rolls skip every rarity under the one you want.
import { must } from "./must";
import { pick, type Rng } from "./rng";
import type { Stat } from "./gear";

export const EMBLEM_TIERS = [
  { name: "ธรรมดา", odds: 50, color: "var(--em-ink-300)" },
  { name: "หายาก", odds: 30, color: "var(--em-sky-400)" },
  { name: "เอพิก", odds: 15, color: "var(--em-violet-400)" },
  { name: "ตำนาน", odds: 4.5, color: "var(--em-gold-300)" },
  { name: "มิธิก", odds: 0.5, color: "var(--em-coral-400)" },
] as const;

export const EMBLEM_STATS = ["atk", "hp", "def", "crit"] as const satisfies readonly Stat[];
export type EmblemStat = (typeof EMBLEM_STATS)[number];
export type Emblem = { tier: number; stat: EmblemStat };

// percent per rarity: attack / hp / defence, crit a little lower
const VALUE = [3, 6, 10, 15, 25];
const CRIT = [2, 4, 6, 9, 15];
export const emblemValue = (e: Emblem) => must((e.stat === "crit" ? CRIT : VALUE)[e.tier]);

export function rollEmblem(rng: Rng): Emblem {
  let r = rng() * 100;
  let tier = 0;
  for (; tier < EMBLEM_TIERS.length - 1; tier++) {
    r -= must(EMBLEM_TIERS[tier]).odds;
    if (r < 0) break;
  }
  return { tier, stat: pick(rng, EMBLEM_STATS) };
}

/** roll with tokens until the rarity reaches `min` (one roll when no min) */
export function rerollEmblem(tokens: number, rng: Rng, min?: number) {
  let used = 0;
  let got: Emblem | undefined;
  while (used < tokens) {
    got = rollEmblem(rng);
    used += 1;
    if (min === undefined || got.tier >= min) break;
  }
  return { emblem: got, used };
}
