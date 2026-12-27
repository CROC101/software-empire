import { RollingCounter } from "@empire/ui";
import { subsystems } from "@empire/core/subsystems";
import { PGTAP_TESTS } from "@/lib/facts";
import milestones from "@/lib/milestones.json";
import { buildDays } from "@/lib/build-days";
import { EDUCATION, REPO_URL } from "@/lib/profile";
import { PAGE, TITLE } from "./for-companies";
import { SchoolSeal } from "./school-seal";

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
      className={`scroll-mt-4 border-t py-20 lg:py-28 ${PAGE}`}
    >
      <h2 id="journey-title" className={TITLE}>
        เส้นทาง ที่ผ่านมา
      </h2>

      <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex flex-col-reverse border-t pt-4">
            <dd className="font-heading text-4xl font-semibold tabular-nums">
              <RollingCounter value={s.value} />
            </dd>
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-14 grid gap-14 lg:grid-cols-2">
        <div>
          <h3 className="font-heading text-2xl font-semibold">การศึกษา</h3>
          <ol className="mt-6 border-l border-border pl-6">
            {EDUCATION.map((e) => (
              <li key={e.place} className="relative pb-8 last:pb-0">
                <span
                  aria-hidden
                  className={`absolute top-1.5 -left-[30px] size-[11px] rounded-full border ${
                    e.now ? "border-(--lamp) bg-(--lamp)" : "border-border bg-background"
                  }`}
                />
                <p className="text-sm text-muted-foreground">{e.level}</p>
                <p className="flex items-center gap-2 font-medium">
                  {"seal" in e && <SchoolSeal />}
                  {e.place}
                </p>
                {"note" in e && <p className="mt-1 text-sm">{e.note}</p>}
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="font-heading text-2xl font-semibold">สิ่งที่สร้าง</h3>
          <ol className="mt-6 border-l border-border pl-6">
            {days.map((d) => (
              <li key={d.date} className="relative pb-6 last:pb-0">
                <span
                  aria-hidden
                  className="absolute top-1.5 -left-[30px] size-[11px] rounded-full border border-muted-foreground bg-background"
                />
                <p className="text-sm tabular-nums text-muted-foreground">
                  <time dateTime={d.date}>{thaiDate(d.date)}</time>
                </p>
                <p className="font-medium">เริ่ม {d.names.join(", ")}</p>
              </li>
            ))}
            <li className="relative">
              <span
                aria-hidden
                className="absolute top-1.5 -left-[30px] size-[11px] rounded-full bg-(--lamp)"
              />
              <p className="text-sm tabular-nums text-muted-foreground">
                <time dateTime={milestones.generated}>{thaiDate(milestones.generated)}</time>
              </p>
              <p className="font-medium">ยังทำต่อทุกสัปดาห์</p>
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
