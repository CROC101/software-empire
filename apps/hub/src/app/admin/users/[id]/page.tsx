import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Flag,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { appUrl } from "@/lib/apps";
import { when } from "../../changes";
import { requireAdmin } from "../../guard";
import { RevealContact } from "./reveal-contact";
import { describe, timeline, type Tone } from "./timeline";

export const metadata: Metadata = { title: "ไทม์ไลน์ผู้ใช้ · หลังบ้าน" };

const ICON = { signup: UserPlus, order: ShoppingBag, report: Flag, admin: ShieldCheck } as const;
const DOT: Record<Tone, string> = {
  plain: "bg-muted-foreground",
  blue: "bg-primary",
  warn: "bg-amber-500",
  bad: "bg-destructive",
};

export default async function UserTimelinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await requireAdmin(`/admin/users/${id}`);
  const { data } = await supabase.schema("hub").rpc("admin_timeline", { target: id });
  if (data === null) notFound();
  const parsed = timeline.safeParse(data);
  if (!parsed.success) {
    return <p className="mx-auto max-w-3xl px-4 pt-6 text-destructive">โหลดไทม์ไลน์ไม่สำเร็จ</p>;
  }
  const { user, events } = parsed.data;
  const shop = appUrl("commerce");
  const count = (prefix: string) => events.filter((e) => e.kind.startsWith(prefix)).length;

  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <Link
        href="/admin/users"
        className="flex min-h-10 w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" /> ผู้ใช้ทั้งหมด
      </Link>
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Timeline
        </p>
        <h1 className="mt-1 break-words font-heading text-3xl font-black">
          {user.name || user.email || "บัญชีนี้"}
        </h1>
        <RevealContact target={user.id} masked={user.email} />
        <p className="mt-3 flex flex-wrap gap-2 text-sm">
          {user.banned && (
            <span className="flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 font-semibold text-destructive">
              <Ban aria-hidden className="size-3.5" /> ถูกระงับอยู่
            </span>
          )}
          <span className="text-muted-foreground">
            ล็อกอินล่าสุด{" "}
            {user.last_sign_in_at ? when.format(new Date(user.last_sign_in_at)) : "ยังไม่เคย"}
          </span>
        </p>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        {(
          [
            ["คำสั่งซื้อ", count("order_")],
            ["ถูกรายงาน", count("report_received")],
            ["แอดมินจัดการ", count("admin_")],
          ] as const
        ).map(([label, n]) => (
          <div key={label} className="cw-glass rounded-xl p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-black tabular-nums">{n.toLocaleString("th-TH")}</dd>
          </div>
        ))}
      </dl>

      <ol aria-label="เหตุการณ์ ใหม่สุดก่อน" className="grid gap-1 border-l pl-5">
        {events.map((e) => {
          const d = describe(e);
          const group = e.kind.startsWith("order_")
            ? "order"
            : e.kind.startsWith("report_")
              ? "report"
              : e.kind.startsWith("admin_")
                ? "admin"
                : "signup";
          const Icon = ICON[group];
          const href = group === "order" && shop && e.ref ? `${shop}/orders/${e.ref}` : null;
          return (
            <li key={`${e.kind}-${e.ref ?? e.at}`} className="relative py-2">
              <span
                aria-hidden
                className={`absolute -left-[25px] top-4 size-2.5 rounded-full ring-4 ring-background ${DOT[d.tone]}`}
              />
              <time dateTime={e.at} className="text-xs tabular-nums text-muted-foreground">
                {when.format(new Date(e.at))}
              </time>
              <p className="flex items-start gap-2 font-semibold">
                <Icon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
                {href ? (
                  <a href={href} className="break-words hover:underline">
                    {d.title}
                    <ArrowUpRight aria-hidden className="ml-0.5 inline size-3.5" />
                  </a>
                ) : (
                  <span className="break-words">{d.title}</span>
                )}
              </p>
              {d.detail && (
                <p className="break-words pl-6 text-sm text-muted-foreground">{d.detail}</p>
              )}
            </li>
          );
        })}
      </ol>
      {events.length >= 200 && (
        <p className="text-sm text-muted-foreground">แสดง 200 เหตุการณ์ล่าสุด</p>
      )}
    </main>
  );
}
