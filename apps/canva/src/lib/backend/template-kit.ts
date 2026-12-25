/// ชิ้นส่วนสำหรับเขียนเทมเพลตตั้งต้นใน builtin-templates.ts · คืน JSON ตามรูปแบบใน lib/editor/types.ts
/// id เรียงตามลำดับที่สร้าง จึงได้ค่าเดิมทุกครั้งที่โหลดหน้า

export type Json = Record<string, unknown>;

let counter = 0;

function id(prefix: string) {
  counter += 1;
  return `${prefix}-${counter.toString(36).padStart(4, "0")}`;
}

const base = (name: string, x: number, y: number, width: number, height: number) => ({
  id: id("el"),
  name,
  x,
  y,
  width,
  height,
  rotation: 0,
  opacity: 1,
  locked: false,
  hidden: false,
  groupId: null,
});

interface TextOpts {
  weight?: 400 | 700;
  color?: string;
  align?: "left" | "center" | "right";
  font?: string;
  lineHeight?: number;
  /// จำนวนบรรทัดหลังตัดคำ (ไม่ระบุ = นับจาก \n)
  lines?: number;
  spacing?: number;
}

export function text(
  value: string,
  x: number,
  y: number,
  width: number,
  size: number,
  o: TextOpts = {},
): Json {
  const lineHeight = o.lineHeight ?? 1.4;
  const lines = o.lines ?? value.split("\n").length;

  return {
    ...base(value.split("\n")[0].slice(0, 30), x, y, width, Math.round(size * lineHeight * lines)),
    type: "text",
    text: value,
    fontFamily: o.font ?? "Noto Sans Thai",
    fontSize: size,
    fontWeight: o.weight ?? 400,
    italic: false,
    underline: false,
    align: o.align ?? "left",
    lineHeight,
    letterSpacing: o.spacing ?? 0,
    color: o.color ?? "rgb(20 20 20)",
  };
}

interface ShapeOpts {
  radius?: number;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

const SHAPE_NAMES = {
  rect: "สี่เหลี่ยม",
  ellipse: "วงรี",
  triangle: "สามเหลี่ยม",
  "triangle-down": "สามเหลี่ยมคว่ำ",
  diamond: "ข้าวหลามตัด",
  star: "ดาว",
  line: "เส้นตรง",
  arrow: "ลูกศร",
} as const;

export function shape(
  kind: keyof typeof SHAPE_NAMES,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string | null,
  o: ShapeOpts = {},
): Json {
  return {
    ...base(SHAPE_NAMES[kind], x, y, width, height),
    opacity: o.opacity ?? 1,
    type: "shape",
    shape: kind,
    fill,
    stroke: o.stroke ?? null,
    strokeWidth: o.strokeWidth ?? 0,
    cornerRadius: o.radius ?? 0,
  };
}

export const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string | null,
  o?: ShapeOpts,
) => shape("rect", x, y, width, height, fill, o);

export const ellipse = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string | null,
  o?: ShapeOpts,
) => shape("ellipse", x, y, width, height, fill, o);

export const line = (x: number, y: number, width: number, color: string, strokeWidth = 3) =>
  shape("line", x, y, width, Math.max(8, strokeWidth * 2), null, { stroke: color, strokeWidth });

/// หมุนชิ้นงานรอบจุดกึ่งกลางของตัวเอง (องศา)
export const turn = (element: Json, rotation: number): Json => ({ ...element, rotation });

/// ภาพศิลปะในคลัง public/library/photos (โดเมนสาธารณะ ดู LICENSES.md) วางเต็มกรอบ
export function photo(
  name: string,
  [naturalWidth, naturalHeight]: [number, number],
  x: number,
  y: number,
  width: number,
  height: number,
  o: { zoom?: number; at?: [number, number]; frame?: "square" | "circle" | "arch" } = {},
): Json {
  return {
    ...base("ภาพ", x, y, width, height),
    type: "frame",
    shape: o.frame ?? "square",
    image: {
      src: `/library/photos/cma-${name}.jpg`,
      assetId: null,
      naturalWidth,
      naturalHeight,
      zoom: o.zoom ?? 1,
      offsetX: o.at?.[0] ?? 0.5,
      offsetY: o.at?.[1] ?? 0.5,
    },
  };
}

/// ไอคอนแบบเส้น (ชุดเดียวกับ lucide ที่ใช้ใน editor) เก็บ markup ทั้งก้อน
const ICON_PATHS = {
  mapPin:
    '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  phone:
    '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  award:
    '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
};

export function icon(
  name: keyof typeof ICON_PATHS,
  x: number,
  y: number,
  size: number,
  color: string,
): Json {
  return {
    ...base("ไอคอน", x, y, size, size),
    type: "svg",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`,
    color,
  };
}

export function page(background: string, elements: Json[]): Json {
  return { id: id("page"), background, elements };
}

export function doc(...pages: Json[]): Json {
  return { version: 1, pages };
}
