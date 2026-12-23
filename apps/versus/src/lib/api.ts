import { z } from "zod";
import { loadSupabase } from "./session";
import { scanSchema, type Scan } from "./scan";

const sharedSchema = z.object({
  id: z.uuid(),
  label: z.string(),
  scan: scanSchema,
  updated_at: z.string(),
  online: z.boolean(),
  mine: z.boolean(),
});
export type SharedPc = z.infer<typeof sharedSchema>;

/** Setups people share right now: own first, then online. A row this version cannot read is left out. */
export async function fetchShared(): Promise<SharedPc[]> {
  const supabase = await loadSupabase();
  const { data, error } = await supabase.schema("versus").rpc("shared_pcs");
  if (error) throw new Error(error.message);
  return data.flatMap((row) => {
    const read = sharedSchema.safeParse(row);
    return read.success ? [read.data] : [];
  });
}

export async function sharePc(userId: string, label: string, scan: Scan) {
  const supabase = await loadSupabase();
  const { error } = await supabase
    .schema("versus")
    .from("pcs")
    .upsert({ user_id: userId, label, scan }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}

export async function stopSharing(userId: string) {
  const supabase = await loadSupabase();
  const { error } = await supabase.schema("versus").from("pcs").delete().eq("user_id", userId);
  if (error) throw new Error(error.message);
}
