import "server-only";
import { cookies } from "next/headers";
import { RESET_COOKIE, resetStep } from "@/lib/reset";
import { createClient } from "@/lib/supabase/server";

/** Where this browser stands in "forgot password", from its verified session only. */
export async function readReset() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const factors = data ? (await supabase.auth.mfa.listFactors()).data?.all : undefined;
  const proven = (await cookies()).get(RESET_COOKIE)?.value;
  return { step: resetStep(data?.claims, proven, factors, Date.now()), email: data?.claims.email };
}
