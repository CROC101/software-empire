import type { Metadata } from "next";
import type { ReactNode } from "react";
import { OWNER, SITE_URL } from "@/lib/seo";
import { getSettings } from "@/lib/site";
import { subsystems } from "@/lib/subsystems";
import { CookieNotice } from "./cookie-notice";
import { Sky } from "./sky";
import "./globals.css";

const TITLE = "crocwork studio · รับทำเว็บไซต์ เว็บแอป UX/UI และกราฟิก";
const DESCRIPTION = `พอร์ตโฟลิโอของ Sarawut Phusee ฟรีแลนซ์สาย Web: รับทำเว็บไซต์ เว็บแอป ระบบหลังบ้าน ออกแบบ UX/UI กราฟิก และเขียนโปรแกรมตามโจทย์ ดู ${String(subsystems.length)} ระบบที่ทำเองคนเดียวได้จริง`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s · crocwork studio" },
  description: DESCRIPTION,
  applicationName: "crocwork studio",
  authors: [{ name: OWNER.name, url: `${SITE_URL}/crocbyte` }],
  creator: OWNER.name,
  keywords: [
    "รับทำเว็บไซต์",
    "ฟรีแลนซ์ทำเว็บ",
    "รับทำเว็บแอป",
    "ออกแบบ UX/UI",
    "รับออกแบบกราฟิก",
    "Next.js",
    "Supabase",
    "พอร์ตโฟลิโอ",
    "ฝึกงาน",
    OWNER.name,
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: "/",
    siteName: "crocwork studio",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "หน้าแรกของ crocwork studio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og.jpg"],
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // the admins' banner (hub /admin/system); cached until they save
  const { announcement } = await getSettings();
  return (
    // theme-boot.js sets the shared theme class before paint, so React sees a different class
    // data-scroll-behavior: Next turns smooth scrolling off during route changes, on in-page anchors
    <html lang="th" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- must run before first paint */}
        <script src="/theme-boot.js" />
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- the first-visit intro, decided before paint */}
        <script src="/intro-boot.js" />
        {/* body text font: fetched with the HTML instead of after the CSS */}
        <link
          rel="preload"
          href="/fonts/NotoSansThai-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-dvh">
        {announcement && (
          <p
            role="note"
            className="whitespace-pre-line bg-foreground px-4 py-2 text-center text-sm font-semibold text-background"
          >
            {announcement}
          </p>
        )}
        {children}
        <Sky />
        <CookieNotice cookieDomain={process.env.NEXT_PUBLIC_COOKIE_DOMAIN} />
      </body>
    </html>
  );
}
