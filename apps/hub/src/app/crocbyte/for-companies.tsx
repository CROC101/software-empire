import { subsystems } from "@empire/core/subsystems";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { appUrl } from "@/lib/apps";
import { FLOORS, ROOMS } from "@/lib/house";
import { HABITS, REPO_URL, SKILL_GROUPS } from "@/lib/profile";
import { OWNER } from "@/lib/seo";
import { WORK } from "@/lib/work";
import { LineHouse } from "../house/line-house";
import { RoomView } from "../house/room-view";
import { ToolLogo } from "../tool-logo";
import { SchoolSeal } from "./school-seal";

export const PAGE = "px-5 landscape:px-[max(4%,calc(50%-50rem))]";
export const TITLE =
  "font-heading text-[clamp(2.25rem,3.6vw,3.5rem)] font-semibold leading-[1.24] tracking-[-0.01em]";
const ROW = "grid gap-x-16 gap-y-5 border-t py-10 lg:grid-cols-[38fr_62fr]";
const HEAD = "font-heading text-2xl font-semibold leading-snug";
const QUIET =
  "inline-flex min-h-11 items-center font-medium underline decoration-1 underline-offset-4";

/** For recruiters and internship supervisors: who, what I can do, the proof. */
export function ForCompanies({ email }: { email: string }) {
  return (
    <section
      id="for-companies"
      aria-labelledby="for-companies-title"
      className={`scroll-mt-4 py-20 lg:py-28 ${PAGE}`}
    >
      <h2 id="for-companies-title" className={TITLE}>
        หาที่ฝึกงาน
        <br />
        และงานสาย Web
      </h2>
      <p className="mt-5 max-w-160 text-lg leading-[1.7] text-muted-foreground">
        ผม {OWNER.thaiName} ({OWNER.name}) นักศึกษา{OWNER.major} {OWNER.school}
        ทำเว็บได้ตั้งแต่ออกแบบหน้าจอ เขียนฐานข้อมูล ไปจนถึงขึ้นระบบจริง
        เว็บนี้ทั้งเว็บคือผลงานที่ผมทำคนเดียว
      </p>
      <div className="mt-8 mb-16 flex flex-wrap items-center gap-x-6 gap-y-3">
        <a href="/crocbyte/resume" className="cw-btn h-12 px-6">
          ประวัติย่อ (PDF)
        </a>
        <a
          href={`mailto:${email}?subject=${encodeURIComponent("ติดต่อเรื่องฝึกงาน/งาน")}`}
          className={QUIET}
        >
          ส่งอีเมลหาผม
        </a>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className={QUIET}>
          ดูโค้ดบน GitHub
        </a>
      </div>

      <div className={ROW}>
        <h3 className={HEAD}>การศึกษา</h3>
        <div>
          <div className="flex items-center gap-3">
            <SchoolSeal className="size-10" />
            <div>
              <p className="font-medium">{OWNER.major}</p>
              <p className="text-muted-foreground">
                {OWNER.faculty} {OWNER.school} · ปี {OWNER.year}
              </p>
            </div>
          </div>
          <p className="mt-4 text-muted-foreground">
            สนใจฝึกงานหรือทำงานด้าน Frontend, Full-stack และ UX/UI
          </p>
        </div>
      </div>

      <div className={ROW}>
        <h3 className={HEAD}>ทักษะที่ใช้งานจริง</h3>
        <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {SKILL_GROUPS.map((s) => (
            <div key={s.group}>
              <dt className="text-sm text-muted-foreground">{s.group}</dt>
              <dd className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                {s.items.map((x) => (
                  <span key={x} className="inline-flex items-center gap-2">
                    <ToolLogo name={x} />
                    {x}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={ROW}>
        <h3 className={HEAD}>วิธีทำงาน</h3>
        <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
          {HABITS.map((h) => (
            <li key={h} className="leading-[1.7]">
              {h}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t pt-10">
        <h3 className={HEAD}>ระบบที่สร้างแล้ว {subsystems.length} ระบบ</h3>
        <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
          {subsystems.map((s) => {
            const room = ROOMS.find((r) => r.slug === s.slug);
            const words = (
              <>
                <span className="room-thumb block">
                  <RoomView room={s.slug} alt="" sizes="(min-width: 64rem) 22vw, 45vw" />
                </span>
                <span className="mt-3 block font-heading text-lg font-semibold decoration-1 underline-offset-4 group-hover:underline">
                  {s.name}
                </span>
              </>
            );
            return (
              <li key={s.slug}>
                {appUrl(s.slug) ? (
                  <a href={`/go/${s.slug}`} className="group block">
                    {words}
                  </a>
                ) : (
                  words
                )}
                {room && (
                  <p className="text-sm text-muted-foreground">
                    {room.place} {FLOORS[room.floor]}
                  </p>
                )}
                <p className="mt-2 text-sm leading-[1.7]">{s.summary.replace(" — ", " ")}</p>
              </li>
            );
          })}
          <li>
            <Link href="/" className="group block">
              <span className="block aspect-[8/5] [&>svg]:h-full [&>svg]:w-full">
                <LineHouse lit="crocbyte" />
              </span>
              <span className="mt-3 block font-heading text-lg font-semibold decoration-1 underline-offset-4 group-hover:underline">
                ดูทั้งบ้าน
              </span>
            </Link>
          </li>
        </ul>
      </div>

      <div className={`mt-20 ${ROW}`}>
        <h3 className={HEAD}>เบื้องหลังงาน</h3>
        <ul className="-mt-4">
          {WORK.map((w) => (
            <li key={w.slug} className="border-b last:border-0">
              <Link
                href={`/work/${w.slug}`}
                className="group grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-4 sm:grid-cols-[11rem_1fr_auto]"
              >
                <span className="font-medium decoration-1 underline-offset-4 group-hover:underline">
                  {w.title}
                </span>
                <ArrowUpRight
                  aria-hidden
                  strokeWidth={1.5}
                  className="size-4.5 text-muted-foreground sm:order-last"
                />
                <span className="col-span-2 text-muted-foreground sm:col-span-1">{w.pitch}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
