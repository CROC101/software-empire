/**
 * The one clock of every app: which part of the day it is where the visitor is.
 *
 * Real life decides, not the hour alone. The night runs on past midnight, the small hours before
 * the morning last until the sun is up, and the evening ends with the sunset.
 */
import { currentPlace, type Place } from "./place";
import { HORIZON, sunHeight } from "./sky";

export type DayPart = "late" | "dawn" | "morning" | "noon" | "afternoon" | "evening" | "night";

/** Its Thai name, as it stands after "ตอน" or "ยาม". */
export const DAY_PART: Record<DayPart, string> = {
  late: "ดึก",
  dawn: "เช้ามืด",
  morning: "เช้า",
  noon: "เที่ยง",
  afternoon: "บ่าย",
  evening: "เย็น",
  night: "ค่ำ",
};

/** `hour` is the visitor's own clock. Tests pass it, because their machine may run on UTC. */
export function dayPart(
  at: number = Date.now(),
  place: Pick<Place, "lat" | "lon"> = currentPlace(),
  hour: number = new Date(at).getHours(),
): DayPart {
  if (hour < 4 || hour >= 22) return "late";
  const dark = sunHeight(at, place.lat, place.lon) < HORIZON;
  if (dark && hour < 9) return "dawn";
  if (dark && hour >= 16) return "night";
  if (hour < 11) return "morning";
  if (hour < 13) return "noon";
  return hour < 16 ? "afternoon" : "evening";
}
