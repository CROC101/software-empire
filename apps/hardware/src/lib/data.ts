/** Lists written by tools/data.py; a null means the source has no value, never zero. */
interface Base {
  id: string;
  brand: string;
  name: string;
  year?: number | null;
}
type N = number | null;
type S = string | null;

export interface Cpu extends Base {
  socket: S;
  arch: S;
  cores: N;
  p: N;
  e: N;
  threads: N;
  base: N;
  boost: N;
  l3: N;
  tdp: N;
  ppt: N;
  nm: N;
  igpu: S;
  ram: string[];
  ramMax: N;
  cooler: boolean;
}
export interface Gpu extends Base {
  chip: S;
  maker: S;
  vram: N;
  vtype: S;
  bus: N;
  mclk: N;
  cores: N;
  base: N;
  boost: N;
  tdp: N;
  len: N;
  slots: N;
  p8: N;
  p6: N;
  p16: N;
  color: S;
}
export interface Board extends Base {
  ff: S;
  socket: S;
  chipset: S;
  ram: S;
  dimms: N;
  ramMax: N;
  m2: N;
  x16: N;
  pcie: S;
  sata: N;
  lan: S;
  wifi: boolean;
  color: S;
}
export interface Case extends Base {
  ff: S;
  boards: string[];
  side: S;
  gpuMax: N;
  coolMax: N;
  psuMax: N;
  psuFf: string[];
  d: N;
  w: N;
  h: N;
  vol: N;
  slots: N;
  bay35: N;
  bay25: N;
  color: S;
}
export interface Psu extends Base {
  ff: S;
  watt: N;
  eff: S;
  modular: S;
  len: N;
  p8: N;
  p16: N;
  eps: N;
  sata: N;
  color: S;
}
export interface Cooler extends Base {
  water: boolean;
  sockets: string[];
  height: N;
  rad: N;
  fan: N;
  fans: N;
  rpm: N;
  noise: N;
  color: S;
}
export interface Ram extends Base {
  type: S;
  so: boolean;
  speed: N;
  sticks: N;
  each: N;
  gb: N;
  cl: N;
  volt: N;
  height: N;
  rgb: boolean;
  color: S;
}
export interface Ssd extends Base {
  type: S;
  ff: S;
  bus: S;
  gb: N;
}
export interface Fan extends Base {
  size: N;
  pack: N;
  air: N;
  press: N;
  noise: N;
  pwm: boolean;
  led: S;
  color: S;
}
export interface Monitor extends Base {
  inch: N;
  x: N;
  y: N;
  hz: N;
  panel: S;
  ms: N;
  nits: N;
  sync: S;
}
export interface Computer extends Base {
  form: string;
  cpu: string[];
  cores: N;
  threads: N;
  ram: S;
  speed: N;
  gb: N;
  ramMax: N;
  slots: N;
  seen: number;
}

export interface Kinds {
  laptop: Computer;
  desktop: Computer;
  cpu: Cpu;
  gpu: Gpu;
  board: Board;
  ram: Ram;
  ssd: Ssd;
  psu: Psu;
  cooler: Cooler;
  case: Case;
  fan: Fan;
  monitor: Monitor;
}
export type Kind = keyof Kinds;
export type Part = Kinds[Kind];

// ?url keeps the lists out of the bundle and gives them a hashed name, so a browser keeps them for a year
const files = import.meta.glob<string>("../../data/*.json", {
  query: "?url",
  import: "default",
  eager: true,
});

const cache = new Map<Kind, Promise<Part[]>>();

export function rowsToParts<K extends Kind>(file: { cols: string[]; rows: unknown[][] }) {
  return file.rows.map(
    (row) => Object.fromEntries(file.cols.map((col, i) => [col, row[i]])) as unknown as Kinds[K],
  );
}

async function read(kind: Kind) {
  const url = files[`../../data/${kind}.json`];
  if (!url) throw new Error(`no list for ${kind}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${kind}: ${res.status}`);
  return rowsToParts((await res.json()) as Parameters<typeof rowsToParts>[0]);
}

export function load<K extends Kind>(kind: K): Promise<Kinds[K][]> {
  let wait = cache.get(kind);
  if (!wait) {
    wait = read(kind).catch((error: unknown) => {
      cache.delete(kind); // the next click tries again
      throw error;
    });
    cache.set(kind, wait);
  }
  return wait as Promise<Kinds[K][]>;
}
