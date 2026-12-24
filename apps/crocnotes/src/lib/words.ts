import { tr } from "./lang";
/** Thai names of the choices, used by more than one screen. */
import { ALIGNS, INKS, LOOK, MARKERS, PAPERS, vary, type Look, type Vary } from "./ink";

const papers = {
  lines: tr("เส้น", "Lined"),
  grid: tr("ตาราง", "Grid"),
  dots: tr("จุด", "Dots"),
  blank: tr("เปล่า", "Blank"),
  ruled: tr("คัดลายมือ", "Practice"),
  cream: tr("ถนอมสายตา", "Easy on the eyes"),
  cornell: tr("คอร์เนลจดเลคเชอร์", "Cornell notes"),
  todo: tr("เช็กลิสต์", "Checklist"),
  french: tr("ฝรั่งเศส", "French ruled"),
  graph: tr("กราฟ", "Graph"),
  iso: tr("ไอโซเมตริก", "Isometric"),
  practice: tr("ช่องคัดจีน/ญี่ปุ่น", "Character squares"),
  music: tr("โน้ตดนตรี", "Music staff"),
  kraft: tr("คราฟต์", "Kraft"),
  pink: tr("ชมพูอ่อน", "Pink"),
  sky: tr("ฟ้าอ่อน", "Sky blue"),
  photo: tr("รูปของฉัน", "My picture"),
};
const aligns = {
  left: tr("ชิดซ้าย", "Left"),
  center: tr("กลาง", "Centre"),
  right: tr("ชิดขวา", "Right"),
};
const markers = {
  yellow: tr("เหลือง", "Yellow"),
  green: tr("เขียว", "Green"),
  pink: tr("ชมพู", "Pink"),
};
const inks = {
  blue: tr("น้ำเงิน", "Blue"),
  black: tr("ดำ", "Black"),
  red: tr("แดง", "Red"),
  pencil: tr("ดินสอ", "Pencil"),
};

export const PAPER_NAMES = PAPERS.map((value) => ({ value, label: papers[value] }));
export const INK_NAMES = (Object.keys(INKS) as (keyof typeof INKS)[]).map((value) => ({
  value,
  label: inks[value],
  color: INKS[value],
}));

export const NIB_NAMES: { value: "fine" | "medium" | "bold"; label: string }[] = [
  { value: "fine", label: tr("บาง", "Fine") },
  { value: "medium", label: tr("กลาง", "Medium") },
  { value: "bold", label: tr("หนา", "Bold") },
];

export const ALIGN_NAMES = ALIGNS.map((value) => ({ value, label: aligns[value] }));
export const MARKER_NAMES = (Object.keys(MARKERS) as (keyof typeof MARKERS)[]).map((value) => ({
  value,
  label: markers[value],
  color: MARKERS[value],
}));

export const VARY_NAMES: Record<keyof Vary, string> = {
  shape: tr("รูปตัวอักษร", "Letter shape"),
  sizes: tr("ขนาดแต่ละตัว", "Letter size"),
  slant: tr("ความเอียง", "Slant"),
  gap: tr("ช่องระหว่างตัว", "Letter gap"),
  space: tr("ช่องระหว่างคำ", "Word gap"),
  line: tr("แนวบรรทัด", "Baseline drift"),
  press: tr("น้ำหนักปากกา", "Pen weight"),
};
/** Whole sets of settings, from a careful hand to a hurried one. */
export const HANDS: { value: string; label: string; vary: Vary }[] = [
  {
    value: "neat",
    label: tr("ตั้งใจเขียน", "Careful"),
    vary: { shape: 18, sizes: 4, slant: 0, gap: 5, space: 14, line: 14, press: 15 },
  },
  { value: "usual", label: tr("ปกติ", "Normal"), vary: vary((key) => LOOK[key]) },
  {
    value: "hurried",
    label: tr("รีบจด", "Rushed"),
    vary: { shape: 78, sizes: 20, slant: 9, gap: 24, space: 62, line: 82, press: 55 },
  },
];

export const CROC_NAMES: Record<Look["croc"], string> = {
  off: tr("ไม่ใช้", "Off"),
  mixed: tr("ผสมสุ่ม", "Mixed"),
  neat: tr("เรียบร้อย", "Neat"),
  quick: tr("หวัด", "Quick"),
  round: tr("กลม", "Round"),
  square: tr("เหลี่ยม", "Square"),
  bold: tr("หนักมือ", "Heavy"),
  light: tr("มือเบา", "Light"),
  leaning: tr("เอียง", "Leaning"),
};
