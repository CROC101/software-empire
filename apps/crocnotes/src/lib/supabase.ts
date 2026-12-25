import { tr } from "./lang";
import { createBrowserSupabase, parseSupabaseEnv } from "@empire/core/supabase";
import { useEffect, useState } from "react";
import { env } from "./env";

/** null on a machine without the Supabase settings: everything but signing in still works. */
export const supabase = import.meta.env.VITE_SUPABASE_URL
  ? createBrowserSupabase(
      parseSupabaseEnv({
        url: import.meta.env.VITE_SUPABASE_URL as string | undefined,
        publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined,
        siteUrl: env.siteUrl,
        cookieDomain: import.meta.env.VITE_COOKIE_DOMAIN,
      }),
    )
  : null;

export type User = { id: string; email: string; name: string; picture: string };

/** Who is signed in, for the screen only; nothing here grants access to anything. */
export function useUser(): User | null {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const meta = session?.user.user_metadata;
      setUser(
        session
          ? {
              id: session.user.id,
              email: session.user.email ?? "",
              name: String(
                meta?.["full_name"] ?? session.user.email ?? tr("บัญชีของฉัน", "My account"),
              ),
              picture: String(meta?.["avatar_url"] ?? ""),
            }
          : null,
      );
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);
  return user;
}

/** What Google or Supabase sent back when signing in did not work, as words for the screen. */
export function signInError(url: URL): string {
  const read = (key: string) =>
    url.searchParams.get(key) ?? new URLSearchParams(url.hash.slice(1)).get(key);
  const error = read("error");
  if (!error) return "";
  return error === "access_denied"
    ? tr("ยกเลิกการเข้าสู่ระบบแล้ว", "Sign-in cancelled")
    : tr("เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง", "Sign-in failed. Please try again");
}
