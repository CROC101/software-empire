import { tr } from "./lang";
/** Several sets of recorded handwriting. A page can write with any mix of them. */
import type { Hand } from "./ink";
import { invent, toWriter, type Writer } from "./invent";
import { toHand } from "./pen";
import { kept, mark, type Item } from "./trash";

/** `font`: made from a font file. It writes alone unless chosen with others. */
export type HandSet = Item & { name: string; hand: Hand; writer?: Writer; font?: true };
export type Hands = { active: string; sets: HandSet[] };

export const HANDS_KEY = "crocnotes-hands";
/** The single set kept before there were several. It is read once and left where it is. */
const OLD_KEY = "goodnotes-hand";
export const MAX_SETS = 8;

export const liveSets = ({ sets }: Hands) => sets.filter((set) => set.deletedAt === null);

export const openSet = (hands: Hands): HandSet =>
  liveSets(hands).find((set) => set.id === hands.active) ?? (liveSets(hands)[0] as HandSet);

export function nextName({ sets }: Hands): string {
  let n = 1;
  const name = () =>
    tr(
      `ลายมือของฉัน ${String(n).padStart(2, "0")}`,
      `My handwriting ${String(n).padStart(2, "0")}`,
    );
  while (sets.some((set) => set.name === name())) n += 1;
  return name();
}

export const newSet = (name: string, hand: Hand = {}): HandSet => ({
  id: crypto.randomUUID(),
  name,
  hand,
  updatedAt: Date.now(),
  deletedAt: null,
});

export function toSet(value: unknown): HandSet {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<HandSet>;
  const writer = toWriter(raw.writer);
  return {
    ...(writer ? { writer } : {}),
    ...(raw.font === true ? { font: true as const } : {}),
    id: typeof raw.id === "string" ? raw.id : crypto.randomUUID(),
    name: typeof raw.name === "string" ? raw.name.slice(0, 40) : tr("ลายมือ", "Handwriting"),
    hand: toHand(raw.hand),
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
    deletedAt: typeof raw.deletedAt === "number" ? raw.deletedAt : null,
  };
}

function oldHand(): Hand {
  try {
    return toHand(JSON.parse(localStorage.getItem(OLD_KEY) ?? "null"));
  } catch {
    return {};
  }
}

/** Always gives at least one set that is not in the trash. */
export function toHands(value: unknown): Hands {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Hands>;
  const sets = Array.isArray(raw.sets)
    ? kept(raw.sets.map(toSet))
    : [newSet(tr("ลายมือของฉัน 01", "My handwriting 01"), oldHand())];
  const hands = { active: typeof raw.active === "string" ? raw.active : "", sets };
  if (!liveSets(hands).length) hands.sets.push(newSet(nextName(hands)));
  return { ...hands, active: openSet(hands).id };
}

export const putSet = (hands: Hands, next: HandSet): Hands => ({
  ...hands,
  sets: hands.sets.map((set) => (set.id === next.id ? { ...next, updatedAt: Date.now() } : set)),
});

export const addSet = (hands: Hands, set: HandSet): Hands => ({
  active: set.id,
  sets: [...hands.sets, set],
});

export function trashSet(hands: Hands, id: string): Hands {
  const next = { ...hands, sets: mark(hands.sets, id, Date.now()) };
  if (!liveSets(next).length) return addSet(next, newSet(nextName(next)));
  return { ...next, active: openSet(next).id };
}

/** The letters of the chosen sets together: the engine picks among every sample of a letter. */
export function blend(hands: Hands, ids: readonly string[] = []): Hand {
  const live = liveSets(hands);
  const chosen = live.filter((set) => ids.includes(set.id));
  const all: Hand = {};
  // with no set chosen, a made-up hand in the open set writes alone: recorded letters of
  // the other sets would otherwise cover it up
  const open = openSet(hands);
  const used = chosen.length
    ? chosen
    : open.writer || open.font
      ? [open]
      : live.filter((set) => !set.font);
  for (const { hand, font } of used) {
    for (const [char, samples] of Object.entries(hand)) {
      // two fonts in one word would look broken: a later font only fills what is missing
      if (font) all[char] ??= samples;
      else all[char] = [...(all[char] ?? []), ...samples];
    }
  }
  // invented letters only fill what nobody wrote; with no set chosen, the open one decides
  const writer = (chosen.length ? chosen : [open]).find((set) => set.writer)?.writer;
  if (writer) {
    for (const [char, samples] of Object.entries(invent(writer))) all[char] ??= samples;
  }
  return all;
}
