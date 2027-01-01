import { BrandMark, Button, HubSwitcher } from "@empire/ui";
import { subsystems } from "@empire/core/subsystems";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { currentUserId, db } from "@/lib/db";
import { env, hubUrl, signInUrl } from "@/lib/env";
import { CommerceCroc, HubKit } from "./hub-kit";
import "./globals.css";

const DESCRIPTION =
  "ตลาดงานฟรีแลนซ์ของ crocwork: จ้างแล้วโอนตรงเข้าพร้อมเพย์ของผู้ขาย ระบบไม่ถือเงินใคร";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "crocwork Commerce", template: "%s · crocwork Commerce" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: "crocwork Commerce",
    title: "crocwork Commerce",
    description: DESCRIPTION,
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const me = await currentUserId();
  const profile = me
    ? await (await db()).from("profiles").select("display_name").eq("user_id", me).maybeSingle()
    : null;

  return (
    // theme-boot.js sets the shared theme class before paint, so React sees a different class
    <html lang="th" suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- must run before first paint */}
        <script src="/theme-boot.js" />
      </head>
      <body className="min-h-dvh font-sans">
        <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
            <HubSwitcher
              hubUrl={hubUrl}
              apps={subsystems}
              current="commerce"
              cookieDomain={process.env.NEXT_PUBLIC_COOKIE_DOMAIN}
              iconOnly
              className="size-9 justify-center rounded-md hover:bg-muted"
            />
            <Link
              href="/"
              className="flex items-center gap-2 font-heading font-bold tracking-tight"
            >
              <BrandMark className="size-8" />
              <span className="hidden sm:inline">crocwork Commerce</span>
            </Link>
            <div className="flex flex-1 items-center gap-1 text-sm">
              <Link
                href="/services"
                data-guide="services"
                className="whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3"
              >
                บริการ
              </Link>
              {me && (
                <>
                  <Link
                    href="/orders"
                    className="whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3"
                  >
                    คำสั่งซื้อ
                  </Link>
                  <Link
                    href="/sell"
                    className="whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3"
                  >
                    ขายงาน
                  </Link>
                </>
              )}
            </div>
            <HubKit hubUrl={hubUrl} />
            {me ? (
              <span className="hidden rounded-full border bg-card px-3 py-1.5 text-sm sm:inline">
                {profile?.data?.display_name ?? "บัญชีของฉัน"}
              </span>
            ) : (
              <Button asChild size="sm" variant="aurora">
                <a href={signInUrl("/")}>เข้าสู่ระบบ</a>
              </Button>
            )}
          </nav>
        </header>
        {children}
        <footer className="mx-auto max-w-6xl px-4 pt-10 pb-28 text-sm text-muted-foreground sm:px-6">
          ผู้ซื้อโอนเงินตรงเข้าพร้อมเพย์ของผู้ขายแต่ละคน ระบบนี้ไม่รับ ไม่ถือ และไม่โอนเงินของใคร
        </footer>
        <CommerceCroc hubUrl={hubUrl} />
      </body>
    </html>
  );
}
