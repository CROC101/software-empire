"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const input = z.object({
  id: z.coerce.number().int().positive(),
  intent: z.enum(["read", "unread", "delete"]),
});

/** Server actions are public POST endpoints: hub.admin_*_contact check admin + TOTP themselves. */
export async function updateMessage(form: FormData): Promise<void> {
  const parsed = input.safeParse({ id: form.get("id"), intent: form.get("intent") });
  if (!parsed.success) return;
  const { id, intent } = parsed.data;
  const hub = (await createClient()).schema("hub");
  if (intent === "delete") await hub.rpc("admin_delete_contact", { p_id: id });
  else await hub.rpc("admin_mark_contact", { p_id: id, p_read: intent === "read" });
  revalidatePath("/admin/inbox");
}
