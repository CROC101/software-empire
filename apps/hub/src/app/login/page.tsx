import { safeNext } from "@/lib/apps";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { resetPath } from "@/lib/reset";
import { getClaims } from "@/lib/supabase/server";
import { Door } from "./door";
import { AuthPanel } from "./login-form";
import { readReset } from "./read-reset";
import { ForgotForm, NewPasswordForm, ResetDone } from "./reset-password";

export async function generateMetadata({ searchParams }: PageProps<"/login">): Promise<Metadata> {
  return { title: (await searchParams).mode === "forgot" ? "ตั้งรหัสผ่านใหม่" : "เข้าสู่ระบบ" };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNext(params.next);
  // forgot password also serves signed-in people, who come from /profile
  const reset = params.mode === "forgot" ? await readReset() : undefined;
  if (reset?.step === "mfa") redirect(`/mfa?next=${encodeURIComponent(resetPath(next))}`);
  if (!reset && (await getClaims())) redirect(next);

  return (
    <Door>
      {reset?.email && params.done ? (
        <ResetDone next={next} />
      ) : reset?.step === "password" ? (
        // key: what was typed for one account must not stay in the form of another
        <NewPasswordForm key={reset.email} next={next} email={reset.email} />
      ) : reset ? (
        <ForgotForm next={next} email={reset.email} expired={params.error === "expired"} />
      ) : (
        <AuthPanel
          next={next}
          mode={params.mode === "signup" ? "signup" : "signin"}
          alert={
            params.error === "callback"
              ? "เข้าสู่ระบบไม่สำเร็จ หรือลิงก์ยืนยันหมดอายุ ลองอีกครั้ง"
              : undefined
          }
        />
      )}
    </Door>
  );
}
