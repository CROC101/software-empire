"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { CMS_TAG } from "@/lib/cms";
import { SITE_TAG } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type RestoreState = { ok: boolean; message: string } | null;

const row = z.string().regex(/^(hub|cms):\d{1,18}$/);

const REFUSED: Record<string, string> = {
  "42501": "คืนค่านี้ไม่ได้ ตั้งค่าเว็บคืนได้เฉพาะเจ้าของเว็บ",
  "22023": "คืนค่านี้ไม่ได้ เกิน 30 วันแล้ว หรือเป็นการจัดการผู้ใช้ที่ต้องทำจากหน้าผู้ใช้",
  P0002: "ไม่พบรายการนี้แล้ว",
};

/**
 * A public POST endpoint: hub.admin_restore checks the admin (and the owner for settings) with
 * this person's JWT, and the restore is written to the log like any other edit.
 */
export async function restore(_: RestoreState, form: FormData): Promise<RestoreState> {
  const parsed = row.safeParse(form.get("row"));
  if (!parsed.success) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };
  const [source, id] = parsed.data.split(":") as ["hub" | "cms", string];
  const { error } = await (
    await createClient()
  )
    .schema("hub")
    .rpc("admin_restore", { source, id: Number(id) });
  if (error) {
    return { ok: false, message: REFUSED[error.code] ?? "คืนค่าไม่สำเร็จ ลองใหม่อีกครั้ง" };
  }
  updateTag(source === "cms" ? CMS_TAG : SITE_TAG);
  revalidatePath("/admin/log");
  return { ok: true, message: "คืนค่าเดิมแล้ว" };
}
