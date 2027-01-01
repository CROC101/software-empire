import type { Metadata } from "next";
import { contactEmail, contacts, subsystems } from "@empire/core/subsystems";
import { PGTAP_TESTS } from "@/lib/facts";
import milestones from "@/lib/milestones.json";
import { EDUCATION, HABITS, REPO_URL, SKILL_GROUPS } from "@/lib/profile";
import { OWNER, SITE_URL } from "@/lib/seo";
import { SchoolSeal } from "../school-seal";
import { PrintButton } from "./print-button";

export const metadata: Metadata = {
  title: `ประวัติย่อ · ${OWNER.name}`,
  description: `ประวัติย่อของ ${OWNER.thaiName} (${OWNER.name}) นักศึกษา${OWNER.major} ${OWNER.school} สาย Web developer และ UX/UI`,
  alternates: { canonical: "/crocbyte/resume" },
};

const H = "border-b border-[var(--em-ink-200)] pb-1 text-sm font-black uppercase";

/** One A4 page: the same facts as /crocbyte, laid out for HR and printing. */
export default function ResumePage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? contactEmail;
  const links = contacts.filter((c) => c.href.startsWith("https://"));
  const apps = subsystems.filter((s) => s.slug !== "crocbyte");
  return (
    <main className="cw-resume min-h-dvh bg-[var(--em-ink-100)] px-4 py-8 sm:py-12">
      <div className="mx-auto mb-6 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 print:hidden">
        <a href="/crocbyte" className="text-sm font-semibold text-[var(--em-ink-900)] underline">
          กลับไปหน้า CrocByte
        </a>
        <PrintButton />
      </div>

      <article className="cw-resume-paper mx-auto max-w-[210mm] bg-[var(--em-ink-0)] p-8 text-[13px] leading-relaxed text-[var(--em-ink-900)] shadow-lg sm:p-12">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-4 border-[var(--em-blue-600)] pb-5">
          <div>
            <h1 className="text-3xl font-black leading-tight">{OWNER.thaiName}</h1>
            <p className="text-lg font-bold text-[var(--em-blue-700)]">
              {OWNER.name} ({OWNER.nickname})
            </p>
            <p className="mt-1">
              นักศึกษา{OWNER.major} ปี {OWNER.year} · Web developer และ UX/UI
            </p>
          </div>
          <ul className="text-right text-[12px]">
            <li>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
            <li>
              <a href={`${SITE_URL}/crocbyte`}>{`${SITE_URL.replace("https://", "")}/crocbyte`}</a>
            </li>
            <li>
              <a href={REPO_URL}>{REPO_URL.replace("https://", "")}</a>
            </li>
            <li>{OWNER.city}</li>
          </ul>
        </header>

        <p className="mt-5">
          สนใจฝึกงานหรือทำงานด้าน Frontend, Full-stack และ UX/UI ทำเว็บได้ตั้งแต่ออกแบบหน้าจอ
          เขียนฐานข้อมูล ไปจนถึงขึ้นระบบจริง เว็บ crocwork ทั้งเว็บคือผลงานที่ผมทำคนเดียว
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_1.6fr] print:grid-cols-[1fr_1.6fr]">
          <div className="flex flex-col gap-6">
            <section>
              <h2 className={H}>การศึกษา</h2>
              <ol className="mt-2 flex flex-col gap-2">
                {EDUCATION.map((e) => (
                  <li key={e.place}>
                    <p className="flex items-center gap-1.5 font-bold">
                      {"seal" in e && <SchoolSeal className="size-5" />}
                      {e.place}
                    </p>
                    <p className="text-[12px] text-[var(--em-ink-600)]">{e.level}</p>
                    {"note" in e && <p className="text-[12px]">{e.note}</p>}
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h2 className={H}>ทักษะ</h2>
              <dl className="mt-2 flex flex-col gap-2">
                {SKILL_GROUPS.map((s) => (
                  <div key={s.group}>
                    <dt className="font-bold">{s.group}</dt>
                    <dd className="text-[12px]">{s.items.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section>
              <h2 className={H}>ช่องทางอื่น</h2>
              <ul className="mt-2 text-[12px]">
                {links.map((c) => (
                  <li key={c.label}>
                    {c.label}:{" "}
                    <a href={c.href}>
                      {c.href.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="flex flex-col gap-6">
            <section>
              <h2 className={H}>ผลงานหลัก: crocwork</h2>
              <p className="mt-2">
                ชุดเว็บ {String(apps.length + 1)} ระบบ ล็อกอินครั้งเดียวใช้ได้ทุกระบบ บน monorepo
                เดียว (Next.js, Vite, Supabase, Cloudflare Workers)
              </p>
              <p className="mt-1 text-[12px] text-[var(--em-ink-600)]">
                {String(milestones.commits)} commit · {String(milestones.pullRequests)} pull request
                · {String(PGTAP_TESTS)} เทสต์ฐานข้อมูล
              </p>
              <ul className="mt-3 flex flex-col gap-1.5">
                {apps.map((s) => (
                  <li key={s.slug}>
                    <span className="font-bold">{s.name}</span>{" "}
                    <span className="text-[var(--em-ink-600)]">
                      {s.summary.replace(" — ", " ")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className={H}>วิธีทำงาน</h2>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
                {HABITS.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
