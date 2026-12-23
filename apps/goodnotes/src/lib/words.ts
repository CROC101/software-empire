/** Thai names of the choices, used by more than one screen. */
import { INKS, PAPERS } from "./ink";

const papers = { lines: "เส้น", grid: "ตาราง", dots: "จุด", blank: "เปล่า" };
const inks = { blue: "น้ำเงิน", black: "ดำ", red: "แดง", pencil: "ดินสอ" };

export const PAPER_NAMES = PAPERS.map((value) => ({ value, label: papers[value] }));
export const INK_NAMES = (Object.keys(INKS) as (keyof typeof INKS)[]).map((value) => ({
  value,
  label: inks[value],
  color: INKS[value],
}));
