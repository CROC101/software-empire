import { bangkokDay } from "./reading";

/** The three choices of a birthday as one date: null when left out, or what is wrong with it. */
export function birthday(
  year: string,
  month: string,
  day: string,
): { date: string | null; wrong?: string } {
  const given = [year, month, day].filter(Boolean).length;
  if (given === 0) return { date: null };
  if (given < 3) return { date: null, wrong: "เลือกวัน เดือน ปี ให้ครบ หรือเว้นว่างทั้งสามช่อง" };
  const date = `${year}-${month}-${day}`;
  // 31 February rolls over into March
  const at = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (at.getUTCDate() !== Number(day)) {
    return { date: null, wrong: "เดือนนั้นไม่มีวันที่นี้ ลองเลือกใหม่" };
  }
  if (date > bangkokDay()) return { date: null, wrong: "วันเกิดต้องไม่เกินวันนี้" };
  return { date };
}
