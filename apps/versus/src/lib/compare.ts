import { BENCH, MCP_CMD, MODELS, OLDER, type Bench, type Job, type Need } from "./bench";
import type { Kind, Mcp, Plugin, Scan, Skill } from "./scan";

export type Item = Plugin | Mcp | Skill;
export type Side = "a" | "b" | "both";
export type Row = { item: Item; other?: Item };

const key = (item: { name: string }) => item.name.toLowerCase();

/** One entry per name; when a plugin is installed twice the enabled one wins. */
function byName(items: Item[]) {
  const map = new Map<string, Item>();
  for (const item of items)
    if (!map.has(key(item)) || ("on" in item && item.on)) map.set(key(item), item);
  return map;
}

export const count = (items: Item[]) => byName(items).size;

export function compare(a: Item[], b: Item[]): Record<Side, Row[]> {
  const left = byName(a);
  const right = byName(b);
  const out: Record<Side, Row[]> = { a: [], b: [], both: [] };
  for (const [name, item] of left) {
    const other = right.get(name);
    if (other) out.both.push({ item, other });
    else out.a.push({ item });
  }
  for (const [name, item] of right) if (!left.has(name)) out.b.push({ item });
  for (const rows of Object.values(out))
    rows.sort((p, q) => p.item.name.localeCompare(q.item.name));
  return out;
}

export type Ready = "ready" | "half" | "none";

/** "half": it is there, but off, failing or limited to one project. */
export function need(scan: Scan, { names, live }: Need): Ready {
  const hits = live
    ? scan.mcp.filter((m) => names.includes(key(m))).map((m) => m.status === "ok")
    : [
        ...scan.skills.filter((s) => names.includes(key(s))).map((s) => s.state !== "off"),
        ...scan.plugins.filter((p) => names.includes(key(p))).map((p) => p.on),
      ];
  return hits.includes(true) ? "ready" : hits.length ? "half" : "none";
}

export const score = (scan: Scan, job: Job) =>
  job.needs.filter((n) => need(scan, n) === "ready").length;

/** Settings hold an alias ("opus", "opusplan") or an id. opusplan writes code with Sonnet. */
export function guessModel(setting: string): string {
  if (setting.includes("opusplan")) return "Sonnet 5.6";
  const id = /(opus|sonnet|fable)-(\d)-(\d)/.exec(setting);
  const family = id?.[1] ?? "";
  const name = id
    ? `${family.charAt(0).toUpperCase()}${family.slice(1)} ${id[2]}.${id[3]}`
    : { opus: "Opus 5.6", sonnet: "Sonnet 5.6" }[setting.replace(/\[.*$/, "")];
  return name && MODELS.includes(name) ? name : "";
}

const maker = (model: string) =>
  /^(Opus|Sonnet|Fable|Mythos)/.test(model) ? "Claude" : model.split(/[- ]/)[0];

export type Rank = { model: string; value: number; rank: number };
export const ranking = (bench: Bench): Rank[] => {
  const rows = Object.entries(bench.rows).sort((x, y) => y[1] - x[1]);
  return rows.map(([model, value]) => ({
    model,
    value,
    rank: 1 + rows.filter((r) => r[1] > value).length,
  }));
};

/** Where a model stands on a benchmark, and the other maker's model with the closest score. */
export function level(model: string, bench: Bench) {
  const rows = ranking(bench);
  const mine = rows.find((r) => r.model === model) ?? rows.find((r) => r.model === OLDER[model]);
  if (!mine) return null;
  const near = rows
    .filter((r) => maker(r.model) !== maker(mine.model))
    .sort((x, y) => Math.abs(x.value - mine.value) - Math.abs(y.value - mine.value))[0];
  return { ...mine, of: rows.length, near };
}

export const benchOf = (job: Job): Bench => BENCH[job.bench];

/** Commands that bring the other PC up to date, and the names that need setting up by hand. */
export function commands(kind: Kind, items: Item[]) {
  const run = new Set<string>();
  const manual: string[] = [];
  for (const item of items) {
    if ("repo" in item) {
      if (!item.repo || !item.market) {
        manual.push(item.name);
        continue;
      }
      run.add(`claude plugin marketplace add ${item.repo}`);
      run.add(`claude plugin install ${item.name}@${item.market}`);
    } else if (kind === "mcp") {
      const cmd = Object.hasOwn(MCP_CMD, key(item)) ? MCP_CMD[key(item)] : undefined;
      if (cmd) run.add(cmd);
      else manual.push(item.name);
    } else if ("from" in item && !item.from) manual.push(item.name);
  }
  return { run: [...run], manual };
}
