import { SLOTS, type Build, type Slot } from "./build";
import { load, type Kind, type Part } from "./data";
import { KINDS } from "./specs";
import starters from "./starters.json";

export const MAX = 4;
export type Route =
  | { view: "build"; picks: Partial<Record<Slot, string>> | null }
  | { view: "compare"; kind: Kind; ids: string[] };

/** The address is typed by strangers: unknown kinds and slots are dropped, ids are only ever looked up. */
export function parse(hash: string): Route {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  if (q.get("v") === "compare") {
    const kind = KINDS.find((k) => k.kind === q.get("kind"))?.kind ?? "gpu";
    const ids = (q.get("ids") ?? "").split(".").filter(Boolean);
    return { view: "compare", kind, ids: [...new Set(ids)].slice(0, MAX) };
  }
  const picks = Object.fromEntries(
    SLOTS.flatMap(({ slot }) => (q.get(slot) ? [[slot, q.get(slot)]] : [])),
  );
  return { view: "build", picks: Object.keys(picks).length ? picks : null };
}

export const compareHash = (kind: Kind, ids: string[]) =>
  `#v=compare&kind=${kind}&ids=${ids.join(".")}`;
export const buildHash = (build: Build) =>
  `#${new URLSearchParams([["v", "build"], ...SLOTS.flatMap(({ slot }) => (build[slot] ? [[slot, build[slot].id]] : []))])}`;

export async function fromPicks(picks: Partial<Record<Slot, string>>): Promise<Build> {
  const found = await Promise.all(
    SLOTS.filter(({ slot }) => picks[slot]).map(async ({ slot, kind }) => {
      const list: Part[] = await load(kind);
      return [slot, list.find((p) => p.id === picks[slot])] as const;
    }),
  );
  return Object.fromEntries(found.filter(([, part]) => part));
}

export const STARTERS = starters as unknown as { name: string; build: Build }[];
const KEY = "hardware.build.1";

export function saved(): Build {
  const first = STARTERS[0]?.build ?? {};
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : first;
  } catch {
    return first; // blocked storage or a damaged entry
  }
}
export function save(build: Build) {
  try {
    localStorage.setItem(KEY, JSON.stringify(build));
  } catch {
    // private mode: the build lives until the tab closes
  }
}
