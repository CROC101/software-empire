/** Workshop layouts built from ordinary items, and colour sets for them. */
import { tr } from "./lang";
import { newItem, type Item, type Kind } from "./items";

type Size = { width: number; height: number };
type Put = (kind: Kind, x: number, y: number, w: number, h: number, parts?: Partial<Item>) => void;

const EDGE = 40;
/** words with no paper behind them */
const bare = (text: string) => ({ text, fill: "", line: "" });

/** Titled columns and rows of empty boxes filling the page. */
function grid(put: Put, size: Size, titles: string[], across: number) {
  const down = Math.ceil(titles.length / across);
  const w = (size.width - EDGE * 2 - (across - 1) * 12) / across;
  const h = (size.height - EDGE * 2 - (down - 1) * 12) / down;
  titles.forEach((title, i) => {
    const x = EDGE + (i % across) * (w + 12);
    const y = EDGE + Math.floor(i / across) * (h + 12);
    put("round", x, y, w, h, { fill: "", weight: 3 });
    put("note", x + 4, y + 4, w - 8, 60, bare(title));
  });
}

const LAYOUTS = {
  kanban: {
    name: tr("กระดานงาน 3 ช่อง", "Task board"),
    build: (put: Put, size: Size) => {
      const titles = [tr("ต้องทำ", "To do"), tr("กำลังทำ", "Doing"), tr("เสร็จแล้ว", "Done")];
      grid(put, size, titles, 3);
    },
  },
  kwl: {
    name: tr("ตาราง KWL", "KWL chart"),
    build: (put: Put, size: Size) => {
      const titles = [
        tr("รู้แล้ว", "Know"),
        tr("อยากรู้", "Want to know"),
        tr("ได้รู้", "Learned"),
      ];
      grid(put, size, titles, 3);
    },
  },
  swot: {
    name: "SWOT",
    build: (put: Put, size: Size) => {
      const titles = [
        tr("จุดแข็ง", "Strengths"),
        tr("จุดอ่อน", "Weaknesses"),
        tr("โอกาส", "Chances"),
        tr("อุปสรรค", "Threats"),
      ];
      grid(put, size, titles, 2);
    },
  },
  week: {
    name: tr("แผนรายสัปดาห์", "Week plan"),
    build: (put: Put, size: Size) => {
      const days = [
        tr("จันทร์", "Mon"),
        tr("อังคาร", "Tue"),
        tr("พุธ", "Wed"),
        tr("พฤหัส", "Thu"),
        tr("ศุกร์", "Fri"),
        tr("เสาร์", "Sat"),
        tr("อาทิตย์", "Sun"),
        tr("โน้ต", "Notes"),
      ];
      grid(put, size, days, 2);
    },
  },
  mind: {
    name: tr("แผนผังความคิด", "Mind map"),
    build: (put: Put, size: Size) => {
      const [cx, cy] = [size.width / 2, size.height / 2];
      const spots = [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const;
      const [dx, dy] = [size.width * 0.28, size.height * 0.28];
      const length = Math.hypot(dx, dy);
      for (const [sx, sy] of spots) {
        const turn = (Math.round((Math.atan2(sy * dy, sx * dx) * 180) / Math.PI) + 360) % 360;
        put("line", cx + (sx * dx - length) / 2, cy + (sy * dy) / 2 - 20, length, 40, { turn });
      }
      put("ellipse", cx - 130, cy - 80, 260, 160);
      put("note", cx - 100, cy - 30, 200, 70, bare(tr("หัวข้อหลัก", "Main idea")));
      spots.forEach(([sx, sy], i) => {
        const text = `${tr("ความคิด", "Idea")} ${i + 1}`;
        put("note", cx + sx * dx - 90, cy + sy * dy - 60, 180, 120, { text });
      });
    },
  },
  time: {
    name: tr("เส้นเวลา", "Timeline"),
    build: (put: Put, size: Size) => {
      const step = (size.width - EDGE * 2) / 4;
      put("arrow", EDGE, size.height / 2 - 20, size.width - EDGE * 2, 40, { weight: 6 });
      for (let i = 0; i < 4; i++) {
        const text = `${tr("ช่วงที่", "Step")} ${i + 1}`;
        const y = size.height / 2 + (i % 2 ? 50 : -200);
        put("note", EDGE + i * step + 4, y, step - 8, 150, { text });
      }
    },
  },
  venn: {
    name: tr("แผนภาพเวนน์", "Venn diagram"),
    build: (put: Put, size: Size) => {
      const d = Math.min(size.width * 0.6, size.height * 0.6);
      const y = (size.height - d) / 2;
      put("ellipse", size.width / 2 - d * 0.82, y, d, d, { solid: 55, fill: "#ffc9c9" });
      put("ellipse", size.width / 2 - d * 0.18, y, d, d, { solid: 55, fill: "#bfe3ff" });
      put("note", EDGE, y - 70, 220, 60, bare(tr("เรื่องที่ 1", "First")));
      put("note", size.width - EDGE - 220, y - 70, 220, 60, bare(tr("เรื่องที่ 2", "Second")));
      put(
        "note",
        size.width / 2 - 80,
        size.height / 2 - 30,
        160,
        60,
        bare(tr("เหมือนกัน", "Both")),
      );
    },
  },
};

export type Layout = keyof typeof LAYOUTS;
export const layoutNames = Object.entries(LAYOUTS).map(
  ([key, l]) => [key as Layout, l.name] as const,
);

export function layout(key: Layout, page: number, size: Size): Item[] {
  const items: Item[] = [];
  LAYOUTS[key].build((kind, x, y, w, h, parts) => {
    const at = { w: Math.round(w), h: Math.round(h), ...parts };
    items.push({ ...newItem(kind, page, size, at), x: Math.round(x), y: Math.round(y) });
  }, size);
  return items;
}

export const THEMES = [
  {
    name: tr("พาสเทล", "Pastel"),
    ink: "#3d405b",
    fills: ["#ffd6e0", "#c1e1ff", "#d8f3dc", "#fff2a8"],
  },
  { name: tr("ทะเล", "Sea"), ink: "#023047", fills: ["#8ecae6", "#bde0fe", "#a8dadc", "#e0fbfc"] },
  {
    name: tr("ป่า", "Forest"),
    ink: "#1b4332",
    fills: ["#b7e4c7", "#d8f3dc", "#e9edc9", "#ccd5ae"],
  },
  {
    name: tr("พระอาทิตย์ตก", "Sunset"),
    ink: "#5f0f40",
    fills: ["#ffb4a2", "#ffcdb2", "#ffd166", "#e5989b"],
  },
  {
    name: tr("ขาวดำ", "Mono"),
    ink: "#111111",
    fills: ["#ffffff", "#e5e5e5", "#d4d4d4", "#f5f5f5"],
  },
];

/** Repaints a page's shapes and notes. Empty stays empty and locked things stay as they are. */
export function theme(items: Item[], page: number, index: number): Item[] {
  const set = THEMES[index];
  return set ? recolour(items, page, set.fills, set.ink) : items;
}

export function recolour(items: Item[], page: number, fills: string[], ink: string): Item[] {
  let next = 0;
  return items.map((item) => {
    if (item.page !== page || item.locked || item.kind === "image") return item;
    return {
      ...item,
      fill: item.fill && (fills[next++ % fills.length] as string),
      line: item.line && ink,
    };
  });
}

/** Lays a page's pictures out in equal boxes. Each is trimmed to fill its box, not stretched. */
export function collage(items: Item[], page: number, size: Size): Item[] {
  const moves = (item: Item) => item.page === page && item.kind === "image" && !item.locked;
  const count = items.filter(moves).length;
  if (count < 2) return items;
  const across = Math.ceil(Math.sqrt(count));
  const down = Math.ceil(count / across);
  const w = Math.round((size.width - EDGE * 2 - (across - 1) * 12) / across);
  const h = Math.round((size.height - EDGE * 2 - (down - 1) * 12) / down);
  let next = 0;
  return items.map((item) => {
    if (!moves(item)) return item;
    const x = EDGE + (next % across) * (w + 12);
    const y = EDGE + Math.floor(next++ / across) * (h + 12);
    return { ...item, x, y, w, h, turn: 0, frame: item.frame || "rect" };
  });
}
