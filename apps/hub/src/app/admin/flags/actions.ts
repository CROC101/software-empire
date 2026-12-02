"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type FlagState = { ok: boolean; message: string } | null;

const flag = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9_.-]{0,47}$/),
  note: z.string().max(200),
  rollout: z.enum(["off", "admins", "testers", "on"]),
  // one account id or email per line (or comma), hub.admin_set_flag resolves and checks them
  testers: z
    .string()
    .max(5000)
    .transform((s) => s.split(/[\s,]+/).filter(Boolean))
    .pipe(z.array(z.string().max(320)).max(50)),
  intent: z.enum(["save", "delete"]),
});

/** Server actions are public POST endpoints: hub.admin_*_flag check admin + TOTP and log the change. */
export async function saveFlag(_: FlagState, form: FormData): Promise<FlagState> {
  const parsed = flag.safeParse({
    key: form.get("key"),
    note: form.get("note") ?? "",
    rollout: form.get("rollout") ?? "off",
    testers: form.get("testers") ?? "",
    intent: form.get("intent") ?? "save",
  });
  if (!parsed.success)
    return { ok: false, message: "ข้อมูลไม่ถูกต้อง (ชื่อ flag ใช้ a-z 0-9 - _ .)" };
  const { key, note, rollout, testers, intent } = parsed.data;
  const hub = (await createClient()).schema("hub");
  const { error } =
    intent === "delete"
      ? await hub.rpc("admin_delete_flag", { key })
      : await hub.rpc("admin_set_flag", { key, note, rollout, testers });
  if (error)
    return {
      ok: false,
      message: error.message.includes("unknown tester")
        ? "มีผู้ทดสอบที่หาบัญชีไม่เจอ ตรวจอีเมลหรือ ID อีกครั้ง"
        : "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
    };
  revalidatePath("/admin/flags");
  return { ok: true, message: intent === "delete" ? `ลบ ${key} แล้ว` : `บันทึก ${key} แล้ว` };
}
