import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { ConfirmButton } from "../confirm";
import { FilterBar, type FilterField } from "../filter-bar";
import { requireAdmin } from "../guard";
import { updateMessage } from "./actions";
import { filterMessages, message, readQuery, warnings, type Message } from "./filter";

export const metadata: Metadata = { title: "ข้อความติดต่อ · หลังบ้าน" };

const TOPIC: Record<string, string> = {
  website: "เว็บไซต์",
  webapp: "เว็บแอป / ระบบ",
  design: "ออกแบบ",
  other: "อื่น ๆ",
};

const messages = z.array(message);

const FIELDS: readonly FilterField[] = [
  { kind: "search", name: "q", label: "ค้นหา", placeholder: "ชื่อ อีเมล ข้อความ ช่องทาง" },
  {
    kind: "select",
    name: "topic",
    label: "เรื่อง",
    options: [["", "ทุกเรื่อง"], ...Object.entries(TOPIC)],
  },
  {
    kind: "select",
    name: "status",
    label: "สถานะ",
    options: [
      ["", "ทั้งหมด"],
      ["unread", "ยังไม่อ่าน"],
      ["read", "อ่านแล้ว"],
    ],
  },
  {
    kind: "select",
    name: "flag",
    label: "บัญชีผู้ส่ง",
    options: [
      ["", "ทุกบัญชี"],
      ["flagged", "มีสัญญาณน่าสงสัย"],
      ["clean", "ไม่มีสัญญาณ"],
      ["new", "บัญชีใหม่ (< 7 วัน)"],
      ["unconfirmed", "ยังไม่ยืนยันอีเมล"],
      ["banned", "ถูกระงับ"],
      ["repeat", "ส่งซ้ำ ≥ 3 ข้อความ"],
      ["legacy", "ส่งก่อนบังคับล็อกอิน"],
    ],
  },
  {
    kind: "select",
    name: "provider",
    label: "สมัครด้วย",
    options: [
      ["", "ทุกแบบ"],
      ["email", "อีเมล"],
      ["github", "GitHub"],
      ["google", "Google"],
    ],
  },
  { kind: "date", name: "from", label: "ตั้งแต่" },
  { kind: "date", name: "to", label: "ถึง" },
  {
    kind: "select",
    name: "sort",
    label: "เรียง",
    options: [
      ["new", "ใหม่ก่อน"],
      ["old", "เก่าก่อน"],
      ["name", "ชื่อ ก-ฮ"],
      ["sent", "บัญชีที่ส่งบ่อยก่อน"],
    ],
  },
];

const button =
  "min-h-10 rounded-lg border px-4 text-sm font-semibold hover:bg-accent disabled:opacity-50";
const when = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

function Sender({ m }: { m: Message }) {
  const a = m.account;
  const flags = warnings(m);
  return (
    <div className="grid gap-1 rounded-xl border px-3 py-2 text-sm">
      {a ? (
        <p>
          บัญชี{" "}
          <Link
            href={`/admin/users/${a.id}`}
            className="font-semibold underline underline-offset-2"
          >
            {a.name || a.email}
          </Link>{" "}
          <span className="text-muted-foreground">
            · {a.email} · สมัครด้วย {a.provider ?? "?"} · สมัครเมื่อ{" "}
            {when.format(new Date(a.created_at))}
            {a.last_sign_in_at
              ? ` · ล็อกอินล่าสุด ${when.format(new Date(a.last_sign_in_at))}`
              : ""}
          </span>
        </p>
      ) : null}
      {m.channel && (
        <p>
          ช่องทางติดต่อ <span className="font-semibold">{m.channel}</span>
        </p>
      )}
      {flags.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {flags.map((f) => (
            <li
              key={f}
              className="rounded-full border border-destructive/40 px-2 text-xs text-destructive"
            >
              {f}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function AdminInboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await requireAdmin("/admin/inbox");
  const query = readQuery(await searchParams);
  const { data, error } = await supabase.schema("hub").rpc("admin_contact_messages");
  const list = messages.safeParse(data ?? []);
  const unread = list.success ? list.data.filter((m) => !m.read_at).length : 0;
  const shown = list.success ? filterMessages(list.data, query) : [];

  return (
    <main className="mx-auto grid max-w-4xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Inbox</p>
        <h1 className="mt-1 font-heading text-3xl font-black">ข้อความจากฟอร์มติดต่อ</h1>
        <p className="mt-1 text-muted-foreground">
          {list.success
            ? `ยังไม่อ่าน ${String(unread)} จาก ${String(list.data.length)} · ผู้ส่งต้องล็อกอิน ตอบทางอีเมลของบัญชี · แสดง 500 ข้อความล่าสุด`
            : "ส่งจากหน้าแรก ต้องล็อกอิน ผ่าน Turnstile และจำกัด 3 ข้อความต่อบัญชีต่อชั่วโมง"}
        </p>
      </div>

      <FilterBar
        path="/admin/inbox"
        fields={FIELDS}
        values={query}
        count={list.success ? `${String(shown.length)} จาก ${String(list.data.length)}` : undefined}
      />

      {error || !list.success ? (
        <p className="text-destructive">โหลดข้อความไม่สำเร็จ</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {list.data.length === 0 ? "ยังไม่มีข้อความ" : "ไม่มีข้อความที่ตรงกับตัวกรอง"}
        </p>
      ) : (
        <ul className="grid gap-3">
          {shown.map((m) => (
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
              <Sender m={m} />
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
