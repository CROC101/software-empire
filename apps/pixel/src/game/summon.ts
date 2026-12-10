/// The summon gate. 5★ 3%, 4★ 17%, 3★ 80%. Pity: the 60th pull without a 5★ is a 5★.
/// Ten at once costs 900 instead of 1000 and always has at least one 4★ or better.
import { HEROES } from "./data";
import { pick, type Rng } from "./rng";

export const RATES = { five: 0.03, four: 0.17 };
export const PITY = 60;
export const COST = { one: 100, ten: 900 };

function pullOne(pity: number, rng: Rng, atLeastFour: boolean) {
  const r = rng();
  const stars =
    pity + 1 >= PITY || r < RATES.five ? 5 : atLeastFour || r < RATES.five + RATES.four ? 4 : 3;
  const id = pick(
    rng,
    HEROES.filter((h) => h.stars === stars),
  ).id;
  return { id, stars, pity: stars === 5 ? 0 : pity + 1 };
}

export function summon(count: 1 | 10, pity: number, rng: Rng) {
  const ids: string[] = [];
  let good = false;
  for (let i = 0; i < count; i++) {
    const p = pullOne(pity, rng, count === 10 && i === 9 && !good);
    ids.push(p.id);
    good ||= p.stars >= 4;
    pity = p.pity;
  }
  return { ids, pity };
}
