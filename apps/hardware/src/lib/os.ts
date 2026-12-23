/** The pretend operating system the built machine boots: what it can work out without a screen. */
import { SLOTS, type Build } from "./build";
import { linkSpeed, ramBandwidth, teraflops, title } from "./specs";

export type Files = Record<string, string>;

export const specLines = (build: Build) =>
  SLOTS.flatMap(({ slot, label }) => {
    const part = build[slot];
    return part ? [`${label}: ${title(part)}`] : [];
  });

/** Scores worked out from listed specs, not measured. null when the list lacks a figure. */
export function bench({ cpu, gpu, ram, ssd }: Build) {
  const ghz = cpu?.boost ?? cpu?.base ?? null;
  const disk = ssd ? linkSpeed(ssd.bus) : null;
  const flops = gpu ? teraflops(gpu) : null;
  const memory = ram ? ramBandwidth(ram) : null;
  return [
    { name: "ซีพียู", score: cpu?.threads && ghz ? Math.round(cpu.threads * ghz * 100) : null },
    { name: "การ์ดจอ", score: flops ? Math.round(flops * 1000) : null },
    { name: "แรม", score: memory ? Math.round(memory * 100) : null },
    { name: "ที่เก็บข้อมูล", score: disk ? Math.round(disk * 1000) : null },
  ];
}

export const HELP = [
  "help  ดูคำสั่งทั้งหมด",
  "spec  ดูสเป็กเครื่อง",
  "bench  วัดคะแนนจากสเป็ก",
  "ls  ดูรายชื่อไฟล์",
  "cat ชื่อไฟล์  อ่านไฟล์",
  "echo ข้อความ > ชื่อไฟล์  เขียนไฟล์",
  "rm ชื่อไฟล์  ลบไฟล์",
  "clear  ล้างจอ",
  "shutdown  ปิดเครื่อง",
];

export interface Result {
  out: string[];
  files?: Files;
  clear?: boolean;
  off?: boolean;
}

export function run(line: string, build: Build, files: Files): Result {
  const [command = "", ...rest] = line.trim().split(/\s+/);
  const arg = rest.join(" ");
  const has = Object.hasOwn(files, arg);
  const gone = { out: [`ไม่พบไฟล์ ${arg}`] };
  switch (command) {
    case "":
      return { out: [] };
    case "help":
      return { out: HELP };
    case "spec":
      return { out: specLines(build) };
    case "bench":
      return { out: bench(build).map((b) => `${b.name}: ${b.score ?? "ไม่มีข้อมูล"}`) };
    case "ls":
      return { out: Object.keys(files) };
    case "cat":
      return has ? { out: (files[arg] ?? "").split("\n") } : gone;
    case "rm":
      return has
        ? { out: [], files: Object.fromEntries(Object.entries(files).filter(([k]) => k !== arg)) }
        : gone;
    case "echo": {
      const at = arg.lastIndexOf(">");
      const name = arg.slice(at + 1).trim();
      if (at < 0 || !name) return { out: [arg] };
      return { out: [], files: { ...files, [name]: arg.slice(0, at).trim() } };
    }
    case "clear":
      return { out: [], clear: true };
    case "shutdown":
      return { out: [], off: true };
    default:
      return { out: [`ไม่รู้จักคำสั่ง ${command} พิมพ์ help เพื่อดูคำสั่ง`] };
  }
}

export const GRID = 14;
export type Cell = [number, number];
export interface Snake {
  body: Cell[];
  food: Cell;
  dead: boolean;
}

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export const newSnake = (): Snake => ({
  body: [
    [4, 7],
    [3, 7],
    [2, 7],
  ],
  food: [10, 7],
  dead: false,
});

export function step(s: Snake, [dx, dy]: Cell, random = Math.random): Snake {
  const [x, y] = s.body[0] ?? [0, 0];
  const head: Cell = [x + dx, y + dy];
  const ate = same(head, s.food);
  // the tail cell is free unless the snake grows this turn
  const solid = ate ? s.body : s.body.slice(0, -1);
  if (head.some((n) => n < 0 || n >= GRID) || solid.some((c) => same(c, head)))
    return { ...s, dead: true };
  const body = [head, ...solid];
  if (!ate) return { ...s, body };
  const free: Cell[] = [];
  for (let fx = 0; fx < GRID; fx++)
    for (let fy = 0; fy < GRID; fy++) if (!body.some((c) => same(c, [fx, fy]))) free.push([fx, fy]);
  return { body, food: free[Math.floor(random() * free.length)] ?? head, dead: false };
}
