import type { Kind, Kinds, Part } from "./data";

export type Value = number | string | boolean | null;
export interface Spec {
  key: string;
  label: string;
  unit?: string;
  better?: "high" | "low";
  /** worked out from other columns, so the page says so */
  calc?: boolean;
  get: (part: Part) => Value;
}

export const KINDS: { kind: Kind; label: string }[] = [
  { kind: "laptop", label: "โน้ตบุ๊ก" },
  { kind: "desktop", label: "พีซีสำเร็จ" },
  { kind: "cpu", label: "ซีพียู" },
  { kind: "gpu", label: "การ์ดจอ" },
  { kind: "board", label: "เมนบอร์ด" },
  { kind: "ram", label: "แรม" },
  { kind: "ssd", label: "ที่เก็บข้อมูล" },
  { kind: "psu", label: "พาวเวอร์ซัพพลาย" },
  { kind: "cooler", label: "ชุดระบายความร้อน" },
  { kind: "case", label: "เคส" },
  { kind: "fan", label: "พัดลม" },
  { kind: "monitor", label: "จอภาพ" },
];

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
/** Any missing input makes the answer missing, never zero. */
const calc = (inputs: (number | null)[], f: (...n: number[]) => number) =>
  inputs.every((n) => n !== null && n > 0) ? round(f(...(inputs as number[]))) : null;

export const teraflops = (g: Kinds["gpu"]) =>
  calc([g.cores, g.boost], (cores, mhz) => (cores * mhz * 2) / 1e6);
export const gpuBandwidth = (g: Kinds["gpu"]) =>
  calc([g.bus, g.mclk], (bits, mts) => (bits * mts) / 8 / 1000);
export const ramLatency = (r: Kinds["ram"]) =>
  calc([r.cl, r.speed], (cl, mts) => (cl * 2000) / mts);
export const ramBandwidth = (r: Kinds["ram"]) => calc([r.speed], (mts) => (mts * 16) / 1000);
/** Ceiling of the connector in GB/s; the drive itself can be slower. */
export function linkSpeed(bus: string | null) {
  const pcie = /PCIe (\d)\.0 x(\d+)/.exec(bus ?? "");
  if (pcie) return round(0.985 * 2 ** (Number(pcie[1]) - 3) * Number(pcie[2]), 1);
  return /SATA.*6/.test(bus ?? "") ? 0.6 : null;
}

const text = (list: string[]) => list.join(", ") || null;
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- K types the getters at each call
const define = <K extends Kind>(
  rows: [
    label: string,
    get: (p: Kinds[K]) => Value,
    unit?: string,
    better?: "high" | "low",
    calc?: boolean,
  ][],
): Spec[] =>
  rows.map(([label, get, unit, better, calc]) => ({
    key: label,
    label,
    get: get as Spec["get"],
    unit,
    better,
    calc,
  }));

const computer = define<"laptop">([
  ["ปีที่พบครั้งแรก", (p) => (p.year ? String(p.year) : null)],
  ["ซีพียูที่พบในรุ่นนี้", (p) => text(p.cpu)],
  ["คอร์สูงสุดที่พบ", (p) => p.cores, "คอร์", "high"],
  ["เธรดสูงสุดที่พบ", (p) => p.threads, "เธรด", "high"],
  ["ชนิดแรม", (p) => p.ram],
  ["ความเร็วแรมสูงสุดที่พบ", (p) => p.speed, "MT/s", "high"],
  ["แรมมากสุดที่พบ", (p) => p.gb, "GB", "high"],
  ["แรมที่ BIOS แจ้งว่ารับได้", (p) => p.ramMax, "GB", "high"],
  ["ช่องแรม", (p) => p.slots, "ช่อง", "high"],
  ["เครื่องที่รายงานเข้ามา", (p) => p.seen, "เครื่อง"],
]);

/** The first row that has `better` is what the chart shows until another one is picked. */
export const SPECS: Record<Kind, Spec[]> = {
  laptop: computer,
  desktop: computer,
  cpu: define<"cpu">([
    ["คอร์", (p) => p.cores, "คอร์", "high"],
    ["เธรด", (p) => p.threads, "เธรด", "high"],
    ["คอร์แรง", (p) => p.p, "คอร์", "high"],
    ["คอร์ประหยัดไฟ", (p) => p.e, "คอร์", "high"],
    ["ความเร็วสูงสุด", (p) => p.boost, "GHz", "high"],
    ["ความเร็วพื้นฐาน", (p) => p.base, "GHz", "high"],
    ["แคช L3", (p) => p.l3, "MB", "high"],
    ["TDP", (p) => p.tdp, "W", "low"],
    ["กินไฟสูงสุด", (p) => p.ppt, "W", "low"],
    ["ขนาดการผลิต", (p) => p.nm, "nm"],
    ["ซ็อกเก็ต", (p) => p.socket],
    ["สถาปัตยกรรม", (p) => p.arch],
    ["ชนิดแรม", (p) => text(p.ram)],
    ["การ์ดจอในตัว", (p) => p.igpu],
    ["แถมชุดระบายความร้อน", (p) => p.cooler],
    ["ปี", (p) => (p.year ? String(p.year) : null)],
  ]),
  gpu: define<"gpu">([
    ["กำลังคำนวณ", teraflops, "TFLOPS", "high", true],
    ["แบนด์วิดท์หน่วยความจำ", gpuBandwidth, "GB/s", "high", true],
    ["หน่วยความจำ", (p) => p.vram, "GB", "high"],
    ["ชนิดหน่วยความจำ", (p) => p.vtype],
    ["คอร์ประมวลผล", (p) => p.cores, "คอร์", "high"],
    ["ความเร็วสูงสุด", (p) => p.boost, "MHz", "high"],
    ["กินไฟ", (p) => p.tdp, "W", "low"],
    ["ความยาว", (p) => p.len, "มม.", "low"],
    ["ความหนา", (p) => p.slots, "ช่อง", "low"],
    ["ชิป", (p) => p.chip],
    ["หัว 16 พิน", (p) => p.p16, "หัว"],
    ["หัว 8 พิน", (p) => p.p8, "หัว"],
    ["ปี", (p) => (p.year ? String(p.year) : null)],
  ]),
  board: define<"board">([
    ["ช่อง M.2", (p) => p.m2, "ช่อง", "high"],
    ["ช่องแรม", (p) => p.dimms, "ช่อง", "high"],
    ["แรมสูงสุด", (p) => p.ramMax, "GB", "high"],
    ["ช่อง SATA", (p) => p.sata, "ช่อง", "high"],
    ["ขนาด", (p) => p.ff],
    ["ซ็อกเก็ต", (p) => p.socket],
    ["ชิปเซ็ต", (p) => p.chipset],
    ["ชนิดแรม", (p) => p.ram],
    ["PCIe", (p) => p.pcie],
    ["แลน", (p) => (p.lan ? `${p.lan} Gb/s` : null)],
    ["Wi-Fi", (p) => p.wifi],
    ["ปี", (p) => (p.year ? String(p.year) : null)],
  ]),
  ram: define<"ram">([
    ["ความเร็ว", (p) => p.speed, "MT/s", "high"],
    ["เวลาตอบสนอง", ramLatency, "ns", "low", true],
    ["แบนด์วิดท์แบบสองแชนเนล", ramBandwidth, "GB/s", "high", true],
    ["ความจุรวม", (p) => p.gb, "GB", "high"],
    ["จำนวนแถว", (p) => p.sticks, "แถว"],
    ["CL", (p) => p.cl, "", "low"],
    ["ชนิด", (p) => p.type],
    ["แรงดัน", (p) => p.volt, "V", "low"],
    ["ความสูง", (p) => p.height, "มม.", "low"],
    ["แบบโน้ตบุ๊ก", (p) => p.so],
    ["มีไฟ", (p) => p.rgb],
  ]),
  ssd: define<"ssd">([
    ["ความจุ", (p) => p.gb, "GB", "high"],
    ["เพดานความเร็วของช่องต่อ", (p) => linkSpeed(p.bus), "GB/s", "high", true],
    ["ช่องต่อ", (p) => p.bus],
    ["ขนาด", (p) => p.ff],
    ["ชนิด", (p) => p.type],
  ]),
  psu: define<"psu">([
    ["กำลังไฟ", (p) => p.watt, "W", "high"],
    ["มาตรฐานประหยัดไฟ", (p) => p.eff],
    ["ขนาด", (p) => p.ff],
    ["ถอดสาย", (p) => p.modular],
    ["ความยาว", (p) => p.len, "มม.", "low"],
    ["หัว 16 พิน", (p) => p.p16, "หัว", "high"],
    ["หัว PCIe 8 พิน", (p) => p.p8, "หัว", "high"],
    ["หัวไฟซีพียู", (p) => p.eps, "หัว", "high"],
    ["หัว SATA", (p) => p.sata, "หัว", "high"],
  ]),
  cooler: define<"cooler">([
    ["เสียง", (p) => p.noise, "dB", "low"],
    ["แบบ", (p) => (p.water ? "ชุดน้ำ" : "ฮีตซิงก์")],
    ["ความสูง", (p) => p.height, "มม.", "low"],
    ["หม้อน้ำ", (p) => p.rad, "มม.", "high"],
    ["พัดลม", (p) => p.fans, "ตัว", "high"],
    ["ขนาดพัดลม", (p) => p.fan, "มม.", "high"],
    ["รอบสูงสุด", (p) => p.rpm, "rpm"],
    ["ซ็อกเก็ตที่รองรับ", (p) => text(p.sockets)],
    ["ปี", (p) => (p.year ? String(p.year) : null)],
  ]),
  case: define<"case">([
    ["การ์ดจอยาวสุด", (p) => p.gpuMax, "มม.", "high"],
    ["ฮีตซิงก์สูงสุด", (p) => p.coolMax, "มม.", "high"],
    ["ปริมาตร", (p) => p.vol, "ลิตร", "low"],
    ["ลึก", (p) => p.d, "มม."],
    ["กว้าง", (p) => p.w, "มม."],
    ["สูง", (p) => p.h, "มม."],
    ["บอร์ดที่ใส่ได้", (p) => text(p.boards)],
    ["ช่องการ์ด", (p) => p.slots, "ช่อง", "high"],
    ["ช่อง 3.5 นิ้ว", (p) => p.bay35, "ช่อง", "high"],
    ["ช่อง 2.5 นิ้ว", (p) => p.bay25, "ช่อง", "high"],
    ["ฝาข้าง", (p) => p.side],
    ["ปี", (p) => (p.year ? String(p.year) : null)],
  ]),
  fan: define<"fan">([
    ["ปริมาณลม", (p) => p.air, "CFM", "high"],
    ["แรงดันลม", (p) => p.press, "mmH₂O", "high"],
    ["เสียง", (p) => p.noise, "dB", "low"],
    ["ขนาด", (p) => p.size, "มม."],
    ["จำนวนในกล่อง", (p) => p.pack, "ตัว", "high"],
    ["PWM", (p) => p.pwm],
    ["ไฟ", (p) => p.led],
    ["ปี", (p) => (p.year ? String(p.year) : null)],
  ]),
  monitor: define<"monitor">([
    ["รีเฟรชเรต", (p) => p.hz, "Hz", "high"],
    [
      "ความละเอียดต่อนิ้ว",
      (p) => calc([p.x, p.y, p.inch], (x, y, inch) => Math.hypot(x, y) / inch),
      "ppi",
      "high",
      true,
    ],
    ["ขนาด", (p) => p.inch, "นิ้ว", "high"],
    ["ความละเอียด", (p) => (p.x && p.y ? `${p.x} × ${p.y}` : null)],
    ["ตอบสนอง", (p) => p.ms, "ms", "low"],
    ["ความสว่าง", (p) => p.nits, "nits", "high"],
    ["พาเนล", (p) => p.panel],
    ["ซิงก์ภาพ", (p) => p.sync],
  ]),
};

export const show = (value: Value, unit = "") =>
  value === null
    ? "ไม่มีข้อมูล"
    : typeof value === "boolean"
      ? value
        ? "มี"
        : "ไม่มี"
      : typeof value === "number"
        ? `${round(value).toLocaleString("en-US")} ${unit}`.trim()
        : value;

/** Which items win a row; nobody wins when all are equal or only one has a value. */
export function best(spec: Spec, parts: Part[]) {
  const values = parts.map((p) => spec.get(p)).map((v) => (typeof v === "number" ? v : null));
  const known = values.filter((v) => v !== null);
  if (!spec.better || known.length < 2 || new Set(known).size < 2) return parts.map(() => false);
  const top = spec.better === "high" ? Math.max(...known) : Math.min(...known);
  return values.map((v) => v === top);
}

/** Share of the list, in percent, that an item beats on one row. */
export function beats(spec: Spec, part: Part, list: Part[]) {
  const mine = spec.get(part);
  if (typeof mine !== "number" || !spec.better) return null;
  const known = list.map((p) => spec.get(p)).filter((v) => typeof v === "number");
  const behind = known.filter((v) => (spec.better === "high" ? v < mine : v > mine)).length;
  return known.length ? Math.floor((behind / known.length) * 100) : null;
}

/** The short line under a name in lists. */
export function brief(kind: Kind, part: Part) {
  const pick: Record<Kind, string[]> = {
    laptop: ["ปีที่พบครั้งแรก", "คอร์สูงสุดที่พบ", "แรมมากสุดที่พบ"],
    desktop: ["ปีที่พบครั้งแรก", "คอร์สูงสุดที่พบ", "แรมมากสุดที่พบ"],
    cpu: ["คอร์", "ความเร็วสูงสุด", "ซ็อกเก็ต"],
    gpu: ["หน่วยความจำ", "กินไฟ", "ความยาว"],
    board: ["ขนาด", "ซ็อกเก็ต", "ชนิดแรม"],
    ram: ["ชนิด", "ความจุรวม", "ความเร็ว"],
    ssd: ["ความจุ", "ขนาด", "ช่องต่อ"],
    psu: ["กำลังไฟ", "มาตรฐานประหยัดไฟ", "ขนาด"],
    cooler: ["แบบ", "ความสูง", "หม้อน้ำ"],
    case: ["การ์ดจอยาวสุด", "ฮีตซิงก์สูงสุด", "ปริมาตร"],
    fan: ["ขนาด", "จำนวนในกล่อง", "ปริมาณลม"],
    monitor: ["ขนาด", "ความละเอียด", "รีเฟรชเรต"],
  };
  return (
    SPECS[kind]
      .filter((s) => pick[kind].includes(s.key))
      .map((s) => ({ s, v: s.get(part) }))
      .filter(({ v }) => v !== null)
      // a bare length does not say what it measures
      .map(({ s, v }) => (s.unit === "มม." ? `${s.label} ${show(v, s.unit)}` : show(v, s.unit)))
      .join(" · ")
  );
}

export const title = (part: Part) =>
  part.name.toLowerCase().startsWith(part.brand.toLowerCase())
    ? part.name
    : `${part.brand} ${part.name}`;

/** Every word of the query has to be in the name; "4060ti" finds "4060 Ti". */
export function search<P extends Part>(list: P[], query: string): P[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((p) => {
    const name = `${title(p)} ${"chip" in p ? (p.chip ?? "") : ""}`.toLowerCase();
    const tight = name.replace(/[\s-]/g, "");
    return words.every((w) => name.includes(w) || tight.includes(w.replace(/-/g, "")));
  });
}
