import type { Metadata } from "next";
import { z } from "zod";
import { ConfirmButton } from "../confirm";
import { requireAdmin } from "../guard";
import { updateMessage } from "./actions";

export const metadata: Metadata = { title: "ข้อความติดต่อ · หลังบ้าน" };

const TOPIC: Record<string, string> = {
  website: "เว็บไซต์",
  webapp: "เว็บแอป / ระบบ",
  design: "ออกแบบ",
  other: "อื่น ๆ",
};

const messages = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    email: z.string(),
    topic: z.string(),
    message: z.string(),
    created_at: z.string(),
    read_at: z.string().nullable(),
  }),
);

const button =
  "min-h-10 rounded-lg border px-4 text-sm font-semibold hover:bg-accent disabled:opacity-50";
const when = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

export default async function AdminInboxPage() {
  const supabase = await requireAdmin("/admin/inbox");
  const { data, error } = await supabase.schema("hub").rpc("admin_contact_messages");
  const list = messages.safeParse(data ?? []);
  const unread = list.success ? list.data.filter((m) => !m.read_at).length : 0;

  return (
    <main className="mx-auto grid max-w-4xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Inbox</p>
        <h1 className="mt-1 font-heading text-3xl font-black">ข้อความจากฟอร์มติดต่อ</h1>
        <p className="mt-1 text-muted-foreground">
          {list.success
            ? `ยังไม่อ่าน ${String(unread)} จาก ${String(list.data.length)} · ตอบด้วยอีเมลของคุณเอง · แสดง 200 ข้อความล่าสุด`
            : "ส่งจากหน้าแรก ผ่าน Turnstile และจำกัด 3 ข้อความต่ออีเมลต่อชั่วโมง"}
        </p>
      </div>

      {error || !list.success ? (
        <p className="text-destructive">โหลดข้อความไม่สำเร็จ</p>
      ) : list.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">ยังไม่มีข้อความ</p>
      ) : (
        <ul className="grid gap-3">
          {list.data.map((m) => (
            <li
              key={m.id}
              className={`cw-glass grid gap-3 rounded-2xl p-4 ${m.read_at ? "opacity-70" : ""}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold">
                  {!m.read_at && (
                    <span
                      aria-label="ยังไม่อ่าน"
                      className="mr-2 inline-block size-2 rounded-full bg-primary align-middle"
                    />
                  )}
                  {m.name}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {TOPIC[m.topic] ?? m.topic}
                  </span>
                </h2>
                <time dateTime={m.created_at} className="text-sm text-muted-foreground">
                  {when.format(new Date(m.created_at))}
                </time>
              </div>
              <p className="whitespace-pre-wrap break-words">{m.message}</p>
              <form action={updateMessage} className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="id" value={m.id} />
                <a
                  href={`mailto:${m.email}?subject=${encodeURIComponent("ตอบกลับจาก crocwork")}`}
                  className="cw-btn-blue inline-flex min-h-10 items-center rounded-lg px-4 text-sm font-bold"
                >
                  ตอบ {m.email}
                </a>
                <button
                  type="submit"
                  name="intent"
                  value={m.read_at ? "unread" : "read"}
                  className={button}
                >
                  {m.read_at ? "ทำเป็นยังไม่อ่าน" : "อ่านแล้ว"}
                </button>
                <ConfirmButton
                  name="intent"
                  value="delete"
                  title={`ลบข้อความของ ${m.name}?`}
                  body="ลบแล้วกู้คืนไม่ได้ บันทึกเก็บแค่ว่าลบข้อความไหน"
                  className={`${button} text-destructive`}
                >
                  ลบ
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
