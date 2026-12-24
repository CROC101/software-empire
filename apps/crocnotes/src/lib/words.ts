/** Thai names of the choices, used by more than one screen. */
import { ALIGNS, INKS, LOOK, MARKERS, PAPERS, vary, type Vary } from "./ink";

const papers = {
  lines: "เส้น",
  grid: "ตาราง",
  dots: "จุด",
  blank: "เปล่า",
  ruled: "คัดลายมือ",
  cream: "ถนอมสายตา",
};
const aligns = { left: "ชิดซ้าย", center: "กลาง", right: "ชิดขวา" };
const markers = { yellow: "เหลือง", green: "เขียว", pink: "ชมพู" };
const inks = { blue: "น้ำเงิน", black: "ดำ", red: "แดง", pencil: "ดินสอ" };

export const PAPER_NAMES = PAPERS.map((value) => ({ value, label: papers[value] }));
export const INK_NAMES = (Object.keys(INKS) as (keyof typeof INKS)[]).map((value) => ({
  value,
  label: inks[value],
  color: INKS[value],
}));

export const ALIGN_NAMES = ALIGNS.map((value) => ({ value, label: aligns[value] }));
export const MARKER_NAMES = (Object.keys(MARKERS) as (keyof typeof MARKERS)[]).map((value) => ({
  value,
  label: markers[value],
  color: MARKERS[value],
}));

export const VARY_NAMES: Record<keyof Vary, string> = {
  shape: "รูปตัวอักษร",
  sizes: "ขนาดแต่ละตัว",
  slant: "ความเอียง",
  gap: "ช่องระหว่างตัว",
  space: "ช่องระหว่างคำ",
  line: "แนวบรรทัด",
  press: "น้ำหนักปากกา",
};
/** Whole sets of settings, from a careful hand to a hurried one. */
export const HANDS: { value: string; label: string; vary: Vary }[] = [
  {
    value: "neat",
    label: "ตั้งใจเขียน",
    vary: { shape: 18, sizes: 4, slant: 0, gap: 5, space: 14, line: 14, press: 15 },
  },
  { value: "usual", label: "ปกติ", vary: vary((key) => LOOK[key]) },
  {
    value: "hurried",
    label: "รีบจด",
    vary: { shape: 78, sizes: 20, slant: 9, gap: 24, space: 62, line: 82, press: 55 },
  },
];
