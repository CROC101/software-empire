import type { Metadata } from "next";
import Image from "next/image";
import { BrandIcon } from "@empire/ui";
import { contactEmail, contacts } from "@empire/core/subsystems";
import { getContent, HUB_CROCBYTE } from "@/lib/cms";
import { ContactSection, SiteFooter, StudioBadge } from "../sections";
import { PageBar } from "../wordmark";
import { ForCompanies, PAGE, TITLE } from "./for-companies";
import { chapters, LIGHTS } from "./chapters";
import { Record } from "./record";
import { Story } from "./story";
import "../house/house.css";
import "./crocbyte.css";

export const metadata: Metadata = {
  title: "Sarawut Phusee · CrocByte",
  description:
    "CrocByte: พอร์ตโฟลิโอและช่องทางติดต่อของ Sarawut Phusee ผู้ทำ crocwork คนเดียวทั้งระบบ",
};

const SECTIONS = [
  ["/", "หน้าแรก"],
  ["/#subsystems", "ผลงาน"],
  ["#for-companies", "สำหรับบริษัท"],
  ["#journey", "เส้นทาง"],
  ["#channels", "ติดต่อ"],
] as const;

/** CrocByte: the owner's portfolio. The film tells how the house was built, the rest is for reading. */
export default async function CrocbytePage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? contactEmail;
  const cms = await getContent(HUB_CROCBYTE);
  const lines = (path: string) =>
    cms
      .text(path)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  const links = SECTIONS.map(([href, label]) => (
    <a key={href} href={href} className="flex min-h-11 items-center hover:underline">
      {label}
    </a>
  ));
  return (
    <main>
      <div className="story-bar">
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
        <nav aria-label="ในหน้านี้" className="flex gap-x-6 px-5 pt-1 text-sm sm:hidden">
          {links.slice(2)}
        </nav>
      </div>

      <Story
        chapters={chapters({
          status: cms.text("intro.status"),
          place: cms.text("intro.place"),
          headline: lines("intro.headline"),
          description: cms.text("intro.description"),
        })}
        lights={LIGHTS}
      />

      <Record greeting={cms.text("letter.greeting")} promises={lines("letter.messages")} />

      <ForCompanies email={email} />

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
