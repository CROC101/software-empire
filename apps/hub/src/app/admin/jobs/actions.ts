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
  404: "ไม่พบรอบนี้ หรือ token มองไม่เห็น repo",
  409: "รอบนี้กำลังรันอยู่แล้ว",
};

/**
 * A public POST endpoint: admins with 2FA only (cms.is_admin checks aal2), and it can only ask
 * GitHub to re-run the failed jobs of one run of this repo. GitHub records who re-ran it.
 */
export async function retry(_: RetryState, form: FormData): Promise<RetryState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const { data: admin } = claims ? await supabase.schema("cms").rpc("is_admin") : { data: false };
  if (admin !== true) return { ok: false, message: "เฉพาะแอดมินที่ผ่าน 2FA" };
  const id = runId.safeParse(form.get("run"));
  if (!id.success) return { ok: false, message: "ข้อมูลไม่ถูกต้อง" };
  const token = process.env.GITHUB_ACTIONS_TOKEN;
  if (!token)
    return { ok: false, message: "ยังไม่ได้ตั้ง GITHUB_ACTIONS_TOKEN กดรันใหม่ใน GitHub แทน" };
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/actions/runs/${String(id.data)}/rerun-failed-jobs`,
      { method: "POST", headers: github(token), signal: AbortSignal.timeout(10_000) },
    );
    if (res.status !== 201)
      return { ok: false, message: REFUSED[res.status] ?? `GitHub ตอบ HTTP ${String(res.status)}` };
    revalidatePath("/admin/jobs");
    return { ok: true, message: "สั่งรันใหม่แล้ว ผลจะขึ้นในอีกไม่กี่นาที" };
  } catch {
    return { ok: false, message: "ติดต่อ GitHub ไม่ได้ ลองอีกครั้ง" };
  }
}
