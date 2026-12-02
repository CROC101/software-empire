"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { github, REPO } from "../alerts";

export type RetryState = { ok: boolean; message: string } | null;

const runId = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

const REFUSED: Record<number, string> = {
  401: "GITHUB_ACTIONS_TOKEN หมดอายุหรือผิด",
  403: "token ยังไม่มีสิทธิ์ Actions: Read and write",
  404: "ไม่พบงานนี้ หรือ token มองไม่เห็น repo",
  409: "รอบนี้กำลังรันอยู่แล้ว",
};

/**
 * Asks GitHub to act on this repo's Actions for an admin with 2FA (cms.is_admin checks aal2).
 * Returns why it was refused, or null when GitHub answered `expect`. GitHub records who did it.
 */
async function act(path: string, expect: number, body?: unknown): Promise<RetryState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const { data: admin } = claims ? await supabase.schema("cms").rpc("is_admin") : { data: false };
  if (admin !== true) return { ok: false, message: "เฉพาะแอดมินที่ผ่าน 2FA" };
  const token = process.env.GITHUB_ACTIONS_TOKEN;
  if (!token) return { ok: false, message: "ยังไม่ได้ตั้ง GITHUB_ACTIONS_TOKEN ทำใน GitHub แทน" };
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/actions/${path}`, {
      method: "POST",
      headers: github(token),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === expect) return null;
    return { ok: false, message: REFUSED[res.status] ?? `GitHub ตอบ HTTP ${String(res.status)}` };
  } catch {
    return { ok: false, message: "ติดต่อ GitHub ไม่ได้ ลองอีกครั้ง" };
  }
}

/** Re-runs only the failed jobs of one run (the button posts run=<id>). */
export async function retry(_: RetryState, form: FormData): Promise<RetryState> {
  const id = runId.safeParse(form.get("run"));
  if (!id.success) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };
  const refused = await act(`runs/${String(id.data)}/rerun-failed-jobs`, 201);
  if (refused) return refused;
  revalidatePath("/admin/jobs");
  return { ok: true, message: "สั่งรันใหม่แล้ว ผลจะขึ้นในอีกไม่กี่นาที" };
}

/** Starts backup.yml now on main (it has workflow_dispatch). */
export async function backupNow(_: RetryState): Promise<RetryState> {
  const refused = await act("workflows/backup.yml/dispatches", 204, { ref: "main" });
  return refused ?? { ok: true, message: "เริ่มสำรองแล้ว ไฟล์ใหม่จะขึ้นในราว 5 นาที รีเฟรชดูได้" };
}
