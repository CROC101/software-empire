import { z } from "zod";

const n = z.coerce.number().catch(0);

/** Shape of hub.admin_kpis() (migration hub_admin_kpis); anything missing reads as 0. */
export const kpis = z.object({
  sales: z.object({ satang: n, orders: n, before: n }).catch({ satang: 0, orders: 0, before: 0 }),
  signups: z.object({ count: n, before: n }).catch({ count: 0, before: 0 }),
  disputes: n,
  days: z.array(z.object({ day: z.string(), satang: n, signups: n })).catch([]),
});
export type Kpis = z.infer<typeof kpis>;

/** "เพิ่ม 25% จาก 30 วันก่อน" style line; no percentage when the earlier period was empty. */
export function compare(now: number, before: number): string {
  if (!before) return now ? "30 วันก่อนหน้ายังไม่มี" : "เท่ากับ 30 วันก่อนหน้า";
  const pct = Math.round(((now - before) / before) * 100);
  if (!pct) return "เท่ากับ 30 วันก่อนหน้า";
  return `${pct > 0 ? "เพิ่ม" : "ลด"} ${Math.abs(pct).toLocaleString("th-TH")}% จาก 30 วันก่อนหน้า`;
}
