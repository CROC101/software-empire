import { safeNext } from "@/lib/apps";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getClaims } from "@/lib/supabase/server";
import { Door } from "../login/door";
import { startMfa } from "./actions";
import { MfaForm } from "./mfa-form";

export const metadata: Metadata = { title: "ยืนยันตัวตน 2 ขั้น", robots: { index: false } };

/** Admins must pass a TOTP code (session aal2) before the CMS or any app before launch. */
export default async function MfaPage({ searchParams }: PageProps<"/mfa">) {
  const next = safeNext((await searchParams).next);
  const claims = await getClaims();
  if (!claims) redirect(`/login?next=${encodeURIComponent(`/mfa?next=${next}`)}`);
  if (claims.aal === "aal2") redirect(next);

  const setup = await startMfa();

  return (
    <Door>
      <h1>ยืนยันตัวตน 2 ขั้น</h1>

      {setup.mode === "error" && (
        <p role="alert" className="mt-2 text-destructive">
          เปิด 2FA ไม่สำเร็จ ลองรีเฟรชหน้านี้ หรือออกจากระบบแล้วเข้าใหม่
        </p>
      )}

      {setup.mode === "enroll" && (
        <div className="flex flex-col gap-4">
          <p className="mt-1 text-muted-foreground">
            บัญชีแอดมินต้องใช้รหัสจากแอป Authenticator (Google Authenticator, 1Password, Authy) สแกน
            QR นี้ครั้งเดียว แล้วกรอกรหัส 6 หลักที่แอปแสดง
          </p>
          {/* Supabase returns the QR as an SVG data URI; next/image cannot optimise it */}
          {/* eslint-disable-next-line @next/next/no-img-element -- inline data URI */}
          <img
            src={setup.qr}
            alt="QR สำหรับเพิ่มบัญชีในแอป Authenticator"
            width={208}
            height={208}
            className="size-48 self-center rounded-xl bg-[var(--em-ink-0)] p-2"
          />
          <details>
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground hover:text-foreground">
              สแกนไม่ได้? ใส่รหัสเอง
            </summary>
            <code className="block break-all rounded-lg bg-muted p-3 font-mono text-sm">
              {setup.secret}
            </code>
          </details>
          <MfaForm factorId={setup.factorId} next={next} />
        </div>
      )}

      {setup.mode === "verify" && (
        <>
          <p>เปิดแอป Authenticator แล้วกรอกรหัสของ crocwork</p>
          <MfaForm factorId={setup.factorId} next={next} />
        </>
      )}
    </Door>
  );
}
