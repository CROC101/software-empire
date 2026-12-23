import { Rss } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { UPDATES, updateId, type Update } from "@/lib/updates";
import { SiteFooter } from "../sections";

export const metadata: Metadata = {
  title: "มีอะไรใหม่",
  description: "งานที่เพิ่งขึ้นเว็บ crocwork studio ล่าสุดก่อน พร้อมลิงก์ไปดูของจริง",
  alternates: {
    canonical: "/updates",
    types: { "application/rss+xml": [{ url: "/updates/rss.xml", title: "มีอะไรใหม่" }] },
  },
  // openGraph and twitter replace the layout's whole object, so the image is named again
  openGraph: {
    type: "website",
    url: "/updates",
    title: "มีอะไรใหม่ · crocwork studio",
    images: ["/og.jpg"],
  },
  twitter: { card: "summary_large_image", title: "มีอะไรใหม่ · crocwork studio" },
};

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";
const day = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });

export default function UpdatesPage() {
  const days = new Map<string, Update[]>();
  for (const u of UPDATES) days.set(u.date, [...(days.get(u.date) ?? []), u]);

  return (
    <>
      <main className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
        <nav className="flex items-center justify-between gap-4 py-5 text-sm">
          <Link href="/" className="flex items-center gap-2.5 font-heading font-bold">
            <Image
              src="/crocwork-logo-sm.webp"
              alt=""
              width={28}
              height={32}
              className="h-8 w-auto"
            />
            crocwork.studio
          </Link>
          <a
            href="/updates/rss.xml"
            className="flex min-h-11 items-center gap-1.5 font-semibold hover:underline"
          >
            <Rss aria-hidden className="size-4" /> RSS
          </a>
        </nav>

        <header className="flex flex-col gap-4 border-b pb-12 pt-8">
          <p className={`${EYEBROW} cw-blue`}>Updates</p>
          <h1 className="pk-depth text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">
            มีอะไรใหม่
            <span className="block cw-blue">บนเว็บนี้</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            งานที่เพิ่งขึ้นเว็บ ล่าสุดก่อน ทุกข้อมีลิงก์ไปดูของจริง ติดตามได้ด้วย RSS
          </p>
        </header>

        <ol className="flex flex-col">
          {[...days].map(([date, list]) => (
            <li key={date} className="grid gap-3 border-b py-8 sm:grid-cols-[10rem_1fr] sm:gap-8">
              <h2 className="text-sm font-bold text-muted-foreground">
                <time dateTime={date}>{day.format(new Date(`${date}T12:00:00+07:00`))}</time>
              </h2>
              <ul className="flex flex-col gap-6">
                {list.map((u) => (
                  <li key={u.title} id={updateId(u)} className="flex scroll-mt-24 flex-col gap-1.5">
                    <h3 className="text-lg font-bold leading-snug">{u.title}</h3>
                    <p className="text-muted-foreground">{u.text}</p>
                    <p className="flex flex-wrap gap-4 text-sm">
                      {u.href && (
                        <Link href={u.href} className="font-bold cw-blue hover:underline">
                          ดูบนเว็บ →
                        </Link>
                      )}
                      {u.pr && (
                        <a
                          href={`https://github.com/CROC101/software-empire/pull/${String(u.pr)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-muted-foreground hover:underline"
                        >
                          โค้ด #{u.pr} ↗
                        </a>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </main>
      <SiteFooter />
    </>
  );
}
