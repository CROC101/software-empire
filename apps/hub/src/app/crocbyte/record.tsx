import { RollingCounter } from "@empire/ui";
import { subsystems } from "@empire/core/subsystems";
import { PGTAP_TESTS } from "@/lib/facts";
import milestones from "@/lib/milestones.json";
import { REPO_URL } from "@/lib/profile";
import { STEPS } from "@/lib/steps";
import { thaiDate } from "@/lib/thai-date";
import { PAGE, TITLE } from "./for-companies";

const STATS = [
  { value: milestones.commits, label: "commit บน main" },
  { value: milestones.pullRequests, label: "pull request ที่ merge" },
  { value: PGTAP_TESTS, label: "เทสต์ฐานข้อมูล" },
  { value: subsystems.length, label: "ระบบที่เปิดใช้" },
];

const SPLIT = "grid gap-x-16 gap-y-10 lg:grid-cols-[38fr_62fr]";

/** What the story adds up to: the promises, the count from git and the way every room gets built. */
export function Record({ greeting, promises }: { greeting: string; promises: string[] }) {
  return (
    <>
      <section aria-labelledby="promises-title" className={`py-20 lg:py-28 ${PAGE}`}>
        <div className={SPLIT}>
          <h2 id="promises-title" className={TITLE}>
            {greeting}
          </h2>
          <ul className="border-b">
            {promises.map((line) => (
              <li
                key={line}
                className="border-t py-6 text-xl leading-[1.6] text-balance lg:py-8 lg:text-2xl"
              >
                {line}
              </li>
            ))}
          </ul>
        </div>
        <dl className="mt-20 grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col-reverse border-t pt-4">
              <dd className="font-heading text-5xl font-semibold tabular-nums lg:text-6xl">
                <RollingCounter value={s.value} />
              </dd>
              <dt className="text-sm text-muted-foreground">{s.label}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-sm text-muted-foreground">
          ตัวเลขนับจาก git ของ{" "}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="underline">
            repo จริง
          </a>{" "}
          ตั้งแต่ {thaiDate(milestones.first)}
        </p>
      </section>

      <section aria-labelledby="steps-title" className={`border-t py-20 lg:py-28 ${PAGE}`}>
        <div className={SPLIT}>
          <h2 id="steps-title" className={`lg:sticky lg:top-16 lg:self-start ${TITLE}`}>
            <span className="inline-block">ทุกห้อง</span>
            <span className="inline-block">สร้างด้วยวิธีเดียวกัน</span>
          </h2>
          <ol className="border-b">
            {STEPS.map(([label, title, text], i) => (
              <li key={label} className="grid grid-cols-[3rem_1fr] border-t py-6 lg:py-8">
                <span
                  aria-hidden
                  className="font-heading text-2xl leading-snug text-muted-foreground tabular-nums"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-heading text-2xl leading-snug font-semibold">{title}</h3>
                  <p className="mt-2 max-w-136 leading-[1.7] text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
