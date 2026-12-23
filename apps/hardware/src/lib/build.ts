import type { Board, Case, Cooler, Cpu, Fan, Gpu, Kind, Monitor, Psu, Ram, Ssd } from "./data";

export interface Build {
  case?: Case;
  board?: Board;
  cpu?: Cpu;
  cooler?: Cooler;
  ram?: Ram;
  gpu?: Gpu;
  ssd?: Ssd;
  ssd2?: Ssd;
  psu?: Psu;
  fan?: Fan;
  monitor?: Monitor;
}
export type Slot = keyof Build;

export const SLOTS: { slot: Slot; kind: Kind; label: string; needed: boolean }[] = [
  { slot: "case", kind: "case", label: "เคส", needed: true },
  { slot: "board", kind: "board", label: "เมนบอร์ด", needed: true },
  { slot: "cpu", kind: "cpu", label: "ซีพียู", needed: true },
  { slot: "cooler", kind: "cooler", label: "ชุดระบายความร้อน", needed: true },
  { slot: "ram", kind: "ram", label: "แรม", needed: true },
  { slot: "gpu", kind: "gpu", label: "การ์ดจอ", needed: false },
  { slot: "ssd", kind: "ssd", label: "ที่เก็บข้อมูล", needed: true },
  { slot: "ssd2", kind: "ssd", label: "ที่เก็บข้อมูลตัวที่สอง", needed: false },
  { slot: "psu", kind: "psu", label: "พาวเวอร์ซัพพลาย", needed: true },
  { slot: "fan", kind: "fan", label: "พัดลมเคส", needed: false },
  { slot: "monitor", kind: "monitor", label: "จอภาพ", needed: false },
];

export type Level = "ok" | "warn" | "bad" | "blank";
export interface Check {
  id: string;
  level: Level;
  text: string;
  slots: Slot[];
}

/** Lists carry halves and tenths; subtraction must not print 227.20000000000002. */
export const mm = (n: number) => Math.round(n * 10) / 10;

/** One socket goes by several names in the lists. */
export const socketName = (name: string | null) =>
  name
    ?.replace(/^\d+ x /, "")
    .replace(/ Narrow$/, "")
    .replace(/^TR4$/, "sTR4") ?? null;

// a cooler list that names the older twin of a socket fits the newer one: same holes in the board
const SAME_HOLES: Record<string, string[]> = {
  AM5: ["AM4"],
  "LGA 1851": ["LGA 1700"],
  "LGA 1200": ["LGA 1151", "LGA 1150", "LGA 1155", "LGA 1156"],
  "LGA 1151": ["LGA 1200", "LGA 1150", "LGA 1155", "LGA 1156"],
  "LGA 2011-3": ["LGA 2011", "LGA 2066"],
  "LGA 2066": ["LGA 2011", "LGA 2011-3"],
  "FM2+": ["FM2", "FM1", "AM3", "AM3+"],
  FM2: ["FM2+", "FM1", "AM3", "AM3+"],
  "AM3+": ["AM3", "FM2", "FM1"],
};

/** Same socket, different generation: these pairs need a BIOS update or never work. */
function generation(cpu: Cpu, chipset: string): { level: Level; text: string } | null {
  if (!chipset) return null;
  const intel = /i[3579][- ](\d{1,2})\d{3}/.exec(cpu.name);
  const gen = intel ? Number(intel[1]) : null;
  const ryzen = /Ryzen .*?(\d)\d{3}/.exec(cpu.name);
  const zen = ryzen ? Number(ryzen[1]) : null;
  if (cpu.socket === "LGA 1151" && gen) {
    const coffee = /([HBZQC])(310|360|365|370|390|246|242)/.test(chipset);
    if (gen >= 8 !== coffee)
      return {
        level: "bad",
        text: `ซีพียู Intel รุ่น ${gen} ใช้กับชิปเซ็ต ${chipset} ไม่ได้ แม้ซ็อกเก็ตชื่อเดียวกัน`,
      };
  }
  const old =
    (cpu.socket === "AM4" && zen === 5 && /[AXB](3[0-9]0|4[0-9]0)/.test(chipset)) ||
    (cpu.socket === "AM5" && zen === 9 && /[AXB]6[0-9]0/.test(chipset)) ||
    (cpu.socket === "LGA 1700" && gen !== null && gen >= 13 && /[HBZ]6[0-9]0/.test(chipset)) ||
    (cpu.socket === "LGA 1200" && gen === 11 && /[HBZ]4[0-9]0/.test(chipset));
  return old
    ? {
        level: "warn",
        text: `ชิปเซ็ต ${chipset} ออกก่อนซีพียูรุ่นนี้ ต้องเช็กว่าบอร์ดอัปเดต BIOS แล้ว`,
      }
    : null;
}

/** Most power each part draws, in watts. Values the lists do not have are rough figures for the part type. */
export function power(build: Build) {
  const { cpu, gpu } = build;
  // AMD sets AM4/AM5 package power at 1.35 x TDP; Intel boosts to about twice the TDP
  const cpuWatt = cpu
    ? Math.round(cpu.ppt ?? (cpu.tdp ?? 65) * (cpu.brand === "AMD" ? 1.35 : 2))
    : 0;
  const rows = [
    { slot: "cpu" as Slot, watt: cpuWatt },
    { slot: "gpu" as Slot, watt: gpu ? (gpu.tdp ?? 200) : 0 },
    { slot: "board" as Slot, watt: build.board ? 50 : 0 },
    { slot: "ram" as Slot, watt: 5 * (build.ram?.sticks ?? 0) },
    { slot: "ssd" as Slot, watt: (build.ssd ? 8 : 0) + (build.ssd2 ? 8 : 0) },
    { slot: "cooler" as Slot, watt: build.cooler ? (build.cooler.water ? 15 : 5) : 0 },
    { slot: "fan" as Slot, watt: 3 * (build.fan ? (build.fan.pack ?? 1) : 0) },
  ].filter((r) => r.watt > 0);
  const total = rows.reduce((sum, r) => sum + r.watt, 0);
  // 40 % spare covers short GPU spikes and keeps the fan quiet
  return { rows, total, advise: Math.ceil((total * 1.4) / 50) * 50 };
}

export function check(build: Build): Check[] {
  const out: Check[] = [];
  const say = (id: string, slots: Slot[], level: Level, text: string) =>
    out.push({ id, slots, level, text });
  const { board, cpu, cooler, ram, gpu, psu } = build;
  const box = build.case;

  if (cpu && board) {
    const a = socketName(cpu.socket);
    const b = socketName(board.socket);
    if (!a || !b) say("socket", ["cpu", "board"], "blank", "ไม่มีข้อมูลซ็อกเก็ต เทียบให้ไม่ได้");
    else if (a !== b)
      say("socket", ["cpu", "board"], "bad", `ซีพียูใช้ซ็อกเก็ต ${a} แต่บอร์ดเป็น ${b}`);
    else {
      say("socket", ["cpu", "board"], "ok", `ซ็อกเก็ต ${a} ตรงกัน`);
      const gen = generation(cpu, board.chipset ?? "");
      if (gen) say("generation", ["cpu", "board"], gen.level, gen.text);
    }
  }
  if (ram && board) {
    const wrongSize = ram.so !== (board.ff === "Thin Mini-ITX");
    if (!ram.type || !board.ram) say("ram", ["ram", "board"], "blank", "ไม่มีข้อมูลชนิดแรม");
    else if (ram.type !== board.ram)
      say("ram", ["ram", "board"], "bad", `แรมเป็น ${ram.type} แต่บอร์ดใส่ได้เฉพาะ ${board.ram}`);
    else if (wrongSize)
      say(
        "ram",
        ["ram", "board"],
        ram.so ? "bad" : "warn",
        ram.so
          ? "แรม SO-DIMM เป็นขนาดของโน้ตบุ๊ก ใส่บอร์ดนี้ไม่ได้"
          : "บอร์ดบางแบบนี้มักใช้แรม SO-DIMM ของโน้ตบุ๊ก",
      );
    else say("ram", ["ram", "board"], "ok", `แรม ${ram.type} ตรงกับบอร์ด`);
    if (ram.sticks && board.dimms && ram.sticks > board.dimms)
      say("dimms", ["ram", "board"], "bad", `แรม ${ram.sticks} แถว แต่บอร์ดมี ${board.dimms} ช่อง`);
    if (ram.gb && board.ramMax && ram.gb > board.ramMax)
      say(
        "ramMax",
        ["ram", "board"],
        "bad",
        `แรม ${ram.gb} GB เกินที่บอร์ดรับได้ ${board.ramMax} GB`,
      );
  }
  if (cpu && board?.ram && cpu.ram.length && !cpu.ram.includes(board.ram))
    say(
      "cpuRam",
      ["cpu", "board"],
      "bad",
      `ซีพียูรับ ${cpu.ram.join(" กับ ")} แต่บอร์ดเป็น ${board.ram}`,
    );
  if (board && box) {
    if (!box.boards.length || !board.ff)
      say("board", ["board", "case"], "blank", "ไม่มีข้อมูลขนาดบอร์ดที่เคสรับ");
    else if (box.boards.includes(board.ff))
      say("board", ["board", "case"], "ok", `เคสใส่บอร์ด ${board.ff} ได้`);
    else
      say(
        "board",
        ["board", "case"],
        "bad",
        `บอร์ด ${board.ff} ใส่เคสนี้ไม่ได้ เคสรับ ${box.boards.join(", ")}`,
      );
  }
  if (gpu && box) {
    const gap = gpu.len && box.gpuMax ? mm(box.gpuMax - gpu.len) : null;
    if (gap === null)
      say("gpu", ["gpu", "case"], "blank", "ไม่มีข้อมูลความยาวการ์ดจอหรือช่องในเคส");
    else if (gap < 0) say("gpu", ["gpu", "case"], "bad", `การ์ดจอยาวเกินช่องในเคส ${-gap} มม.`);
    else say("gpu", ["gpu", "case"], gap < 15 ? "warn" : "ok", `การ์ดจอใส่ได้ เหลือที่ ${gap} มม.`);
    if (gpu.slots && box.slots && Math.ceil(gpu.slots) > box.slots)
      say(
        "slots",
        ["gpu", "case"],
        "bad",
        `การ์ดจอหนา ${gpu.slots} ช่อง แต่เคสมี ${box.slots} ช่อง`,
      );
  }
  if (gpu && board && board.x16 === 0)
    say("x16", ["gpu", "board"], "warn", "ไม่พบช่อง PCIe x16 ในข้อมูลของบอร์ดนี้");
  if (cooler && cpu) {
    const need = socketName(cpu.socket);
    const have = cooler.sockets.map(socketName);
    if (!need || !have.length)
      say("cooler", ["cooler", "cpu"], "blank", "ไม่มีข้อมูลซ็อกเก็ตที่ชุดระบายความร้อนรองรับ");
    else if (have.includes(need))
      say("cooler", ["cooler", "cpu"], "ok", `ชุดระบายความร้อนรองรับ ${need}`);
    else if (SAME_HOLES[need]?.some((s) => have.includes(s)))
      say(
        "cooler",
        ["cooler", "cpu"],
        "warn",
        `รายการไม่ได้ระบุ ${need} แต่รูยึดเหมือนรุ่นที่รองรับ เช็กกับร้านอีกครั้ง`,
      );
    else say("cooler", ["cooler", "cpu"], "bad", `ชุดระบายความร้อนไม่รองรับซ็อกเก็ต ${need}`);
  }
  if (cooler && box) {
    const longest = Math.max(box.d ?? 0, box.h ?? 0);
    // a radiator is about 30 mm longer than its fans
    if (cooler.water && cooler.rad && longest && cooler.rad + 30 > longest)
      say("height", ["cooler", "case"], "bad", `หม้อน้ำ ${cooler.rad} มม. ยาวกว่าตัวเคส`);
    else if (cooler.water)
      say(
        "height",
        ["cooler", "case"],
        "blank",
        `ข้อมูลเคสไม่ได้บอกจุดติดหม้อน้ำ${cooler.rad ? ` ${cooler.rad} มม.` : ""} ต้องเช็กกับหน้าเว็บผู้ผลิต`,
      );
    else if (!cooler.height || !box.coolMax)
      say("height", ["cooler", "case"], "blank", "ไม่มีข้อมูลความสูงฮีตซิงก์หรือช่องในเคส");
    else if (cooler.height > box.coolMax)
      say(
        "height",
        ["cooler", "case"],
        "bad",
        `ฮีตซิงก์สูง ${cooler.height} มม. เกินที่เคสรับ ${box.coolMax} มม.`,
      );
    else
      say(
        "height",
        ["cooler", "case"],
        "ok",
        `ฮีตซิงก์ใส่ได้ เหลือที่ ${mm(box.coolMax - cooler.height)} มม.`,
      );
  }
  if (psu && box) {
    if (!psu.ff || !box.psuFf.length)
      say("psuFf", ["psu", "case"], "blank", "ข้อมูลเคสไม่ได้บอกขนาดพาวเวอร์ซัพพลายที่ใส่ได้");
    else if (
      box.psuFf.some(
        (f) =>
          f === psu.ff ||
          (f === "ATX" && psu.ff === "ATX/EPS") ||
          (f === "SFX-L" && psu.ff === "SFX"),
      )
    )
      say("psuFf", ["psu", "case"], "ok", `เคสใส่พาวเวอร์ซัพพลาย ${psu.ff} ได้`);
    else if (psu.ff.startsWith("SFX") && box.psuFf.includes("ATX"))
      say("psuFf", ["psu", "case"], "warn", `พาวเวอร์ซัพพลาย ${psu.ff} ต้องมีแผ่นแปลงเป็น ATX`);
    else
      say(
        "psuFf",
        ["psu", "case"],
        "bad",
        `เคสรับพาวเวอร์ซัพพลาย ${box.psuFf.join(", ")} ไม่ใช่ ${psu.ff}`,
      );
    if (psu.len && box.psuMax && psu.len > box.psuMax)
      say(
        "psuLen",
        ["psu", "case"],
        "bad",
        `พาวเวอร์ซัพพลายยาว ${psu.len} มม. เกินช่อง ${box.psuMax} มม.`,
      );
  }
  if (psu?.watt && (cpu || gpu)) {
    const { total, advise } = power(build);
    if (psu.watt < total)
      say(
        "watt",
        ["psu"],
        "bad",
        `พาวเวอร์ซัพพลาย ${psu.watt} W น้อยกว่าที่เครื่องกินสูงสุด ${total} W`,
      );
    else if (psu.watt < advise)
      say(
        "watt",
        ["psu"],
        "warn",
        `พาวเวอร์ซัพพลาย ${psu.watt} W พอใช้ แต่แนะนำ ${advise} W ขึ้นไป`,
      );
    else say("watt", ["psu"], "ok", `กำลังไฟ ${psu.watt} W เหลือเผื่อ`);
  }
  if (psu && gpu) {
    const need8 = (gpu.p8 ?? 0) + (gpu.p6 ?? 0);
    if (gpu.p16 && psu.p16 === 0)
      say(
        "plug",
        ["psu", "gpu"],
        "warn",
        "การ์ดจอใช้หัว 16 พิน แต่พาวเวอร์ซัพพลายไม่มี ต้องใช้สายแปลง",
      );
    else if (gpu.p16 ? psu.p16 === null : gpu.p8 === null || (need8 > 0 && psu.p8 === null))
      say("plug", ["psu", "gpu"], "blank", "ไม่มีข้อมูลหัวต่อไฟการ์ดจอ");
    else if (need8 > (psu.p8 ?? 0))
      say(
        "plug",
        ["psu", "gpu"],
        "bad",
        `การ์ดจอต้องการหัว PCIe ${need8} หัว แต่พาวเวอร์ซัพพลายมี ${psu.p8 ?? 0}`,
      );
    else say("plug", ["psu", "gpu"], "ok", "หัวต่อไฟการ์ดจอครบ");
  }
  const disks = (["ssd", "ssd2"] as const).filter((s) => build[s]);
  if (board && disks.length) {
    const m2 = disks.filter((s) => build[s]?.ff?.startsWith("M.2"));
    const sata = disks.filter((s) => /^[23]\.5/.test(build[s]?.ff ?? ""));
    if (m2.length && board.m2 !== null)
      say(
        "m2",
        [...m2, "board"],
        m2.length > board.m2 ? "bad" : "ok",
        m2.length > board.m2
          ? `ต้องใช้ช่อง M.2 ${m2.length} ช่อง แต่บอร์ดมี ${board.m2}`
          : `บอร์ดมีช่อง M.2 พอ (${board.m2} ช่อง)`,
      );
    if (sata.length)
      say(
        "sata",
        [...sata, "board"],
        board.sata === null ? "blank" : sata.length > board.sata ? "bad" : "ok",
        board.sata === null
          ? "ไม่มีข้อมูลจำนวนช่อง SATA ของบอร์ด"
          : `บอร์ดมีช่อง SATA ${board.sata} ช่อง`,
      );
  }
  if (box) {
    const big = disks.filter((s) => build[s]?.ff === '3.5"');
    if (big.length && box.bay35 !== null && big.length > box.bay35)
      say("bay", [...big, "case"], "bad", `เคสมีช่องฮาร์ดดิสก์ 3.5 นิ้ว ${box.bay35} ช่อง`);
  }
  if (cpu && !gpu && !cpu.igpu)
    say(
      "picture",
      ["gpu", "cpu"],
      "warn",
      "ซีพียูนี้ไม่มีข้อมูลการ์ดจอในตัว ถ้าไม่ใส่การ์ดจอ ภาพอาจไม่ขึ้นจอ",
    );
  return out;
}

/** A candidate fits when it adds no "bad" result of its own; checks are the only place that knows the rules. */
export function fits<S extends Slot>(build: Build, slot: S, part: NonNullable<Build[S]>) {
  return !check({ ...build, [slot]: part }).some(
    (c) => c.level === "bad" && c.slots.includes(slot),
  );
}

/** Slots that must be filled before the machine can start. */
export const missing = (build: Build) =>
  SLOTS.filter((s) => s.needed && !build[s.slot] && !(s.slot === "cooler" && build.cpu?.cooler));
