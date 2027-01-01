import type { Metadata } from "next";
import Image from "next/image";
import { BrandIcon, Elias, type EliasBook } from "@empire/ui";
import { contactEmail, contacts } from "@empire/core/subsystems";
import { getContent, HUB_CROCBYTE } from "@/lib/cms";
import { STEPS } from "@/lib/steps";
import { WindowMark } from "../house/window-mark";
import { ContactSection, SiteFooter, StudioBadge } from "../sections";
import { PageBar } from "../wordmark";
import { ForCompanies, PAGE, TITLE } from "./for-companies";
import { Journey } from "./journey";
import { Workday } from "./workday";
import "../house/house.css";
import "./crocbyte.css";

export const metadata: Metadata = {
  title: "Sarawut Phusee · CrocByte",
  description:
    "CrocByte: พอร์ตโฟลิโอและช่องทางติดต่อของ Sarawut Phusee ผู้ทำ crocwork คนเดียวทั้งระบบ",
};

// the books are real subsystems: cover art from the template, colours from the palette
const SECTIONS = [
  ["/", "หน้าแรก"],
  ["/#subsystems", "ผลงาน"],
  ["#for-companies", "สำหรับบริษัท"],
  ["#journey", "เส้นทาง"],
  ["#channels", "ติดต่อ"],
] as const;

const COVER = { type: "var(--em-ink-900)" };
const BOOKS: EliasBook[] = [
  {
    label: "Subsystem 1",
    title: "Community",
    coverLines: ["Com-", "mun-", "ity"],
    topics: ["Feed", "Reels", "Chat"],
    art: "sunrise",
    colors: { ...COVER, cover: "var(--em-blue-100)", spine: "var(--em-blue-500)" },
    chapter: "Chapter one",
    chapterTitle: "โซเชียลเต็มรูปแบบ",
    text: "ฟีด รีลส์ สตอรี่ แชตเรียลไทม์ และห้องประชุมเสียง ทุกตารางเปิด RLS พร้อมเทสต์ฐานข้อมูล",
  },
  {
    label: "Subsystem 3",
    title: "Toolboxes",
    coverLines: ["Tool-", "boxes"],
    topics: ["Dev tools", "MCP"],
    art: "lamp",
    colors: { ...COVER, cover: "var(--em-ink-100)", spine: "var(--em-blue-300)" },
    chapter: "Chapter one",
    chapterTitle: "เครื่องมือในเบราว์เซอร์",
    text: "เครื่องมือนักพัฒนาและ MCP Inspector ที่เปิดใช้ได้ทันทีในเบราว์เซอร์ ไม่ต้องติดตั้งอะไรเพิ่ม",
  },
  {
    label: "Subsystem 5",
    title: "Design Registry",
    coverLines: ["De-", "sign", "Regis-", "try"],
    topics: ["Components", "Prompts"],
    art: "path",
    colors: { ...COVER, cover: "var(--em-blue-50)", spine: "var(--em-blue-300)" },
    chapter: "Chapter one",
    chapterTitle: "คลังชิ้นงานพร้อมโค้ด",
    text: "คลัง component และ prompt ของ crocwork ทุกชิ้นที่ผมทำ หยิบโค้ดไปใช้ต่อได้",
  },
  {
    label: "Subsystem 7",
    title: "Stream",
    coverLines: ["Stream"],
    topics: ["Movies", "Music", "Watch party"],
    art: "days",
    colors: { ...COVER, cover: "var(--em-blue-50)", spine: "var(--em-blue-200)" },
    chapter: "Chapter one",
    chapterTitle: "ดูพร้อมเพื่อน",
    text: "หนัง เพลง คลิปสั้น จาก YouTube ทางการ พับจอฟังต่อได้ และเปิดห้องดูพร้อมเพื่อน",
  },
];

/** CrocByte: the owner's own portfolio and every way to reach him, : a day in the workroom, then the author card. */
export default async function CrocbytePage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? contactEmail;
  const cms = await getContent(HUB_CROCBYTE);
  const lines = (path: string) =>
    cms
      .text(path)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  const step = (i: number) => ({ title: STEPS[i]?.[1] ?? "", text: STEPS[i]?.[2] ?? "" });
  const links = SECTIONS.map(([href, label]) => (
    <a key={href} href={href} className="flex min-h-11 items-center hover:underline">
      {label}
    </a>
  ));
  return (
    <main>
      <PageBar here="Portfolio">
        <div className="flex items-center gap-6">
          <nav aria-label="ในหน้านี้" className="hidden items-center gap-6 lg:flex">
            {links}
          </nav>
          <a href={`mailto:${email}`} className="cw-btn h-10 px-4">
            ส่งอีเมล
          </a>
        </div>
      </PageBar>

      <Workday steps={[[step(0), step(1)], [step(2)], [step(3)], [step(4)]]}>
        <h2 className={TITLE}>
          <span className="inline-block">หนึ่งวัน</span>
          <span className="inline-block">ในห้องทำงานของผม</span>
        </h2>
        <p className="mt-5 max-w-104 text-lg leading-[1.7] text-muted-foreground">
          พอร์ตโฟลิโอและช่องทางติดต่อของ Sarawut Phusee ผู้ทำ crocwork คนเดียวทั้งระบบ
        </p>
        <p className="mt-6">
          <WindowMark lit />
          {cms.text("intro.status")} · {cms.text("intro.place")}
        </p>
        <nav aria-label="ในหน้านี้" className="mt-6 flex flex-wrap gap-x-6 text-sm lg:hidden">
          {links}
        </nav>
      </Workday>

      <div className="desk-card border-t">
        <Elias
          splash={{ once: true }}
          name={{ first: "Sarawut", last: "Phusee", fit: { first: 0.56 } }}
          intro={{
            roles: ["Developer", "Designer", "AI Engineer"],
            headline: lines("intro.headline"),
            description: cms.text("intro.description"),
          }}
          portrait={{
            src: "/crocbyte/mascot.webp",
            width: 679,
            height: 720,
            alt: "จระเข้สีน้ำเงินมีหนวดสีน้ำตาลกำลังโบกมือ ตัวแทนของผม",
          }}
          books={BOOKS}
          bookCard={{ href: "/#subsystems", open: "เปิด", close: "ปิดแล้วดูเล่มถัดไป", folio: "1" }}
          letter={{
            eyebrow: "A note to clients",
            greeting: cms.text("letter.greeting"),
            stamp: "Seal & send",
            postmark: "Chiang Mai",
            seal: "S",
            sealing: "ปิดผนึกแล้ว",
            counter: "Note",
            messages: lines("letter.messages"),
          }}
          socialLinks={contacts
            .filter((c) => c.href.startsWith("https:"))
            .map(({ label, href }) => ({ label, href }))}
          motion={{ cursor: { readLabel: "เปิด" } }}
        />
      </div>

      <ForCompanies email={email} />

      <Journey />

      <section
        id="channels"
        aria-labelledby="channels-title"
        className={`grid scroll-mt-4 gap-x-16 gap-y-12 border-t py-20 lg:grid-cols-[62fr_38fr] lg:py-28 ${PAGE}`}
      >
        <div className="relative aspect-[8/5] overflow-hidden rounded-xl lg:col-span-2 lg:aspect-[21/9]">
          <Image
            src="/house/night-crocbyte.webp"
            alt="จระเข้ยังนั่งอยู่ที่โต๊ะทำงานตอนกลางคืน"
            fill
            sizes="92vw"
            className="object-cover object-[50%_72%]"
          />
        </div>
        <div>
          <h2 id="channels-title" className={TITLE}>
            {cms.text("channels.title1")} {cms.text("channels.title2")}
          </h2>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {contacts.map((c) => {
              const href = c.icon === "gmail" ? `mailto:${email}` : c.href;
              return (
                <li key={c.label}>
                  <a
                    href={href}
                    {...(href.startsWith("https:") ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="flex items-center gap-4 rounded-lg border p-4 transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="grid size-6 shrink-0 place-items-center [&_svg]:size-5">
                      <BrandIcon name={c.icon} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{c.label}</span>
                      <span className="truncate text-sm text-muted-foreground">
                        {href.replace(/^(mailto:|https:\/\/(www\.)?)/, "").replace(/\/$/, "")}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        {/* my ID card hangs beside the ways to reach me: tap to flip, drag to swing */}
        <StudioBadge />
      </section>

      <ContactSection />
      <SiteFooter />
    </main>
  );
}
