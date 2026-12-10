/// Rare relics from the farm modes. Rates are percent per win, tunable in the studio (mod.drops).
import type { Rng } from "./rng";

export const RARES = ["legendary", "mythic", "secret"] as const;
export type Rare = (typeof RARES)[number];

/** percent chance per won farm battle: 0.1% / 0.01% / 0.001% */
export const DROPS: Record<Rare, number> = { legendary: 0.1, mythic: 0.01, secret: 0.001 };

export const RARE_TH: Record<Rare, string> = {
  legendary: "ตำนาน",
  mythic: "เทพนิยาย",
  secret: "ความลับ",
};

/** one roll; the rarest band is checked first, so a hit is never downgraded */
export function rollRare(rng: Rng): Rare | undefined {
  const r = rng() * 100;
  let edge = 0;
  for (const k of ["secret", "mythic", "legendary"] as const) {
    edge += DROPS[k];
    if (r < edge) return k;
  }
  return undefined;
}
