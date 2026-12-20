import { SubsystemLogo } from "@empire/ui";
import Image from "next/image";
import Link from "next/link";
import { appUrl } from "@/lib/apps";
import { subsystems } from "@/lib/subsystems";
import { FAQ } from "@/lib/faq";
import { getContent, HUB_HOME, HUB_SUBSYSTEMS } from "@/lib/cms";
import { jsonLd, siteJsonLd } from "@/lib/seo";
import { WORK } from "@/lib/work";
import { MobileMenu } from "./mobile-menu";
import { contactEmail, contacts } from "@empire/core/subsystems";
import { PGTAP_TESTS } from "@/lib/facts";
import { ContactForm } from "./contact-form";

// Light marketplace look (clean white, rounded cards, one blue accent); no WebGL or canvas on this page.

const NAV = [
  { href: "#subsystems", label: "ผลงาน" },
  { href: "#services", label: "รับทำอะไร" },
  { href: "#how", label: "ทำงานยังไง" },
  { href: "#faq", label: "คำถาม" },
  { href: "#contact", label: "ติดต่อ" },
];

const SERVICES = [
  ["เว็บไซต์ธุรกิจ", "หน้าเว็บเร็ว อ่านง่ายบนมือถือ แก้ข้อความเองได้จากหลังบ้าน"],
  ["เว็บแอปและระบบหลังบ้าน", "ล็อกอิน สิทธิ์ผู้ใช้ ฐานข้อมูล และแดชบอร์ดที่ใช้งานได้จริง"],
  ["ออกแบบ UX/UI", "วางหน้าจอให้คนใช้เข้าใจตั้งแต่ครั้งแรก ก่อนเขียนโค้ดสักบรรทัด"],
  ["กราฟิกและสื่อ", "โปสเตอร์ อินโฟกราฟิก สไลด์ ในโทนเดียวกับแบรนด์"],
] as const;

const STEPS = [
  ["คุยโจทย์", "บอกสิ่งที่อยากได้ ผมสรุปขอบเขตและราคาเป็นก้อนเดียว"],
  ["ลองของจริงเร็ว", "สัปดาห์แรกได้ลิงก์ให้กดลอง ไม่ต้องรอจนเสร็จ"],
  ["ปรับจนพอใจ", "ทุกการแก้ผ่านการเทสต์อัตโนมัติก่อนขึ้นเว็บ"],
  ["ส่งมอบ", "โค้ดอยู่ใน repo ของคุณตั้งแต่วันแรก"],
] as const;

const card =
  "rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_6%,transparent)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_color-mix(in_oklab,var(--foreground)_8%,transparent)]";

function Heading({ id, title, text }: { id: string; title: string; text?: string }) {
  return (
    <div className="mb-8 max-w-2xl">
      <h2 id={`${id}-title`} className="font-heading text-2xl font-extrabold sm:text-3xl">
        {title}
      </h2>
      {text && <p className="mt-2 text-muted-foreground">{text}</p>}
    </div>
  );
}

export default async function HomePage() {
  // built once at deploy and served as a file (Workers Free CPU limit), so no cookies here
  const cta = { href: "/login?next=/dashboard", label: "เข้าสู่ระบบ" };
  const [home, cards] = await Promise.all([getContent(HUB_HOME), getContent(HUB_SUBSYSTEMS)]);
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? contactEmail;
  const open = subsystems.filter((x) => appUrl(x.slug)).length;

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--background)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(siteJsonLd()) }}
      />
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            prefetch={false}
            className="flex items-center gap-2.5 font-heading text-lg font-extrabold"
          >
            <Image
              src="/crocwork-logo.webp"
              alt=""
              width={28}
              height={32}
              priority
              style={{ width: "auto" }}
              className="h-8 w-auto"
            />
            crocwork.studio
          </Link>
          <nav
            aria-label="หลัก"
            className="hidden items-center gap-6 text-sm font-semibold lg:flex"
          >
            {NAV.map((x) => (
              <a
                key={x.href}
                href={x.href}
                className="text-muted-foreground transition-colors hover:text-[var(--foreground)]"
              >
                {x.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href={cta.href}
              className="hidden rounded-full bg-[var(--em-blue-600)] px-5 py-2.5 text-sm font-bold text-[var(--em-ink-0)] transition-colors hover:bg-[var(--em-blue-700)] sm:inline-flex"
            >
              {cta.label}
            </Link>
            <MobileMenu items={NAV} cta={cta} />
          </div>
        </div>
      </header>

      <main id="top">
        <section className="bg-[color-mix(in_oklab,var(--em-blue-500)_7%,var(--background))]">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-24">
            <div>
              <h1 className="font-heading text-4xl leading-tight font-extrabold sm:text-5xl">
                {home.text("hero.line1")}{" "}
                <span className="text-[var(--em-blue-600)]">
                  {home.text("hero.line2")} {home.text("hero.last")}
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-lg text-muted-foreground">
                {home.text("hero.promise")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#subsystems"
                  className="rounded-full bg-[var(--em-blue-600)] px-6 py-3 font-bold text-[var(--em-ink-0)] transition-colors hover:bg-[var(--em-blue-700)]"
                >
                  {home.text("hero.cta")}
                </a>
                <a
                  href="#contact"
                  className="rounded-full border border-[var(--border)] bg-[var(--card)] px-6 py-3 font-bold transition-colors hover:border-[var(--em-blue-500)]"
                >
                  คุยงานกับผม
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-2 text-sm">
                {SERVICES.map(([t]) => (
                  <li
                    key={t}
                    className="rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-muted-foreground"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className={`${card} grid grid-cols-3 gap-4 p-6 hover:translate-y-0`}>
              <p className="col-span-3 text-sm text-muted-foreground">
                เปิดใช้แล้ว {open} จาก {subsystems.length} ระบบ, {PGTAP_TESTS} เทสต์ฐานข้อมูล
              </p>
              {subsystems.slice(0, 6).map((s) => (
                <div key={s.slug} className="grid justify-items-center gap-2 text-center">
                  <span className="size-14 overflow-hidden rounded-xl">
                    <SubsystemLogo base={`/logos/${s.slug}`} className="size-full" />
                  </span>
                  <span className="text-xs font-semibold">{s.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="subsystems" aria-labelledby="subsystems-title" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <Heading
              id="subsystems"
              title="ผลงานที่กดเข้าไปลองได้จริง"
              text="ทุกระบบทำคนเดียว ใช้ล็อกอินเดียวกัน"
            />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {subsystems.map((s) => {
                const live = Boolean(appUrl(s.slug));
                return (
                  <li key={s.slug}>
                    <Link
                      href={`/go/${s.slug}`}
                      prefetch={false}
                      className={`${card} flex h-full flex-col gap-3 p-5 focus-visible:outline-2 focus-visible:outline-[var(--em-blue-500)]`}
                    >
                      <span className="size-12 overflow-hidden rounded-xl">
                        <SubsystemLogo base={`/logos/${s.slug}`} className="size-full" />
                      </span>
                      <span className="font-heading font-bold">{s.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {cards.text(`${s.slug}.summary`)}
                      </span>
                      <span
                        className={`mt-auto w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${live ? "bg-[color-mix(in_oklab,var(--em-blue-500)_12%,transparent)] text-[var(--em-blue-700)] dark:text-[var(--em-blue-300)]" : "bg-[var(--muted)] text-muted-foreground"}`}
                      >
                        {live ? "เปิดใช้แล้ว" : "เร็ว ๆ นี้"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {WORK.length > 0 && (
          <section aria-labelledby="work-title" className="bg-[var(--muted)]/40">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
              <Heading id="work" title="เรื่องเบื้องหลังแต่ละงาน" />
              <ul className="grid gap-4 md:grid-cols-3">
                {WORK.map((w) => (
                  <li key={w.slug}>
                    <Link
                      href={`/work/${w.slug}`}
                      prefetch={false}
                      className={`${card} block h-full p-5`}
                    >
                      <span className="text-xs font-semibold text-[var(--em-blue-600)]">
                        {w.tag}
                      </span>
                      <span className="mt-1 block font-heading font-bold">{w.title}</span>
                      <span className="mt-2 block text-sm text-muted-foreground">{w.pitch}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section id="services" aria-labelledby="services-title" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <Heading
              id="services"
              title="รับทำอะไรบ้าง"
              text="คิดราคาเป็นก้อนตามขอบเขต ไม่คิดรายชั่วโมง"
            />
            <ul className="grid gap-4 sm:grid-cols-2">
              {SERVICES.map(([t, d]) => (
                <li key={t} className={`${card} p-6`}>
                  <h3 className="font-heading text-lg font-bold">{t}</h3>
                  <p className="mt-1 text-muted-foreground">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" aria-labelledby="how-title" className="scroll-mt-20 bg-[var(--muted)]/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <Heading id="how" title="ทำงานยังไง" />
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([t, d], i) => (
                <li key={t} className={`${card} p-5`}>
                  <span className="grid size-9 place-items-center rounded-full bg-[var(--em-blue-600)] font-bold text-[var(--em-ink-0)]">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 font-heading font-bold">{t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
            <Heading id="faq" title="คำถามที่พบบ่อย" />
            <div className="grid gap-3">
              {FAQ.map(([q, a]) => (
                <details key={q} className={`${card} group p-5 hover:translate-y-0`}>
                  <summary className="cursor-pointer list-none font-bold">{q}</summary>
                  <p className="mt-2 text-muted-foreground">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section
          id="contact"
          aria-labelledby="contact-title"
          className="scroll-mt-20 bg-[color-mix(in_oklab,var(--em-blue-500)_7%,var(--background))]"
        >
          <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
            <Heading
              id="contact"
              title="ยังไม่มีสเปก ก็ทักมาได้"
              text="เล่าคร่าว ๆ ว่าอยากได้อะไร ใช้เมื่อไร ผมตอบภายใน 1 วันทำการ"
            />
          </div>
          <ContactForm />
        </section>
      </main>
      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span>crocwork.studio, Chiang Mai</span>
          <ul className="flex flex-wrap gap-4">
            <li>
              <a className="hover:text-[var(--foreground)]" href={`mailto:${email}`}>
                {email}
              </a>
            </li>
            {contacts
              .filter((c) => c.href.startsWith("https:"))
              .map((c) => (
                <li key={c.href}>
                  <a className="hover:text-[var(--foreground)]" href={c.href} rel="noreferrer">
                    {c.label}
                  </a>
                </li>
              ))}
            <li>
              <a
                className="hover:text-[var(--foreground)]"
                href="https://github.com/CROC101/software-empire"
                rel="noreferrer"
              >
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
