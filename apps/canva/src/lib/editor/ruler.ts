/// หน่วยบนไม้บรรทัดของหน้าแก้ไข: หนึ่งหน่วยเท่ากับกี่พิกเซลของงาน (96 dpi)
export const RULER_UNITS = { px: 1, mm: 96 / 25.4 } as const;
export type RulerUnit = keyof typeof RULER_UNITS;

const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/// ระยะระหว่างตัวเลข ห่างกันบนจออย่างน้อย 64 px แบ่งสิบแล้วขีดเล็กยังห่างกันเกิน 6 px
export function rulerStep(unitOnScreen: number): number {
  return STEPS.find((step) => step * unitOnScreen >= 64) ?? 10000;
}

/// ระยะของงานเป็นตัวเลขที่อ่านออก: พิกเซลเป็นจำนวนเต็ม มิลลิเมตรมีทศนิยมหนึ่งตำแหน่ง
export function measure(px: number, unit: RulerUnit): string {
  const value = px / RULER_UNITS[unit];

  return String(unit === "px" ? Math.round(value) : Math.round(value * 10) / 10);
}
