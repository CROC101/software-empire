"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type UserActionState = { ok: boolean; message: string } | null;

const change = z.object({
  target: z.uuid(),
  kind: z.enum(["ban", "unban", "make_admin", "remove_admin", "suspend", "sign_out"]),
  days: z.coerce.number().int().min(1).max(365).default(7),
});

const DONE = {
  ban: "ระงับบัญชีแล้ว",
  unban: "ปลดระงับแล้ว",
  make_admin: "ตั้งเป็นแอดมินแล้ว",
  remove_admin: "ถอดสิทธิ์แอดมินแล้ว",
  suspend: "พักบัญชีแล้ว",
  sign_out: "ออกจากระบบทุกเครื่องแล้ว",
} as const;

/**
 * A server action is a public POST endpoint: the SQL functions check cms.is_admin() themselves
 * (with this person's JWT), refuse changes to your own account, and write the audit log.
 */
export async function changeUser(_: UserActionState, form: FormData): Promise<UserActionState> {
  const parsed = change.safeParse({
    target: form.get("target"),
    kind: form.get("kind"),
    days: form.get("days") ?? undefined,
  });
  if (!parsed.success) return { ok: false, message: "คำขอไม่ถูกต้อง" };
  const { target, kind, days } = parsed.data;
  const hub = (await createClient()).schema("hub");
  const { error } =
    kind === "ban" || kind === "unban"
      ? await hub.rpc("admin_set_banned", { target, banned: kind === "ban" })
      : kind === "suspend"
        ? await hub.rpc("admin_suspend", {
            target,
            until: new Date(Date.now() + days * 86_400_000).toISOString(),
          })
        : kind === "sign_out"
          ? await hub.rpc("admin_sign_out", { target })
          : await hub.rpc("admin_set_admin", { target, make: kind === "make_admin" });
  if (error) {
    const m = error.message;
    const message =
      m.includes("yourself") || m.includes("your own")
        ? "ทำกับบัญชีตัวเองไม่ได้"
        : m.includes("owner")
          ? "เฉพาะเจ้าของเว็บทำได้ และบัญชีเจ้าของเว็บแก้ได้ทาง SQL เท่านั้น"
          : "ทำไม่สำเร็จ ลองใหม่อีกครั้ง";
    return { ok: false, message };
  }
  revalidatePath("/admin/users");
  return { ok: true, message: DONE[kind] };
}

const bulk = z.object({
  targets: z.array(z.uuid()).min(1).max(100),
  kind: z.enum(["ban", "unban", "sign_out"]),
});

/**
 * The same SQL functions as changeUser, once per account (each checks and logs itself). Accounts the
 * SQL refuses (yours, the owner's) are counted as skipped instead of stopping the rest.
 */
export async function changeUsers(_: UserActionState, form: FormData): Promise<UserActionState> {
  const parsed = bulk.safeParse({ targets: form.getAll("targets"), kind: form.get("kind") });
  if (!parsed.success) return { ok: false, message: "เลือกบัญชีก่อน (ครั้งละไม่เกิน 100)" };
  const { targets, kind } = parsed.data;
  const hub = (await createClient()).schema("hub");
  let done = 0;
  for (const target of targets) {
    const { error } =
      kind === "sign_out"
        ? await hub.rpc("admin_sign_out", { target })
        : await hub.rpc("admin_set_banned", { target, banned: kind === "ban" });
    if (!error) done++;
  }
  revalidatePath("/admin/users");
  const skipped = targets.length - done;
  return {
    ok: done > 0,
    message: `${DONE[kind]} ${String(done)} บัญชี${skipped ? ` · ข้าม ${String(skipped)} บัญชีที่ทำไม่ได้` : ""}`,
  };
}

const contact = z.object({ email: z.string().nullable(), phone: z.string().nullable() });

/** The full email and phone of one account. hub.admin_reveal checks admin + TOTP and logs every call. */
export async function revealContact(target: string): Promise<z.infer<typeof contact> | null> {
  if (!z.uuid().safeParse(target).success) return null;
  const hub = (await createClient()).schema("hub");
  const { data, error } = await hub.rpc("admin_reveal", { target });
  const parsed = contact.safeParse(data);
  if (!error) revalidatePath(`/admin/users/${target}`); // the reveal shows on the timeline
  return error || !parsed.success ? null : parsed.data;
}
