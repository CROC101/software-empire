import { ArrowUpRight, CircleCheck, OctagonAlert } from "lucide-react";
import type { Metadata } from "next";
import { when } from "../changes";
import { ConfirmButton } from "../confirm";
import { BACKUP_MAX_AGE, recentBackups, REPO } from "../alerts";
import { requireAdmin } from "../guard";
import { backupNow } from "../jobs/actions";
import { RetryForm } from "../jobs/retry-form";

export const metadata: Metadata = { title: "สำรองข้อมูล · หลังบ้าน" };

const DAY = 86_400_000;
/** docs/DEPLOY.md section 5, verbatim */
const RESTORE = `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in backup-<วันที่>.tar.gz.enc -pass pass:'<BACKUP_PASSPHRASE>' | tar xz
psql "<DB URL ปลายทาง>" -f roles.sql -f schema.sql -f data.sql`;
const size = (bytes: number) =>
  bytes < 1_048_576
    ? `${(bytes / 1024).toLocaleString("th-TH", { maximumFractionDigits: 0 })} KB`
    : `${(bytes / 1_048_576).toLocaleString("th-TH", { maximumFractionDigits: 1 })} MB`;

/**
 * The nightly encrypted dumps backup.yml keeps on GitHub for 30 days (the files, not the runs:
 * a green run without secrets uploads nothing). Start one now, and how to restore.
 */
export default async function AdminBackupsPage() {
  await requireAdmin("/admin/backups");
  const files = await recentBackups(REPO);
  const canRun = Boolean(process.env.GITHUB_ACTIONS_TOKEN);
  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request
  const now = Date.now();
  const newest = files?.[0];
  const fresh = newest !== undefined && now - Date.parse(newest.created_at) <= BACKUP_MAX_AGE;

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Backups
          </p>
          <h1 className="mt-1 font-heading text-3xl font-black">สำรองข้อมูล</h1>
          <p className="mt-1 flex items-center gap-2 text-muted-foreground">
            {files && (
              <span aria-hidden className={fresh ? "" : "text-destructive"}>
                {fresh ? <CircleCheck className="size-5" /> : <OctagonAlert className="size-5" />}
              </span>
            )}
            {!files
              ? "โหลดจาก GitHub ไม่สำเร็จ ลองรีเฟรชอีกครั้ง"
              : !newest
                ? "ยังไม่มีไฟล์สำรอง ตรวจว่าตั้ง SUPABASE_DB_URL และ BACKUP_PASSPHRASE แล้ว"
                : `${fresh ? "ล่าสุด" : "ไฟล์ล่าสุดเก่าเกิน 30 ชม. ·"} ${when.format(new Date(newest.created_at))} · เก็บไว้ ${files.length.toLocaleString("th-TH")} ไฟล์`}
          </p>
        </div>
        {canRun && (
          <RetryForm action={backupNow}>
            <ConfirmButton
              title="สำรองข้อมูลตอนนี้?"
              body="GitHub จะ dump ฐานข้อมูลจริง เข้ารหัส แล้วเก็บไว้ 30 วัน ใช้เวลาราว 5 นาที"
              className="cw-btn-blue min-h-11 rounded-xl px-5 text-sm font-bold"
            >
              สำรองตอนนี้
            </ConfirmButton>
          </RetryForm>
        )}
      </div>

      {!canRun && (
        <p className="cw-glass rounded-2xl p-4 text-sm text-muted-foreground">
          ปุ่มสำรองตอนนี้ต้องมี GITHUB_ACTIONS_TOKEN ใน hub ตอนนี้สั่งได้ที่ GitHub → Actions →
          backup → Run workflow
        </p>
      )}

      <ul className="cw-glass divide-y rounded-2xl px-4">
        {(files ?? []).map((f) => {
          const left = Math.max(0, Math.ceil((Date.parse(f.expires_at) - now) / DAY));
          return (
            <li key={f.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{when.format(new Date(f.created_at))}</span>
                <span className="block text-sm text-muted-foreground">
                  {size(f.size_in_bytes)} · ลบอัตโนมัติในอีก {left.toLocaleString("th-TH")} วัน
                </span>
              </span>
              {f.workflow_run && (
                <a
                  href={`https://github.com/${REPO}/actions/runs/${String(f.workflow_run.id)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-sm font-bold cw-blue hover:underline"
                >
                  ดาวน์โหลด <ArrowUpRight aria-hidden className="size-4" />
                </a>
              )}
            </li>
          );
        })}
        {files?.length === 0 && <li className="py-4 text-sm text-muted-foreground">ไม่มีไฟล์</li>}
      </ul>

      <section className="cw-glass grid gap-3 rounded-2xl p-4 text-sm">
        <h2 className="font-heading text-lg font-black">กู้ข้อมูลจากไฟล์สำรอง</h2>
        <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
          <li>กดดาวน์โหลดไฟล์ที่ต้องการ (หน้า GitHub ต้องล็อกอิน) แล้วแตก zip</li>
          <li>ถอดรหัสด้วย BACKUP_PASSPHRASE ที่จดไว้ ได้ roles.sql schema.sql data.sql</li>
          <li>นำเข้า project ปลายทาง ลองกับ project ทดสอบก่อนทับของจริงเสมอ</li>
        </ol>
        <pre className="overflow-x-auto rounded-xl bg-muted p-3 font-mono text-xs">{RESTORE}</pre>
        <a
          href={`https://github.com/${REPO}/blob/main/docs/DEPLOY.md#5-กู้ข้อมูลจาก-backup`}
          target="_blank"
          rel="noreferrer"
          className="flex w-fit items-center gap-1 font-bold cw-blue hover:underline"
        >
          ขั้นตอนเต็มใน DEPLOY.md <ArrowUpRight aria-hidden className="size-4" />
        </a>
      </section>
    </main>
  );
}
