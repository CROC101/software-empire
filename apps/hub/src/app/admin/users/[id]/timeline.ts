import { z } from "zod";

export const timeline = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().nullable(),
    name: z.string().nullable(),
    created_at: z.string(),
    last_sign_in_at: z.string().nullable(),
    banned: z.boolean(),
  }),
  events: z.array(
    z.object({
      at: z.string(),
      kind: z.string(),
      ref: z.string().nullable(),
      label: z.string().nullable(),
      status: z.string().nullable(),
      amount_satang: z.number().nullable(),
    }),
  ),
});

export type Event = z.infer<typeof timeline>["events"][number];
export type Tone = "plain" | "blue" | "warn" | "bad";

const baht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

const ADMIN: Record<string, [string, Tone]> = {
  admin_ban: ["ถูกระงับบัญชี", "bad"],
  admin_unban: ["ปลดระงับ", "blue"],
  admin_suspend: ["ถูกพักใช้งาน", "bad"],
  admin_sign_out: ["ถูกสั่งออกทุกเครื่อง", "warn"],
  admin_make_admin: ["ได้สิทธิ์แอดมิน", "blue"],
  admin_remove_admin: ["ถูกถอนสิทธิ์แอดมิน", "warn"],
  admin_reveal: ["แอดมินเปิดดูอีเมล/เบอร์โทร", "plain"],
};

/** One line of the story: what happened (title) and the facts under it (detail). */
export function describe(e: Event): { title: string; detail: string; tone: Tone } {
  const money = e.amount_satang === null ? "" : baht.format(e.amount_satang / 100);
  switch (e.kind) {
    case "signup":
      return { title: "สมัครสมาชิก", detail: "", tone: "blue" };
    case "order_buy":
    case "order_sell":
      return {
        title: `${e.kind === "order_buy" ? "สั่งซื้อ" : "ขาย"}: ${e.label ?? "-"}`,
        detail: [e.status, money].filter(Boolean).join(" · "),
        tone: e.status === "DISPUTED" ? "warn" : "plain",
      };
    case "report_made":
    case "report_received":
      return {
        title: e.kind === "report_made" ? "แจ้งรายงาน" : "ถูกรายงาน",
        detail: [e.label, e.status].filter(Boolean).join(" · "),
        tone: e.kind === "report_received" && e.status === "OPEN" ? "warn" : "plain",
      };
  }
  const [title, tone] = ADMIN[e.kind] ?? [e.kind, "plain"];
  return { title, detail: e.label ? `โดย ${e.label}` : "", tone };
}
