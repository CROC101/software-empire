/** Shapes, sticky notes, pictures, tables, charts and calendars placed on a page, drawn into the page's SVG. */
import { calendar, chart, CHARTS, filter, FILTERS, table } from "./blocks";
import { qr } from "./qr";
import { EFFECTS, FONTS, title } from "./title";
import { write, type Hand, type Look } from "./ink";
import { tr } from "./lang";

export const SHAPES = [
  "rect",
  "round",
  "ellipse",
  "triangle",
  "diamond",
  "pentagon",
  "hexagon",
  "star",
  "heart",
  "bubble",
  "line",
  "arrow",
  "elbow",
  "curve",
] as const;
export const DATA = ["title", "table", "chart", "calendar", "qr"] as const;
export const KINDS = [...SHAPES, "note", "image", ...DATA] as const;
/** shapes a picture can be cut to */
export const FRAMES = [
  "rect",
  "round",
  "ellipse",
  "diamond",
  "hexagon",
  "star",
  "heart",
  "polaroid",
] as const;
export type Kind = (typeof KINDS)[number];

/** One thing on a page, in CSS px from its top left corner. Later in the list: nearer the front. */
export type Item = {
  id: string;
  page: number;
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  /** degrees around the middle */
  turn: number;
  /** #rrggbb, or empty for none */
  fill: string;
  line: string;
  weight: number;
  /** 10 to 100 percent */
  solid: number;
  flip: boolean;
  locked: boolean;
  /** a soft drop shadow under it */
  shadow: boolean;
  /** words on a sticky note, or the typed rows of a table, chart or calendar */
  text: string;
  /** a picture, as a data URL */
  src: string;
  /** things with the same name here move together */
  group: string;
  /** kind of chart, or the filter on a picture */
  style: string;
  /** what a picture is cut to */
  frame: string;
};

export const MAX_ITEMS = 60;
export const MAX_NOTE = 300;
export const MAX_DATA = 600;
/** A synced document may hold 2 MB: pictures get most of it. */
export const MAX_PICTURES = 1_500_000;
const MIN = 16;
const PICTURE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

type Size = { width: number; height: number };

/** what a new table, chart or calendar starts with, so there is something to change */
const DATA_DEFAULTS: Partial<Record<Kind, () => Partial<Item>>> = {
  title: () => ({
    w: 440,
    h: 120,
    weight: 0,
    fill: "#1f2937",
    line: "#f59e0b",
    style: "plain",
    frame: "sans",
    text: tr("หัวข้อใหญ่", "Headline"),
  }),
  table: () => ({
    w: 420,
    h: 180,
    weight: 2,
    text: tr("หัวข้อ|หัวข้อ|หัวข้อ\n | | \n | | ", "Title|Title|Title\n | | \n | | "),
  }),
  chart: () => ({
    w: 440,
    h: 280,
    weight: 2,
    fill: "#2a78d6",
    style: "column",
    text: tr("ก,5\nข,8\nค,3", "A,5\nB,8\nC,3"),
  }),
  calendar: () => ({
    w: 440,
    h: 360,
    weight: 1,
    text: new Date().toLocaleDateString("sv").slice(0, 7),
  }),
  qr: () => ({ w: 240, h: 240, text: "https://" }),
};

/** Lines have an outline only: nothing to fill. */
export const isOpen = (kind: Kind) => ["line", "arrow", "elbow", "curve"].includes(kind);

export function newItem(kind: Kind, page: number, size: Size, parts: Partial<Item> = {}): Item {
  const flat = kind === "line" || kind === "arrow";
  const open = isOpen(kind);
  const w = parts.w ?? (kind === "note" ? 260 : 200);
  const h = parts.h ?? (flat ? 40 : kind === "note" ? 220 : 200);
  const wide = DATA_DEFAULTS[kind]?.().w ?? w;
  const tall = DATA_DEFAULTS[kind]?.().h ?? h;
  const block = DATA_DEFAULTS[kind]?.();
  return {
    id: crypto.randomUUID(),
    page,
    kind,
    x: Math.round((size.width - (parts.w ?? wide)) / 2),
    y: Math.round((size.height - (parts.h ?? tall)) / 3),
    turn: 0,
    fill: kind === "note" ? "#fff2a8" : open || kind === "image" ? "" : "#bfe3ff",
    line: kind === "note" || kind === "image" ? "" : "#1f2937",
    weight: 4,
    solid: 100,
    flip: false,
    locked: false,
    shadow: false,
    text: "",
    src: "",
    group: "",
    style: "",
    frame: "",
    ...block,
    ...parts,
    w: parts.w ?? block?.w ?? w,
    h: parts.h ?? block?.h ?? h,
  };
}

const colour = (value: unknown, other: string) =>
  value === "" || (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) ? value : other;
const one = (value: unknown, of: readonly string[], other: string) =>
  typeof value === "string" && of.includes(value) ? value : other;
const within = (value: unknown, low: number, high: number, other: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.round(Math.min(high, Math.max(low, value)))
    : other;

/** Items from storage or the account. All of it ends up in SVG: nothing unchecked gets through. */
export function toItems(value: unknown): Item[] {
  let room = MAX_PICTURES;
  return (Array.isArray(value) ? (value as unknown[]) : [])
    .flatMap((raw) => {
      const item = (raw ?? {}) as Partial<Item>;
      if (typeof item.id !== "string" || !KINDS.includes(item.kind as Kind)) return [];
      const src = typeof item.src === "string" && PICTURE.test(item.src) ? item.src : "";
      if (item.kind === "image" && (!src || src.length > room)) return [];
      if (item.kind === "image") room -= src.length;
      const base = newItem(item.kind as Kind, 0, { width: 0, height: 0 });
      return [
        {
          ...base,
          id: item.id,
          page: within(item.page, 0, 1999, 0),
          x: within(item.x, -2000, 2000, 0),
          y: within(item.y, -2000, 2000, 0),
          w: within(item.w, MIN, 2000, base.w),
          h: within(item.h, MIN, 2000, base.h),
          turn: within(item.turn, 0, 359, 0),
          fill: colour(item.fill, base.fill),
          line: colour(item.line, base.line),
          weight: within(item.weight, 0, 40, base.weight),
          solid: within(item.solid, 10, 100, 100),
          flip: item.flip === true,
          locked: item.locked === true,
          shadow: item.shadow === true,
          text:
            typeof item.text === "string"
              ? item.text.slice(0, item.kind === "note" ? MAX_NOTE : MAX_DATA)
              : "",
          style: one(
            item.style,
            item.kind === "chart" ? CHARTS : item.kind === "title" ? EFFECTS : FILTERS,
            base.style,
          ),
          frame: one(item.frame, item.kind === "title" ? FONTS : FRAMES, ""),
          src: item.kind === "image" ? src : "",
          group: typeof item.group === "string" ? item.group.slice(0, 40) : "",
        },
      ];
    })
    .slice(0, MAX_ITEMS);
}

const POINTS: Partial<Record<Kind, [number, number][]>> = {
  triangle: [
    [50, 0],
    [100, 100],
    [0, 100],
  ],
  diamond: [
    [50, 0],
    [100, 50],
    [50, 100],
    [0, 50],
  ],
  pentagon: [
    [50, 0],
    [100, 38],
    [82, 100],
    [18, 100],
    [0, 38],
  ],
  hexagon: [
    [25, 0],
    [75, 0],
    [100, 50],
    [75, 100],
    [25, 100],
    [0, 50],
  ],
  star: [
    [50, 0],
    [61, 35],
    [98, 35],
    [68, 57],
    [79, 91],
    [50, 70],
    [21, 91],
    [32, 57],
    [2, 35],
    [39, 35],
  ],
};

/** The outline of a shape inside a w by h box. */
export function outline(kind: Kind, w: number, h: number): string {
  const points = POINTS[kind];
  if (points) return `M${points.map(([x, y]) => `${(x * w) / 100} ${(y * h) / 100}`).join("L")}Z`;
  if (kind === "line") return `M0 ${h / 2}H${w}`;
  if (kind === "elbow") return `M0 0H${w / 2}V${h}H${w}`;
  if (kind === "curve") return `M0 ${h}C${w / 2} ${h} ${w / 2} 0 ${w} 0`;
  if (kind === "arrow") {
    const head = Math.min(w / 3, Math.max(h / 2, 12));
    return `M0 ${h / 2}H${w}M${w - head} ${h / 2 - head / 2}L${w} ${h / 2}L${w - head} ${h / 2 + head / 2}`;
  }
  if (kind === "ellipse")
    return `M0 ${h / 2}a${w / 2} ${h / 2} 0 1 0 ${w} 0a${w / 2} ${h / 2} 0 1 0 ${-w} 0Z`;
  if (kind === "heart")
    return `M${w / 2} ${h}C${-w * 0.25} ${h * 0.55} ${w * 0.05} ${-h * 0.2} ${w / 2} ${h * 0.22}C${w * 0.95} ${-h * 0.2} ${w * 1.25} ${h * 0.55} ${w / 2} ${h}Z`;
  const r = kind === "round" || kind === "bubble" ? Math.min(w, h) / 6 : 0;
  const b = kind === "bubble" ? h * 0.8 : h;
  const box = `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${b - r}Q${w} ${b} ${w - r} ${b}`;
  const tail = kind === "bubble" ? `H${w * 0.4}L${w * 0.15} ${h}L${w * 0.2} ${b}` : "";
  return `${box}${tail}H${r}Q0 ${b} 0 ${b - r}V${r}Q0 0 ${r} 0Z`;
}

/** A picture with its filter and frame. The ids name what they hold, so repeats are harmless. */
function picture({ w, h, src, style, frame, line, weight }: Item): string {
  const [filters, use] = filter(style);
  const border = frame === "polaroid" ? Math.round(Math.min(w, h) * 0.06) : 0;
  const [iw, ih] = [w - border * 2, h - border * (border ? 5 : 0)];
  const cut = frame && !border ? `gn-c-${frame}-${w}x${h}` : "";
  const clip = cut
    ? `<clipPath id="${cut}"><path d="${outline(frame as Kind, w, h)}"/></clipPath>`
    : "";
  const paper = border ? `<rect width="${w}" height="${h}" fill="#ffffff" stroke="#d4d4d4"/>` : "";
  const image = `<image href="${src}" x="${border}" y="${border}" width="${iw}" height="${ih}" preserveAspectRatio="${frame ? "xMidYMid slice" : "none"}"${cut ? ` clip-path="url(#${cut})"` : ""}${use}/>`;
  const rim =
    line && weight
      ? `<path d="${outline(border || !frame ? "rect" : (frame as Kind), w, h)}" fill="none" stroke="${line}" stroke-width="${weight}" stroke-linejoin="round"/>`
      : "";
  return `${filters || clip ? `<defs>${filters}${clip}</defs>` : ""}${paper}${image}${rim}`;
}

function draw(item: Item, look: Look, hand?: Hand): string {
  const { x, y, w, h, turn, solid, flip, kind } = item;
  const paint = `fill="${item.fill || "none"}" stroke="${item.line || "none"}" stroke-width="${item.weight}" stroke-linejoin="round" stroke-linecap="round"`;
  let body: string;
  if (kind === "image") {
    body = picture(item);
  } else if (kind === "title") {
    body = title(item);
  } else if (kind === "table") {
    body = table(item.text, item);
  } else if (kind === "chart") {
    body = chart(item.text, item.style, item);
  } else if (kind === "calendar") {
    body = calendar(item.text, item);
  } else if (kind === "qr") {
    body = qr(item.text, item);
  } else if (kind === "note") {
    // the first line of a sheet is written two lines down: bring it up to the top of the note
    const up = Math.round((look.size * look.leading) / 100) - 8;
    const sheet = { width: w, height: h + up, left: 14, right: 14, bottom: 0, bare: true };
    const words = item.text ? (write(item.text, look, hand, sheet).pages[0] ?? "") : "";
    body =
      `<rect width="${w}" height="${h}" ${paint}/>` +
      words.replace("<svg", `<svg x="0" y="${-up}"`);
  } else {
    body = `<path d="${outline(kind, w, h)}" ${paint}/>`;
  }
  // a mirrored picture or shape; words are never mirrored
  const reads = kind === "note" || DATA.includes(kind as (typeof DATA)[number]);
  const mirror = flip && !reads ? ` translate(${w} 0) scale(-1 1)` : "";
  if (item.shadow) {
    const drop = `<filter id="gn-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity="0.35"/></filter>`;
    body = `<defs>${drop}</defs><g filter="url(#gn-shadow)">${body}</g>`;
  }
  return `<g transform="translate(${x} ${y}) rotate(${turn} ${w / 2} ${h / 2})${mirror}" class="gn-item" opacity="${solid / 100}">${body}</g>`;
}

export function withItems(svg: string, items: Item[], look: Look, hand?: Hand): string {
  if (!items.length) return svg;
  const layers = items.map((item) => draw(item, look, hand)).join("");
  return svg.replace(/<\/svg>$/, () => `${layers}</svg>`);
}

/** New width and height while the top left corner stays where it is on a turned item. */
export function resize(item: Item, w: number, h: number): Item {
  const [wide, high] = [within(w, MIN, 2000, item.w), within(h, MIN, 2000, item.h)];
  const a = (item.turn * Math.PI) / 180;
  const [dx, dy] = [(wide - item.w) / 2, (high - item.h) / 2];
  return {
    ...item,
    w: wide,
    h: high,
    x: Math.round(item.x + dx * Math.cos(a) - dy * Math.sin(a) - dx),
    y: Math.round(item.y + dx * Math.sin(a) + dy * Math.cos(a) - dy),
  };
}

/** Pulls a moved item to the middle of the page or to its margins when it is close. */
export function snap(item: Item, size: Size): Item {
  const near = (at: number, span: number, page: number) => {
    const spots = [48, (page - span) / 2, page - 48 - span];
    return Math.round(spots.find((spot) => Math.abs(spot - at) < 8) ?? at);
  };
  return { ...item, x: near(item.x, item.w, size.width), y: near(item.y, item.h, size.height) };
}

/** Puts a changed item back; what is grouped with it travels the same way. */
export function place(items: Item[], next: Item): Item[] {
  const old = items.find((i) => i.id === next.id);
  if (!old) return items;
  const [dx, dy] = [next.x - old.x, next.y - old.y];
  return items.map((i) => {
    if (i.id === next.id) return next;
    if (!next.group || i.group !== next.group || i.page !== next.page || i.locked) return i;
    return dx || dy ? { ...i, x: i.x + dx, y: i.y + dy } : i;
  });
}

/** A copy of `from` on `page`; the list comes back unchanged when the document is full. */
export function paste(items: Item[], from: Item, page: number, x = from.x, y = from.y): Item[] {
  const used = items.reduce((sum, i) => sum + i.src.length, from.src.length);
  if (items.length >= MAX_ITEMS || used > MAX_PICTURES) return items;
  // never exactly on top of another: it would look as if nothing happened
  let [left, top] = [x, y];
  while (items.some((i) => i.page === page && i.x === left && i.y === top)) {
    left += 24;
    top += 24;
  }
  const copy = { ...from, id: crypto.randomUUID(), page, x: left, y: top };
  return [...items, { ...copy, locked: false, group: "" }];
}

/** Gives one item the look of another; effects and frames only between things of one kind. */
export function restyle(items: Item[], id: string, from: Item): Item[] {
  return items.map((i) => {
    if (i.id !== id || i.locked) return i;
    const { fill, line, weight, solid, shadow, style, frame } = from;
    // a picture has no fill to give, and a shape's outline is not a picture's
    const alike = (from.kind === "image") === (i.kind === "image");
    const paint = alike ? { fill, line, weight } : {};
    const same = i.kind === from.kind ? { style, frame } : {};
    return { ...i, ...paint, ...same, solid, shadow };
  });
}

/** Ties an item to everything its box touches, and to the groups those already belong to. */
export function group(items: Item[], id: string): Item[] {
  const item = items.find((i) => i.id === id);
  if (!item) return items;
  const touches = (other: Item) =>
    other.page === item.page &&
    other.x < item.x + item.w &&
    item.x < other.x + other.w &&
    other.y < item.y + item.h &&
    item.y < other.y + other.h;
  const hit = items.filter(touches);
  if (hit.length < 2) return items;
  const old = new Set(hit.map((i) => i.group).filter(Boolean));
  const name = item.group || crypto.randomUUID();
  return items.map((i) =>
    hit.includes(i) || (i.group && old.has(i.group)) ? { ...i, group: name } : i,
  );
}

export type Align = "left" | "centre" | "right" | "top" | "middle" | "bottom";

export function align(item: Item, to: Align, size: Size): Item {
  const x = { left: 0, centre: (size.width - item.w) / 2, right: size.width - item.w };
  const y = { top: 0, middle: (size.height - item.h) / 2, bottom: size.height - item.h };
  return to in x
    ? { ...item, x: Math.round(x[to as keyof typeof x]) }
    : { ...item, y: Math.round(y[to as keyof typeof y]) };
}

/** Moves one item a step, or all the way, towards the front (1) or the back (-1). */
export function reorder(items: Item[], id: string, way: 1 | -1, all = false): Item[] {
  const item = items.find((i) => i.id === id);
  if (!item) return items;
  const onPage = items.filter((i) => i.page === item.page);
  const at = onPage.indexOf(item);
  const to = all ? (way > 0 ? onPage.length - 1 : 0) : at + way;
  if (to < 0 || to >= onPage.length) return items;
  onPage.splice(at, 1);
  onPage.splice(to, 0, item);
  // other pages keep their places: only this page's slots are refilled
  let next = 0;
  return items.map((i) => (i.page === item.page ? (onPage[next++] as Item) : i));
}
