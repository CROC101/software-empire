import { z } from "zod";

export const account = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  provider: z.string().nullable(),
  created_at: z.string(),
  last_sign_in_at: z.string().nullable(),
  confirmed: z.boolean(),
  banned: z.boolean(),
  sent: z.number(),
});

export const message = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  topic: z.string(),
  message: z.string(),
  channel: z.string().nullable(),
  created_at: z.string(),
  read_at: z.string().nullable(),
  account: account.nullable(),
});
export type Message = z.infer<typeof message>;

const DAY = 86_400_000;
/** An account younger than this when it wrote is flagged "new" (a throwaway sign). */
export const NEW_ACCOUNT_DAYS = 7;
/** This many messages from one account is flagged "repeat". */
export const REPEAT_SENT = 3;

/** Throwaway-account signals for one message, as short Thai labels. */
export function warnings(m: Message): string[] {
  const a = m.account;
  if (!a) return ["ส่งก่อนบังคับล็อกอิน"];
  const out: string[] = [];
  if (Date.parse(m.created_at) - Date.parse(a.created_at) < NEW_ACCOUNT_DAYS * DAY)
    out.push(`บัญชีอายุไม่ถึง ${String(NEW_ACCOUNT_DAYS)} วันตอนส่ง`);
  if (!a.confirmed) out.push("ยังไม่ยืนยันอีเมล");
  if (a.banned) out.push("ถูกระงับ");
  if (a.sent >= REPEAT_SENT) out.push(`ส่งมาแล้ว ${String(a.sent)} ข้อความ`);
  return out;
}

const text = z.string().trim().max(200).catch("");
export const inboxQuery = z.object({
  q: text,
  topic: z.enum(["", "website", "webapp", "design", "other"]).catch(""),
  status: z.enum(["", "unread", "read"]).catch(""),
  flag: z
    .enum(["", "new", "unconfirmed", "banned", "repeat", "flagged", "clean", "legacy"])
    .catch(""),
  provider: text,
  from: z.iso.date().or(z.literal("")).catch(""),
  to: z.iso.date().or(z.literal("")).catch(""),
  sort: z.enum(["new", "old", "name", "sent"]).catch("new"),
});
export type InboxQuery = z.infer<typeof inboxQuery>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
/** Search params → a valid query; anything unknown falls back to "no filter". */
export function readQuery(params: Record<string, string | string[] | undefined>): InboxQuery {
  const keys = Object.keys(inboxQuery.shape) as (keyof InboxQuery)[];
  return inboxQuery.parse(Object.fromEntries(keys.map((k) => [k, one(params[k])])));
}

/** Bangkok calendar day of an ISO timestamp, "YYYY-MM-DD". */
const bkkDay = (iso: string) =>
  new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);

export function filterMessages(list: Message[], f: InboxQuery): Message[] {
  const q = f.q.toLowerCase();
  const out = list.filter((m) => {
    if (q) {
      const hay = [m.name, m.email, m.message, m.channel, m.account?.name, m.account?.email]
        .filter(Boolean)
        .join("\n")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.topic && m.topic !== f.topic) return false;
    if (f.status === "unread" && m.read_at) return false;
    if (f.status === "read" && !m.read_at) return false;
    if (f.provider && (m.account?.provider ?? "") !== f.provider) return false;
    const day = bkkDay(m.created_at);
    if (f.from && day < f.from) return false;
    if (f.to && day > f.to) return false;
    const w = warnings(m);
    switch (f.flag) {
      case "new":
        return w.some((x) => x.startsWith("บัญชีอายุ"));
      case "unconfirmed":
        return !!m.account && !m.account.confirmed;
      case "banned":
        return !!m.account?.banned;
      case "repeat":
        return (m.account?.sent ?? 0) >= REPEAT_SENT;
      case "flagged":
        return !!m.account && w.length > 0;
      case "clean":
        return !!m.account && w.length === 0;
      case "legacy":
        return !m.account;
      default:
        return true;
    }
  });
  const by: Record<InboxQuery["sort"], (a: Message, b: Message) => number> = {
    new: (a, b) => b.created_at.localeCompare(a.created_at),
    old: (a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id,
    name: (a, b) => a.name.localeCompare(b.name, "th"),
    sent: (a, b) => (b.account?.sent ?? 0) - (a.account?.sent ?? 0),
  };
  // ties: newest id first, the same order the SQL returns
  return out.sort((a, b) => by[f.sort](a, b) || b.id - a.id);
}
