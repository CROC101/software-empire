import { z } from "zod";

const n = z.coerce.number().catch(0);

/** Shape of hub.admin_alerts() (migration hub_admin_alerts): disputes waiting, oldest first. */
export const disputes = z.object({
  disputes: n,
  oldest: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        satang: n,
        since: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});
export type Disputes = z.infer<typeof disputes>;

/** GitHub Actions workflows whose last run on main must be green (deploys, backups, the DB). */
export const WATCHED = ["deploy", "backup", "keep-alive", "database"];

const runs = z.object({
  workflow_runs: z
    .array(
      z.object({
        name: z.string(),
        status: z.string(),
        conclusion: z.string().nullable(),
        html_url: z.string(),
        created_at: z.string(),
      }),
    )
    .catch([]),
});
export type Run = z.infer<typeof runs>["workflow_runs"][number];

export type Alert = {
  key: string;
  level: "critical" | "warning";
  title: string;
  detail: string;
  /** where the fix is: the order to settle, the failed run, the app switch */
  href: string;
  action: string;
};

/** The newest finished run per watched workflow that ended badly (runs arrive newest first). */
export function failedJobs(list: Run[]): Run[] {
  const latest = new Map<string, Run>();
  for (const r of list)
    if (WATCHED.includes(r.name) && r.status === "completed" && !latest.has(r.name))
      latest.set(r.name, r);
  return [...latest.values()].filter(
    (r) => r.conclusion === "failure" || r.conclusion === "timed_out",
  );
}

const DAY = 86_400_000;
/** "รอ 3 วัน" / "รอไม่ถึงวัน" from the moment the dispute was opened. */
export function waited(since: string | null, now: number): string {
  if (!since) return "ไม่ทราบว่ารอมานานเท่าไร";
  const days = Math.floor((now - Date.parse(since)) / DAY);
  return days < 1 ? "รอไม่ถึงวัน" : `รอ ${days.toLocaleString("th-TH")} วัน`;
}

/** Everything the owner should act on now, worst first. Each alert links straight to its fix. */
export function buildAlerts(input: {
  down: { slug: string; name: string; why: string }[];
  disputes: Disputes;
  /** commerce app URL; unset = commerce not deployed, so link nowhere outside */
  commerceUrl: string | undefined;
  jobs: Run[];
  now: number;
}): Alert[] {
  const out: Alert[] = input.down.map((d) => ({
    key: `down-${d.slug}`,
    level: "critical",
    title: `${d.name} ไม่ตอบ`,
    detail: d.why,
    href: "/admin/system",
    action: "ดูสวิตช์ระบบ",
  }));
  for (const j of failedJobs(input.jobs))
    out.push({
      key: `job-${j.name}`,
      level: "critical",
      title: `งาน ${j.name} ล้มเหลว`,
      detail: `รอบล่าสุดเมื่อ ${j.created_at.slice(0, 10)}`,
      href: j.html_url,
      action: "เปิด log",
    });
  const extra = input.disputes.disputes - input.disputes.oldest.length;
  for (const d of input.disputes.oldest)
    out.push({
      key: `dispute-${d.id}`,
      level: "warning",
      title: `ข้อพิพาท: ${d.title}`,
      detail: `฿${Math.round(d.satang / 100).toLocaleString("th-TH")} · ${waited(d.since, input.now)}`,
      href: input.commerceUrl ? `${input.commerceUrl}/orders/${d.id}` : "/admin",
      action: "ตัดสิน",
    });
  if (extra > 0)
    out.push({
      key: "dispute-more",
      level: "warning",
      title: `ข้อพิพาทอีก ${extra.toLocaleString("th-TH")} เรื่อง`,
      detail: "ดูทั้งหมดในหน้าออเดอร์ของ Commerce",
      href: input.commerceUrl ? `${input.commerceUrl}/orders` : "/admin",
      action: "ดูทั้งหมด",
    });
  return out;
}

/** One HEAD request per live app; a 5xx, a timeout or no answer counts as down. */
export async function probe(url: string, timeoutMs = 5000): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.status >= 500 ? `ตอบ HTTP ${String(res.status)}` : null;
  } catch (e) {
    return e instanceof Error && e.name === "TimeoutError"
      ? `ไม่ตอบใน ${String(timeoutMs / 1000)} วินาที`
      : "เชื่อมต่อไม่ได้";
  }
}

/**
 * Recent runs on main from the public GitHub API (no token: the repo is public).
 * shortcut: unauthenticated = 60 requests an hour per IP and Workers share IPs, so a refusal
 * reads as "no failed jobs"; add a read-only token secret when it starts missing failures.
 */
export async function recentRuns(repo: string): Promise<{ runs: Run[]; ok: boolean }> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/actions/runs?branch=main&per_page=50&exclude_pull_requests=true`,
      {
        cache: "no-store",
        headers: { accept: "application/vnd.github+json", "user-agent": "crocwork-hub" },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) return { runs: [], ok: false };
    return { runs: runs.parse(await res.json()).workflow_runs, ok: true };
  } catch {
    return { runs: [], ok: false };
  }
}
