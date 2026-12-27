import { Rss } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { UPDATES, updateId, type Update } from "@/lib/updates";
import { LineHouse } from "../house/line-house";
import { SiteFooter } from "../sections";
import { PageBar } from "../wordmark";
import "../house/house.css";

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

const day = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });

export default function UpdatesPage() {
  const days = new Map<string, Update[]>();
  for (const u of UPDATES) days.set(u.date, [...(days.get(u.date) ?? []), u]);

  return (
    <>
      <PageBar here="Updates">
        <a
          href="/updates/rss.xml"
          className="flex min-h-11 items-center gap-2 font-medium hover:underline"
        >
          <Rss aria-hidden strokeWidth={1.5} className="size-4" /> RSS
        </a>
      </PageBar>
      <main className="grid gap-x-16 px-5 pb-24 landscape:px-[max(4%,calc(50%-50rem))] lg:grid-cols-[38fr_62fr]">
        <header className="self-start pb-10 pt-12 lg:sticky lg:top-0 lg:py-20">
          <h1 className="text-4xl font-semibold leading-[1.24] tracking-[-0.01em] lg:text-5xl">
            มีอะไรใหม่
            <span className="block">บนเว็บนี้</span>
          </h1>
          <p className="mt-4 max-w-104 text-[1.0625rem] leading-[1.7] text-muted-foreground">
            งานที่เพิ่งขึ้นเว็บ ล่าสุดก่อน ทุกข้อมีลิงก์ไปดูของจริง ติดตามได้ด้วย RSS
          </p>
          {/* the lamp is on where the work is done */}
          <div className="mt-8 hidden h-22 lg:block">
            <LineHouse lit="crocbyte" />
          </div>
        </header>

        <ol className="lg:pt-14">
          {[...days].map(([date, list]) => (
            <li
              key={date}
              className="grid gap-3 border-t py-8 sm:grid-cols-[10rem_1fr] sm:gap-8 lg:first:border-t-0 lg:first:pt-6"
            >
              <h2 className="text-sm font-medium leading-7 text-muted-foreground">
                <time dateTime={date}>{day.format(new Date(`${date}T12:00:00+07:00`))}</time>
              </h2>
              <ul className="flex max-w-152 flex-col gap-8">
                {list.map((u) => (
                  <li key={u.title} id={updateId(u)} className="scroll-mt-24">
                    <h3 className="text-lg font-semibold leading-7">{u.title}</h3>
                    <p className="mt-1 leading-7 text-muted-foreground">{u.text}</p>
                    <p className="mt-2 flex flex-wrap gap-4 text-sm">
                      {u.href && (
                        <Link href={u.href} className="cw-blue font-medium">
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
