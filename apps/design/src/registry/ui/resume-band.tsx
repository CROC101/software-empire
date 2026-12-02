import { GraduationCap, Layers, ListChecks, Wrench } from "lucide-react";

const OWNER = {
  thaiName: "สมชาย ใจดี",
  name: "Somchai Jaidee",
  major: "สาขาวิทยาการคอมพิวเตอร์",
  school: "มหาวิทยาลัยของคุณ",
};
const PGTAP_TESTS = 268;
const subsystems = [
  { slug: "market", name: "ตลาดงาน", summary: "จ้างงาน จ่ายตรงเข้าพร้อมเพย์ผู้ขาย" },
  { slug: "chat", name: "แชต", summary: "ข้อความเรียลไทม์ ฟีด และห้องเสียง" },
  { slug: "tools", name: "เครื่องมือ", summary: "เครื่องมือนักพัฒนาในเว็บเดียว" },
  { slug: "canvas", name: "กราฟิก", summary: "โปรแกรมออกแบบบนเว็บ" },
];
const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";

const SKILLS = [
  { group: "หน้าเว็บ", items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Vite"] },
  { group: "หลังบ้านและข้อมูล", items: ["Supabase", "PostgreSQL", "Row Level Security", "pgTAP"] },
  { group: "ขึ้นระบบ", items: ["Cloudflare Workers", "GitHub Actions", "pnpm + Turborepo"] },
  { group: "ออกแบบ", items: ["Figma", "UX/UI", "กราฟิก โปสเตอร์ แบนเนอร์"] },
  { group: "ภาษาอื่น", items: ["Java", "Luau (Roblox)"] },
];

const HABITS = [
  "ทุกงานผ่าน lint, typecheck, test และ build ใน CI ก่อน merge",
  `เขียนเทสต์ฐานข้อมูลไว้ ${String(PGTAP_TESTS)} ข้อ ตรวจว่าใครเห็นข้อมูลอะไร`,
  "ทำงานผ่าน branch และ pull request ทุกครั้ง แม้ทำคนเดียว",
  "เขียนคู่มือและบันทึกการเปลี่ยนแปลงทุกรอบ ให้คนถัดไปทำต่อได้",
];

/** Resume band: the résumé block for recruiters and internship supervisors: who, what I can do, the proof. */
export default function ResumeBand({ email = "you@example.com" }: { email?: string }) {
  return (
    <section
      aria-labelledby="for-companies-title"
      className="bg-[var(--em-ink-975)] px-4 py-24 text-[var(--em-ink-0)] sm:px-6"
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
          <article className="border border-white/15 bg-white/5 rounded-xl p-6">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <GraduationCap aria-hidden className="size-5 text-[var(--em-blue-500)]" />
              การศึกษา
            </h3>
            <p className="mt-3 font-semibold">{OWNER.major}</p>
            <p className="text-sm text-[var(--em-ink-300)]">{OWNER.school}</p>
            <p className="mt-4 text-sm text-[var(--em-ink-300)]">
              สนใจฝึกงานหรือทำงานด้าน Frontend, Full-stack และ UX/UI
            </p>
          </article>

          <article className="border border-white/15 bg-white/5 rounded-xl p-6 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-lg font-black">
              <Wrench aria-hidden className="size-5 text-[var(--em-blue-500)]" />
              ทักษะที่ใช้งานจริง
            </h3>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              {SKILLS.map((s) => (
                <div key={s.group}>
                  <dt className="text-sm font-bold text-[var(--em-ink-300)]">{s.group}</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {s.items.map((x) => (
                      <span
                        key={x}
                        className="rounded-md border border-white/15 px-2 py-0.5 text-sm"
                      >
                        {x}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </article>

          <article className="border border-white/15 bg-white/5 rounded-xl p-6 lg:col-span-2">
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

          <article className="border border-white/15 bg-white/5 flex flex-col rounded-xl p-6">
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
                href={`mailto:${email}?subject=${encodeURIComponent("ติดต่อเรื่องฝึกงาน/งาน")}`}
                className="bg-primary text-primary-foreground hover:opacity-90 inline-flex items-center rounded-md px-5 py-2.5 text-sm font-bold"
              >
                ส่งอีเมลหาผม
              </a>
              <a
                href="https://github.com"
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
