/** A file of the user's own work, to keep or to carry to another browser. */
import { toCard, type Card } from "./card";
import { addDoc, liveDocs, MAX_DOCS, toShelf, type Shelf } from "./docs";
import { addSet, liveSets, MAX_SETS, toHands, type Hands } from "./hands";

export const backup = (hands: Hands, shelf: Shelf, card: Card | null) =>
  JSON.stringify({ app: "crocnotes", hands, shelf, card });

/** Adds what this browser does not have. Nothing here is ever replaced or removed. */
export function restore(hands: Hands, shelf: Shelf, text: string) {
  const file = JSON.parse(text) as {
    app?: unknown;
    hands?: { sets?: unknown };
    shelf?: { docs?: unknown };
    card?: unknown;
  } | null;
  const rawSets = file?.hands?.sets;
  const rawDocs = file?.shelf?.docs;
  if (file?.app !== "crocnotes" || !Array.isArray(rawSets) || !Array.isArray(rawDocs)) {
    throw new Error("not a CrocNotes backup");
  }
  // toHands and toShelf fill an empty list with a blank item: keep only what the file really holds
  const ids = new Set(
    [...(rawSets as unknown[]), ...(rawDocs as unknown[])].map(
      (item) => (item as { id?: unknown } | null)?.id,
    ),
  );
  let nextHands = hands;
  let nextShelf = shelf;
  let added = 0;
  let skipped = 0;
  for (const set of liveSets(toHands(file.hands))) {
    if (!ids.has(set.id) || nextHands.sets.some(({ id }) => id === set.id)) continue;
    if (liveSets(nextHands).length >= MAX_SETS) skipped++;
    else {
      nextHands = { ...addSet(nextHands, set), active: nextHands.active };
      added++;
    }
  }
  for (const doc of liveDocs(toShelf(file.shelf))) {
    if (!ids.has(doc.id) || nextShelf.docs.some(({ id }) => id === doc.id)) continue;
    if (liveDocs(nextShelf).length >= MAX_DOCS) skipped++;
    else {
      nextShelf = { ...addDoc(nextShelf, doc), active: nextShelf.active };
      added++;
    }
  }
  // one card per browser: the caller takes this one only when it has none
  const card = typeof file.card === "object" && file.card ? toCard(file.card) : null;
  return { hands: nextHands, shelf: nextShelf, card, added, skipped };
}
