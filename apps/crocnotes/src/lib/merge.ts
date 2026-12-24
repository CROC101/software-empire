/** Three-way merge of this browser and the account, so nothing deleted comes back and nothing is lost. */
import type { Item } from "./trash";

/** id → updatedAt of what both sides held after the last sync */
export type Base = Record<string, number>;

export function merge<T extends Item>(
  local: T[],
  remote: T[],
  base: Base,
  /** a second item holding the version that lost */
  copy: (loser: T) => T,
) {
  const items: T[] = [];
  const push: T[] = [];
  const remove: string[] = [];
  const there = new Map(remote.map((item) => [item.id, item]));

  for (const mine of local) {
    const theirs = there.get(mine.id);
    there.delete(mine.id);
    const was = base[mine.id];
    if (!theirs) {
      // unchanged here since the last sync and gone there: it was removed on another device
      if (was !== mine.updatedAt) {
        items.push(mine);
        push.push(mine);
      }
    } else if (theirs.updatedAt === mine.updatedAt) {
      items.push(mine);
    } else if (was === mine.updatedAt) {
      items.push(theirs);
    } else if (was === theirs.updatedAt) {
      items.push(mine);
      push.push(mine);
    } else {
      const [winner, loser] = mine.updatedAt > theirs.updatedAt ? [mine, theirs] : [theirs, mine];
      const spare = copy(loser);
      items.push(winner, spare);
      push.push(spare);
      if (winner === mine) push.push(mine);
    }
  }
  for (const theirs of there.values()) {
    if (base[theirs.id] === theirs.updatedAt) remove.push(theirs.id);
    else items.push(theirs);
  }

  const next: Base = Object.fromEntries(items.map((item) => [item.id, item.updatedAt]));
  return { items, push, remove, base: next };
}
