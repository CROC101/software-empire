import { z } from "zod";

type FlagsClient = {
  schema: (name: "hub") => {
    rpc: (fn: "my_flags") => PromiseLike<{ data: unknown; error: unknown }>;
  };
};

const keys = z.array(z.string());

/**
 * The feature flags switched on for this session (hub.my_flags: off → admins → testers → on).
 * One call per page. Any failure means no flags, so flagged code stays dark rather than leaking.
 */
export async function readFlags(supabase: FlagsClient): Promise<ReadonlySet<string>> {
  const { data, error } = await supabase.schema("hub").rpc("my_flags");
  const parsed = keys.safeParse(data);
  return new Set(!error && parsed.success ? parsed.data : []);
}
