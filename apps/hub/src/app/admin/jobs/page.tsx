import { ArrowUpRight, CircleCheck, CircleMinus, OctagonAlert } from "lucide-react";
import type { Metadata } from "next";
import { when } from "../changes";
import { ConfirmButton } from "../confirm";
import { failed, latestRuns, recentRuns, REPO, WATCHED } from "../alerts";
import { requireAdmin } from "../guard";
import { RetryForm } from "./retry-form";

export const metadata: Metadata = { title: "งานเบื้องหลัง · หลังบ้าน" };

const RESULT: Record<string, string> = {
  success: "ผ่าน",
  failure: "ล้มเหลว",
  timed_out: "เกินเวลา",
  cancelled: "ถูกยกเลิก",
  skipped: "ข้าม",
};

/**
 * Background jobs = the GitHub Actions workflows on main (deploys, backups, keep-alive, the DB).
 * The newest finished run of each, failures first; a failed one can be re-run from here.
 */
export default async function AdminJobsPage() {
  await requireAdmin("/admin/jobs");
  const { runs, ok } = await recentRuns(REPO);
  const canRetry = Boolean(process.env.GITHUB_ACTIONS_TOKEN);
  const rank = (r: (typeof runs)[number]) =>
    (failed(r) ? 0 : 2) + (WATCHED.includes(r.name) ? 0 : 1);
  const list = latestRuns(runs).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const bad = list.filter(failed).length;

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Jobs</p>
        <h1 className="mt-1 font-heading text-3xl font-black">งานเบื้องหลัง</h1>
        <p className="mt-1 text-muted-foreground">
          {!ok
            ? "โหลดจาก GitHub ไม่สำเร็จ ลองรีเฟรชอีกครั้ง"
            : bad > 0
              ? `ล้มเหลว ${bad.toLocaleString("th-TH")} งาน กดรันใหม่ได้ทีละงาน`
              : "ทุกงานผ่านในรอบล่าสุด"}
        </p>
      </div>

      {!canRetry && (
        <p className="cw-glass rounded-2xl p-4 text-sm text-muted-foreground">
          ปุ่มรันใหม่ต้องมี GITHUB_ACTIONS_TOKEN ใน hub ตอนนี้กดลิงก์ไปรันใหม่ใน GitHub ได้
        </p>
      )}

      <RetryForm>
        <ul className="cw-glass divide-y rounded-2xl px-4">
          {list.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <span
                aria-hidden
                className={`[&_svg]:size-5 ${failed(r) ? "text-destructive" : "text-muted-foreground"}`}
              >
                {failed(r) ? (
                  <OctagonAlert />
                ) : r.conclusion === "success" ? (
                  <CircleCheck />
                ) : (
                  <CircleMinus />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{r.name}</span>
                {WATCHED.includes(r.name) && (
                  <span className="ml-2 text-xs text-muted-foreground">เฝ้าดู</span>
                )}
                <span className="block text-sm text-muted-foreground">
                  {RESULT[r.conclusion ?? ""] ?? r.conclusion ?? "–"} ·{" "}
                  {when.format(new Date(r.created_at))}
                </span>
              </span>
              <a
                href={r.html_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-sm font-bold cw-blue hover:underline"
              >
                log <ArrowUpRight aria-hidden className="size-4" />
              </a>
              {failed(r) && canRetry && (
                <ConfirmButton
                  name="run"
                  value={String(r.id)}
                  title={`รัน ${r.name} ใหม่?`}
                  body="GitHub จะรันเฉพาะขั้นที่ล้มเหลวของรอบนี้ซ้ำ โค้ดเดิม ไม่มีอะไรเปลี่ยน"
                  className="cw-btn-blue min-h-10 rounded-xl px-4 text-sm font-bold"
                >
                  รันใหม่
                </ConfirmButton>
              )}
            </li>
          ))}
          {list.length === 0 && (
            <li className="py-4 text-sm text-muted-foreground">ยังไม่มีงานที่รันจบ</li>
          )}
        </ul>
      </RetryForm>
    </main>
  );
}
