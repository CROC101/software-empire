import { BrandMark, Button } from "@empire/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { resetPath } from "@/lib/reset";
import { createClient } from "@/lib/supabase/server";
import { AccountMenu } from "../account-menu";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "โปรไฟล์ของฉัน",
  robots: { index: false, follow: false },
};

const when = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

// what a row is about on the left, what can be done there on the right
const ROW =
  "grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-4 border-t py-8 sm:grid-cols-[18rem_minmax(0,1fr)]";
const H2 = "font-semibold leading-6";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login?next=/profile");
  const meta = data.claims.user_metadata as { name?: unknown } | undefined;
  const [{ data: profile }, { data: visits }] = await Promise.all([
    supabase.schema("hub").from("profiles").select("display_name, bio").maybeSingle(),
    supabase
      .schema("hub")
      .from("visits")
      .select("id, app, path, at")
      .order("at", { ascending: false })
      .limit(10),
  ]);

  return (
    <div className="min-h-dvh">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-heading text-lg font-semibold"
          >
            <BrandMark className="text-background" />
            <span>Software Empire</span>
          </Link>
          <AccountMenu />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-6 sm:pt-12">
        <Link
          href="/dashboard"
          className="inline-flex min-h-9 items-center text-sm text-muted-foreground hover:text-foreground"
        >
          ← แดชบอร์ด
        </Link>
        <h1 className="mt-2 text-3xl font-semibold leading-[1.24] tracking-[-0.01em] sm:text-4xl">
          โปรไฟล์ของฉัน
        </h1>
        <p className="mt-2 pb-10 text-muted-foreground">
          ชื่อนี้ขึ้นในทุกแอปของ crocwork · บัญชี{" "}
          <span className="font-medium text-foreground [overflow-wrap:anywhere]">
            {data.claims.email}
          </span>
        </p>
        <section className="border-t py-8">
          <ProfileForm
            name={profile?.display_name ?? (typeof meta?.name === "string" ? meta.name : "")}
            bio={profile?.bio ?? ""}
          />
        </section>
        <section className={ROW}>
          <div>
            <h2 className={H2}>รหัสผ่าน</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              ระบบส่งรหัส OTP ไปที่อีเมลของคุณก่อน แล้วให้ตั้งรหัสผ่านใหม่
            </p>
          </div>
          <Button asChild variant="outline" className="h-11 justify-self-start">
            <Link href={resetPath("/profile")}>เปลี่ยนรหัสผ่าน</Link>
          </Button>
        </section>
        <section className={ROW}>
          <h2 className={H2}>หน้าที่เปิดล่าสุด</h2>
          {visits && visits.length > 0 ? (
            <ul className="divide-y text-sm">
              {visits.map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3 first:pt-0"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{v.app}</span> {v.path}
                  </span>
                  <time dateTime={v.at} className="tabular-nums text-muted-foreground">
                    {when.format(new Date(v.at))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">ยังไม่มี</p>
          )}
        </section>
      </main>
    </div>
  );
}
