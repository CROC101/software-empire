import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { changes, when } from "../changes";
import { ConfirmButton } from "../confirm";
import { requireAdmin } from "../guard";
import { RestoreForm } from "./restore-form";

export const metadata: Metadata = { title: "บันทึก · หลังบ้าน" };

const rows = z.array(
  z.object({
    source: z.enum(["hub", "cms"]),
    id: z.number(),
    at: z.string(),
    action: z.string(),
    actor: z.string().nullable(),
    target: z.string().nullable(),
    old: z.unknown(),
    new: z.unknown(),
    restorable: z.boolean(),
  }),
);

const ACTION: Record<string, string> = {
  settings: "ตั้งค่าเว็บ",
  app: "สวิตช์ระบบ",
  flag: "ฟีเจอร์แฟล็ก",
  ban: "ระงับ",
  unban: "ปลดระงับ",
  make_admin: "ตั้งแอดมิน",
  remove_admin: "ถอดแอดมิน",
  suspend: "พัก",
  sign_out: "ออกทุกเครื่อง",
  reveal: "เปิดดูอีเมล/เบอร์",
  insert: "เพิ่มเนื้อหา",
  update: "แก้เนื้อหา",
  delete: "ลบเนื้อหา",
};

const SOURCES = [
  ["", "ทั้งหมด"],
  ["hub", "ระบบและผู้ใช้"],
  ["cms", "เนื้อหา"],
] as const;

const field = "min-h-11 rounded-lg border bg-background px-3 text-sm";

export default async function AdminLogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; source?: string; trash?: string }>;
}) {
  const supabase = await requireAdmin("/admin/log");
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 100);
  const source = params.source === "hub" || params.source === "cms" ? params.source : "";
  const trash = params.trash === "1";
  const { data } = await supabase.schema("hub").rpc("admin_history", { q, source, trash });
  const parsed = rows.safeParse(data);
  const list = parsed.success ? parsed.data : [];

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Log</p>
        <h1 className="mt-1 font-heading text-3xl font-black">
          {trash ? "ถังขยะ" : "ใครแก้อะไร เมื่อไร"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {trash
            ? "เนื้อหาที่ถูกลบในช่วง 30 วัน กดคืนค่าเพื่อเอากลับมา"
            : "ทุกการเปลี่ยนในหลังบ้าน 200 รายการล่าสุด กดคืนค่าเพื่อย้อนกลับไปค่าก่อนหน้า"}
        </p>
      </div>

      <form method="get" className="cw-glass flex flex-wrap items-end gap-2 rounded-2xl p-4">
        <label className="grid flex-1 basis-56 gap-1 text-sm">
          <span className="font-semibold">ค้นหา</span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={100}
            placeholder="อีเมล ชื่อช่อง หรือการกระทำ"
            className={field}
          />
        </label>
        {!trash && (
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">ประเภท</span>
            <select name="source" defaultValue={source} className={field}>
              {SOURCES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        {trash && <input type="hidden" name="trash" value="1" />}
        <button type="submit" className="cw-btn-blue min-h-11 rounded-lg px-5 font-bold">
          ค้นหา
        </button>
        <Link
          href={trash ? "/admin/log" : "/admin/log?trash=1"}
          className="ml-auto flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold hover:bg-accent"
        >
          {trash ? "กลับไปบันทึกทั้งหมด" : "ถังขยะ (30 วัน)"}
        </Link>
      </form>

      {!parsed.success ? (
        <p role="alert" className="text-destructive">
          โหลดบันทึกไม่สำเร็จ ลองรีเฟรชอีกครั้ง
        </p>
      ) : list.length === 0 ? (
        <p className="cw-glass rounded-2xl p-5 text-sm text-muted-foreground">
          {q ? `ไม่พบรายการที่ตรงกับ “${q}”` : trash ? "ถังขยะว่าง" : "ยังไม่มีการเปลี่ยน"}
        </p>
      ) : (
        <RestoreForm>
          <ul className="cw-glass divide-y rounded-2xl px-5 text-sm">
            {list.map((r) => (
              <li
                key={`${r.source}:${r.id}`}
                className="flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1 basis-64">
                  <p>
                    <span className="font-semibold">{ACTION[r.action] ?? r.action}</span>{" "}
                    <span className="break-all font-mono text-xs text-muted-foreground">
                      {r.target ?? ""}
                    </span>
                  </p>
                  <ul className="mt-1 break-words font-mono text-xs">
                    {changes(r.old, r.new).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs text-muted-foreground">
                    โดย {r.actor ?? "ระบบ"} · {when.format(new Date(r.at))}
                  </p>
                </div>
                {r.restorable && (
                  <ConfirmButton
                    name="row"
                    value={`${r.source}:${r.id}`}
                    title="คืนค่าเดิม?"
                    body={
                      r.old == null
                        ? "ช่องนี้จะกลับไปใช้ค่าเริ่มต้น"
                        : "ค่าปัจจุบันจะถูกแทนด้วยค่าก่อนการเปลี่ยนนี้ และบันทึกเป็นรายการใหม่"
                    }
                    className="min-h-9 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold hover:bg-accent"
                  >
                    คืนค่า
                  </ConfirmButton>
                )}
              </li>
            ))}
          </ul>
        </RestoreForm>
      )}
    </main>
  );
}
