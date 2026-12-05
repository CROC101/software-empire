import { RollingCounter } from "@empire/ui";
import { subsystems } from "@empire/core/subsystems";
import { GitCommitHorizontal, GraduationCap } from "lucide-react";
import { PGTAP_TESTS } from "@/lib/facts";
import milestones from "@/lib/milestones.json";
import { buildDays } from "@/lib/build-days";
import { EDUCATION, REPO_URL } from "@/lib/profile";
import { SchoolSeal } from "./school-seal";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";

const thaiDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const appName = (slug: string) =>
  slug === "hub" ? "Hub" : (subsystems.find((s) => s.slug === slug)?.name ?? slug);

const STATS = [
  { value: milestones.commits, label: "commit บน main" },
  { value: milestones.pullRequests, label: "pull request ที่ merge" },
  { value: PGTAP_TESTS, label: "เทสต์ฐานข้อมูล" },
  { value: subsystems.length, label: "ระบบที่เปิดใช้" },
];

/** Education and the build history side by side, both drawn as a commit graph. */
export function Journey() {
  const days = buildDays(milestones.apps.map((a) => ({ name: appName(a.slug), since: a.since })));
  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6"
    >
      <p className={`${EYEBROW} text-primary`}>journey</p>
      <h2 id="journey-title" className="mt-3 text-4xl font-black leading-tight sm:text-6xl">
        เส้นทาง <span className="text-primary">ที่ผ่านมา</span>
      </h2>

      <dl className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-5">
            <dd className="text-3xl font-black tabular-nums sm:text-4xl">
              <RollingCounter value={s.value} />
            </dd>
            <dt className="mt-1 text-sm text-muted-foreground">{s.label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-14 grid gap-14 lg:grid-cols-2">
        <div>
          <h3 className="flex items-center gap-2 text-xl font-black">
            <GraduationCap aria-hidden className="size-5 text-primary" />
            การศึกษา
          </h3>
          <ol className="mt-6 border-l-2 border-border pl-6">
            {EDUCATION.map((e) => (
              <li key={e.place} className="relative pb-8 last:pb-0">
                <span
                  aria-hidden
                  className={`absolute top-1.5 -left-[33px] size-4 rounded-full border-2 ${
                    e.now
                      ? "border-primary bg-primary ring-4 ring-primary/20"
                      : "border-border bg-background"
                  }`}
                />
                <p className="text-sm text-muted-foreground">{e.level}</p>
                <p className="flex items-center gap-2 font-bold">
                  {"seal" in e && <SchoolSeal />}
                  {e.place}
                </p>
                {"note" in e && <p className="mt-1 text-sm text-primary">{e.note}</p>}
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="flex items-center gap-2 text-xl font-black">
            <GitCommitHorizontal aria-hidden className="size-5 text-primary" />
            สิ่งที่สร้าง
          </h3>
          <ol className="mt-6 border-l-2 border-primary/40 pl-6">
            {days.map((d) => (
              <li key={d.date} className="relative pb-6 last:pb-0">
                <span
                  aria-hidden
                  className="absolute top-1.5 -left-[33px] size-4 rounded-full border-2 border-primary bg-background"
                />
                <p className="font-mono text-sm text-muted-foreground">
                  <time dateTime={d.date}>{thaiDate(d.date)}</time>
                </p>
                <p className="font-bold">เริ่ม {d.names.join(", ")}</p>
              </li>
            ))}
            <li className="relative">
              <span
                aria-hidden
                className="absolute top-1.5 -left-[33px] size-4 rounded-full border-2 border-primary bg-primary ring-4 ring-primary/20"
              />
              <p className="font-mono text-sm text-muted-foreground">
                <time dateTime={milestones.generated}>{thaiDate(milestones.generated)}</time>
              </p>
              <p className="font-bold">ยังทำต่อทุกสัปดาห์</p>
            </li>
          </ol>
        </div>
      </div>

      <p className="mt-10 text-sm text-muted-foreground">
        ตัวเลขนับจาก git ของ{" "}
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="underline">
          repo จริง
        </a>{" "}
        ตั้งแต่ {thaiDate(milestones.first)}
      </p>
    </section>
  );
}
