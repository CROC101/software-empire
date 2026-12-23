import { RollingCounter } from "@empire/ui";
import {
  AlertTriangle,
  ArrowUpRight,
  CircleCheck,
  Flag,
  OctagonAlert,
  Scale,
  UserPlus,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { z } from "zod";
import { appUrl } from "@/lib/apps";
import { CMS_PAGES } from "@/lib/cms";
import { getApps } from "@/lib/site";
import { subsystems } from "@/lib/subsystems";
import { buildAlerts, disputes, probe, recentBackups, recentRuns, REPO } from "./alerts";
import { requireAdmin } from "./guard";
import { compare, kpis } from "./kpis";
import { Trend } from "./trend";

export const metadata: Metadata = {
  title: "ภาพรวมหลังบ้าน",
  robots: { index: false, follow: false },
};

const n = z.coerce.number().catch(0);
// shape of cms.admin_overview() (migration cms_admin_overview); anything missing reads as 0
const overview = z
  .object({
    users: z.object({ total: n, week: n }).catch({ total: 0, week: 0 }),
    community: z
      .object({ members: n, posts: n, reels: n, messages: n, open_reports: n })
      .catch({ members: 0, posts: 0, reels: 0, messages: 0, open_reports: 0 }),
    commerce: z
      .object({ sellers: n, services: n, orders: n, open_orders: n })
      .catch({ sellers: 0, services: 0, orders: 0, open_orders: 0 }),
    canva: z.object({ designs: n }).catch({ designs: 0 }),
    toolboxes: z.object({ favorites: n, people: n }).catch({ favorites: 0, people: 0 }),
    tarot: z.object({ people: n, readings: n }).catch({ people: 0, readings: 0 }),
    stream: z
      .object({ people: n, comments: n, reports: n })
      .catch({ people: 0, comments: 0, reports: 0 }),
    versus: z.object({ pcs: n }).catch({ pcs: 0 }),
    cms: z
      .object({
        pages: z.array(z.object({ app: z.string(), page: z.string(), count: n })).catch([]),
        recent: z
          .array(
            z.object({
              at: z.string(),
              action: z.string(),
              app: z.string(),
              page: z.string(),
              key: z.string(),
              old_value: z.unknown(),
              new_value: z.unknown(),
              actor: z.string().nullable().catch(null),
            }),
          )
          .catch([]),
      })
      .catch({ pages: [], recent: [] }),
  })
  .partial();

// per-app state: dot colour always comes with its word, never colour alone
const DOT: Record<string, string> = {
  open: "bg-success",
  maintenance: "bg-warning",
  off: "bg-destructive",
  building: "bg-muted-foreground",
};
const STATE_LABEL: Record<string, string> = {
  open: "เปิดอยู่",
  maintenance: "ปิดปรับปรุง",
  off: "ปิดอยู่",
  building: "กำลังทำ",
};

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";
const when = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

/** A stored CMS value in a few words, for the change log. */
function brief(v: unknown): string {
  if (!v || typeof v !== "object") return "ค่าเริ่มต้น";
  const o = v as Record<string, unknown>;
  if (typeof o.text === "string") return o.text;
  if (typeof o.n === "number") return o.n.toLocaleString("th-TH");
  if (typeof o.label === "string") return `${o.label} → ${String(o.href)}`;
  if (typeof o.url === "string") return o.url;
  if (typeof o.visible === "boolean")
    return `${o.visible ? "แสดง" : "ซ่อน"} · ลำดับ ${String(o.order)}`;
  return "…";
}

function Stat({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: number;
  hint?: string;
  icon: ReactNode;
}) {
  return (
    <div className="cw-glass flex flex-col gap-2 rounded-xl p-5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden className="cw-blue [&_svg]:size-4">
          {icon}
        </span>
        {label}
      </span>
      <span className="text-4xl font-black">
        <RollingCounter value={value} />
      </span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

/**
 * The back office's front page: real counts from every app's database, which systems are live,
 * what the CMS changes and who changed it. Admins only (requireAdmin + the SQL function itself).
 */
export default async function AdminOverview() {
  const supabase = await requireAdmin("/admin");
  const switches = await getApps();
  const status = new Map(switches.map((a) => [a.slug, a.status]));
  // only apps the owner left open should answer; a closed or maintenance app is down on purpose
  const probed = subsystems.flatMap((s) => {
    const url = appUrl(s.slug);
    return url && !url.startsWith("/") && (status.get(s.slug) ?? "open") === "open"
      ? [{ ...s, url }]
      : [];
  });
  const [{ data, error }, k, al, jobs, backups, down] = await Promise.all([
    supabase.schema("cms").rpc("admin_overview"),
    supabase.schema("hub").rpc("admin_kpis"),
    supabase.schema("hub").rpc("admin_alerts"),
    recentRuns(REPO),
    recentBackups(REPO),
    Promise.all(probed.map(async (s) => ({ slug: s.slug, name: s.name, why: await probe(s.url) }))),
  ]);
  const o = overview.parse(error ? {} : (data ?? {}));
  const kpi = kpis.parse(k.error ? {} : (k.data ?? {}));
  const baht = (satang: number) => Math.round(satang / 100);
  const thb = (satang: number) => `฿${baht(satang).toLocaleString("th-TH")}`;
  const alerts = buildAlerts({
    down: down.flatMap((d) => (d.why ? [{ ...d, why: d.why }] : [])),
    disputes: disputes.parse(al.error ? {} : (al.data ?? {})),
    commerceUrl: appUrl("commerce"),
    jobs: jobs.runs,
    backups,
    // eslint-disable-next-line react-hooks/purity -- a server component renders once per request
    now: Date.now(),
  });
  const users = o.users ?? { total: 0, week: 0 };
  const community = o.community ?? { members: 0, posts: 0, reels: 0, messages: 0, open_reports: 0 };
  const commerce = o.commerce ?? { sellers: 0, services: 0, orders: 0, open_orders: 0 };
  const cms = o.cms ?? { pages: [], recent: [] };
  const communityUrl = appUrl("community");
  const labelOf = (app: string, page: string) =>
    CMS_PAGES.find((p) => p.app === app && p.page === page)?.label ?? page;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-24 sm:px-6">
      <div>
        <p className={`${EYEBROW} cw-blue`}>back office</p>
        <h1 className="pk-depth mt-2 text-4xl font-black sm:text-5xl">ภาพรวมทั้งระบบ</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          ตัวเลขทุกตัวดึงจากฐานข้อมูลจริงตอนเปิดหน้านี้
        </p>
        {(error || k.error || al.error) && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            โหลดตัวเลขไม่สำเร็จ ลองรีเฟรชอีกครั้ง
          </p>
        )}
      </div>

      <section aria-labelledby="ov-alerts" className="cw-glass rounded-xl p-5">
        <h2 id="ov-alerts" className="text-xl font-black">
          ต้องจัดการตอนนี้
        </h2>
        {alerts.length ? (
          <ul className="mt-4 divide-y">
            {alerts.map((a) => (
              <li key={a.key} className="flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className={`[&_svg]:size-5 ${a.level === "critical" ? "text-destructive" : "text-warning"}`}
                >
                  {a.level === "critical" ? <OctagonAlert /> : <AlertTriangle />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    <span className="sr-only">{a.level === "critical" ? "ด่วน: " : "รอดู: "}</span>
                    {a.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                </div>
                <a
                  href={a.href}
                  className="flex shrink-0 items-center gap-1 text-sm font-bold cw-blue hover:underline"
                >
                  {a.action} <ArrowUpRight aria-hidden className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck aria-hidden className="size-4 text-success" />
            ไม่มีอะไรค้าง ทุกระบบตอบ ไม่มีข้อพิพาท งานอัตโนมัติรอบล่าสุดผ่านหมด
          </p>
        )}
        {!jobs.ok && (
          <p className="mt-3 text-xs text-muted-foreground">
            อ่านสถานะงานอัตโนมัติจาก GitHub ไม่ได้ตอนนี้ (อาจโดนจำกัดจำนวนครั้ง)
          </p>
        )}
      </section>

      <section aria-label="ตัวเลขหลัก" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="ยอดขาย 30 วัน (บาท)"
          value={baht(kpi.sales.satang)}
          hint={`${kpi.sales.orders.toLocaleString("th-TH")} ออเดอร์ · ${compare(kpi.sales.satang, kpi.sales.before)}`}
          icon={<Wallet />}
        />
        <Stat
          label="สมาชิกใหม่ 30 วัน"
          value={kpi.signups.count}
          hint={`${compare(kpi.signups.count, kpi.signups.before)} · ทั้งหมด ${users.total.toLocaleString("th-TH")} คน`}
          icon={<UserPlus />}
        />
        <Stat
          label="ข้อพิพาทที่เปิดอยู่"
          value={kpi.disputes}
          hint={kpi.disputes ? "มีออเดอร์รอตัดสินใน Commerce" : "ไม่มีเรื่องค้าง"}
          icon={<Scale />}
        />
        <Stat
          label="รายงานที่รอตรวจ"
          value={community.open_reports}
          hint={community.open_reports ? "มีเรื่องรอดูใน Community" : "ไม่มีเรื่องค้าง"}
          icon={<Flag />}
        />
      </section>

      <section aria-label="แนวโน้ม 30 วัน" className="grid gap-4 lg:grid-cols-2">
        <Trend
          title="ยอดขายรายวัน"
          total={thb(kpi.sales.satang)}
          points={kpi.days.map((d) => ({ day: d.day, value: d.satang }))}
          format={thb}
        />
        <Trend
          title="สมาชิกใหม่รายวัน"
          total={`${kpi.signups.count.toLocaleString("th-TH")} คน`}
          points={kpi.days.map((d) => ({ day: d.day, value: d.signups }))}
          format={(v) => `${v.toLocaleString("th-TH")} คน`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section aria-labelledby="ov-apps" className="cw-glass rounded-xl p-5">
          <h2 id="ov-apps" className="text-xl font-black">
            ระบบย่อย
          </h2>
          <ul className="mt-4 divide-y">
            {subsystems.map((s) => {
              const live = Boolean(appUrl(s.slug));
              // the switch on /admin/system wins over "deployed": a closed app is not live for people
              const state = !live ? "building" : (status.get(s.slug) ?? "open");
              const facts: Record<string, string> = {
                community: `${community.members.toLocaleString("th-TH")} สมาชิก · ${community.posts.toLocaleString("th-TH")} โพสต์ · ${community.reels.toLocaleString("th-TH")} รีลส์ · ${community.messages.toLocaleString("th-TH")} ข้อความ`,
                commerce: `${commerce.sellers.toLocaleString("th-TH")} ผู้ขาย · ${commerce.services.toLocaleString("th-TH")} บริการ · ${commerce.open_orders.toLocaleString("th-TH")}/${commerce.orders.toLocaleString("th-TH")} ออเดอร์ยังไม่จบ`,
                canva: `${(o.canva?.designs ?? 0).toLocaleString("th-TH")} งานออกแบบ`,
                toolboxes: `${(o.toolboxes?.favorites ?? 0).toLocaleString("th-TH")} ดาวจาก ${(o.toolboxes?.people ?? 0).toLocaleString("th-TH")} คน`,
                tarot: `${(o.tarot?.people ?? 0).toLocaleString("th-TH")} คน · เปิดไพ่ ${(o.tarot?.readings ?? 0).toLocaleString("th-TH")} ครั้ง`,
                stream: `${(o.stream?.people ?? 0).toLocaleString("th-TH")} คน · ${(o.stream?.comments ?? 0).toLocaleString("th-TH")} ความเห็น · ถูกรายงาน ${(o.stream?.reports ?? 0).toLocaleString("th-TH")}`,
                versus: `${(o.versus?.pcs ?? 0).toLocaleString("th-TH")} เครื่องที่แชร์ไว้`,
              };
              return (
                <li key={s.slug} className="flex items-center gap-3 py-3">
                  <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${DOT[state]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">
                      {s.name}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {STATE_LABEL[state]}
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {live ? (facts[s.slug] ?? "เปิดใช้แล้ว") : "ยังไม่ได้ deploy"}
                    </p>
                  </div>
                  {live && (
                    <a
                      href={`/go/${s.slug}`}
                      className="flex items-center gap-1 text-sm font-bold cw-blue hover:underline"
                    >
                      เปิด <ArrowUpRight aria-hidden className="size-4" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {communityUrl && community.open_reports > 0 && (
            <a
              href={`${communityUrl}/admin`}
              className="mt-4 inline-flex text-sm font-bold cw-blue hover:underline"
            >
              ไปดูรายงานใน Community →
            </a>
          )}
        </section>

        <section aria-labelledby="ov-cms" className="cw-glass rounded-xl p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ov-cms" className="text-xl font-black">
              เนื้อหาที่แก้ไปแล้ว
            </h2>
            <Link href="/admin/content" className="text-sm font-bold cw-blue hover:underline">
              แก้เนื้อหา →
            </Link>
          </div>
          {cms.pages.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {cms.pages.map((p) => (
                <li key={`${p.app}/${p.page}`}>
                  <Link
                    href={`/admin/content?p=${p.app}/${p.page}`}
                    className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm hover:border-[var(--em-blue-500)]"
                  >
                    <span className="font-mono text-xs text-muted-foreground">{p.app}</span>
                    {labelOf(p.app, p.page)}
                    <span className="font-bold cw-blue">{p.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              ยังไม่ได้แก้อะไร ทุกหน้าใช้ข้อความตั้งต้นในโค้ดอยู่
            </p>
          )}

          <h3 className="mt-6 text-sm font-bold text-muted-foreground">ล่าสุด</h3>
          {cms.recent.length ? (
            <ol className="mt-2 flex flex-col gap-3">
              {cms.recent.map((r, i) => (
                <li
                  key={`${r.at}-${String(i)}`}
                  className="border-l-2 border-[var(--em-blue-500)] pl-3 text-sm"
                >
                  <p>
                    <span className="font-bold">{labelOf(r.app, r.page)}</span>{" "}
                    <span className="font-mono text-xs text-muted-foreground">{r.key}</span>
                  </p>
                  <p className="text-muted-foreground">
                    <span className="line-through decoration-1">{brief(r.old_value)}</span>
                    {" → "}
                    <span className="text-foreground">
                      {r.action === "DELETE" ? "กลับเป็นค่าเริ่มต้น" : brief(r.new_value)}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.actor ?? "ไม่ทราบ"} · {when.format(new Date(r.at))}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">ยังไม่มีการแก้ไข</p>
          )}
        </section>
      </div>
    </main>
  );
}
