import { subsystems } from "@empire/core/subsystems";
import { StackLogo } from "@empire/ui";
import { GraduationCap, Layers, ListChecks, Wrench } from "lucide-react";
import { HABITS, REPO_URL, SKILL_GROUPS } from "@/lib/profile";
import { OWNER } from "@/lib/seo";
import { SchoolSeal } from "./school-seal";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";

/** The résumé block for recruiters and internship supervisors: who, what I can do, the proof. */
export function ForCompanies({ email }: { email: string }) {
  return (
    <section
      id="for-companies"
      aria-labelledby="for-companies-title"
      className="scroll-mt-16 bg-[var(--em-ink-975)] px-4 py-24 text-[var(--em-ink-0)] sm:px-6"
    >
      <div className="mx-auto max-w-6xl">
        <p className={`${EYEBROW} text-[var(--em-blue-500)]`}>for companies</p>
        <h2
          id="for-companies-title"
          className="mt-3 text-4xl font-black tracking-tight sm:text-6xl"
        >
          หาที่ฝึกงาน
          <br />
          <span className="text-[var(--em-blue-500)]">และงานสาย Web</span>
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--em-ink-300)]">
          ผม {OWNER.thaiName} ({OWNER.name}) นักศึกษา{OWNER.major} {OWNER.school}
          ทำเว็บได้ตั้งแต่ออกแบบหน้าจอ เขียนฐานข้อมูล ไปจนถึงขึ้นระบบจริง
          เว็บนี้ทั้งเว็บคือผลงานที่ผมทำคนเดียว
        </p>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <article className="rounded-xl border border-white/10 bg-white/[0.05] p-6">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <GraduationCap aria-hidden className="size-5 text-[var(--em-blue-500)]" />
              การศึกษา
            </h3>
            <div className="mt-3 flex items-center gap-3">
              <SchoolSeal className="size-10" />
              <div>
                <p className="font-semibold">{OWNER.major}</p>
                <p className="text-sm text-[var(--em-ink-300)]">
                  {OWNER.faculty} {OWNER.school} · ปี {OWNER.year}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-[var(--em-ink-300)]">
              สนใจฝึกงานหรือทำงานด้าน Frontend, Full-stack และ UX/UI
            </p>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/[0.05] p-6 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <Wrench aria-hidden className="size-5 text-[var(--em-blue-500)]" />
              ทักษะที่ใช้งานจริง
            </h3>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {SKILL_GROUPS.map((s) => (
                <div key={s.group}>
                  <dt className="text-sm font-bold text-[var(--em-ink-300)]">{s.group}</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {s.items.map((x) => (
                      <span
                        key={x}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2 py-0.5 text-sm"
                      >
                        <StackLogo name={x} onDark />
                        {x}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </article>

          <article className="rounded-xl border border-white/10 bg-white/[0.05] p-6 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <Layers aria-hidden className="size-5 text-[var(--em-blue-500)]" />
              ระบบที่สร้างแล้ว {subsystems.length} ระบบ
            </h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {subsystems.map((s) => (
                <li key={s.slug}>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-[var(--em-ink-300)]">
                    {s.summary.replace(" — ", " ")}
                  </p>
                </li>
              ))}
            </ul>
          </article>

          <article className="flex flex-col rounded-xl border border-white/10 bg-white/[0.05] p-6">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <ListChecks aria-hidden className="size-5 text-[var(--em-blue-500)]" />
              วิธีทำงาน
            </h3>
            <ul className="mt-4 flex flex-col gap-2 text-sm">
              {HABITS.map((h) => (
                <li key={h} className="flex gap-2">
                  <span aria-hidden className="text-[var(--em-blue-500)]">
                    →
                  </span>
                  {h}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-2 pt-6">
              <a
                href="/crocbyte/resume"
                className="cw-btn-blue inline-flex items-center rounded-md px-5 py-2.5 text-sm font-bold"
              >
                ประวัติย่อ (PDF)
              </a>
              <a
                href={`mailto:${email}?subject=${encodeURIComponent("ติดต่อเรื่องฝึกงาน/งาน")}`}
                className="inline-flex items-center rounded-md border border-white/25 px-5 py-2.5 text-sm font-bold hover:bg-white/10"
              >
                ส่งอีเมลหาผม
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md border border-white/25 px-5 py-2.5 text-sm font-bold hover:bg-white/10"
              >
                ดูโค้ดบน GitHub
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
