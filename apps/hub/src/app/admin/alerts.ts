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
        id: z.number(),
        name: z.string(),
        /** ".github/workflows/x.yml"; Dependabot's own update runs are "dynamic/..." */
        path: z.string(),
        status: z.string(),
        conclusion: z.string().nullable(),
        html_url: z.string(),
        created_at: z.string(),
      }),
    )
    .catch([]),
});
export type Run = z.infer<typeof runs>["workflow_runs"][number];

const artifacts = z.object({
  artifacts: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        size_in_bytes: z.number(),
        expired: z.boolean(),
        created_at: z.string(),
        expires_at: z.string(),
        workflow_run: z.object({ id: z.number() }).nullable().catch(null),
      }),
    )
    .catch([]),
});
export type Backup = z.infer<typeof artifacts>["artifacts"][number];

/** backup.yml runs nightly; past this with no new file, a night was missed (failed or skipped). */
export const BACKUP_MAX_AGE = 30 * 3_600_000;

/** The encrypted dumps backup.yml uploads, newest first; other artifacts and expired ones dropped. */
export function backupFiles(list: Backup[]): Backup[] {
  return list
    .filter((a) => a.name.startsWith("backup-") && !a.expired)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** The newest backup is missing or too old. A green backup run is not proof: no secrets = no file. */
export function staleBackup(list: Backup[], now: number): boolean {
  const newest = backupFiles(list)[0];
  return !newest || now - Date.parse(newest.created_at) > BACKUP_MAX_AGE;
}

export type Alert = {
  key: string;
  level: "critical" | "warning";
  title: string;
  detail: string;
  /** where the fix is: the order to settle, the failed run, the app switch */
  href: string;
  action: string;
};

export const failed = (r: Run) => r.conclusion === "failure" || r.conclusion === "timed_out";

/** The newest finished run of each of our workflows (runs arrive newest first). */
export function latestRuns(list: Run[]): Run[] {
  const latest = new Map<string, Run>();
  for (const r of list)
    if (r.path.startsWith(".github/") && r.status === "completed" && !latest.has(r.name))
      latest.set(r.name, r);
  return [...latest.values()];
}

/** The newest finished run per watched workflow that ended badly. */
export function failedJobs(list: Run[]): Run[] {
  return latestRuns(list).filter((r) => WATCHED.includes(r.name) && failed(r));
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
  /** null = GitHub did not answer, so say nothing rather than cry wolf */
  backups: Backup[] | null;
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
      href: "/admin/jobs",
      action: "ดูและรันใหม่",
    });
  if (input.backups && staleBackup(input.backups, input.now)) {
    const newest = backupFiles(input.backups)[0];
    out.push({
      key: "backup-stale",
      level: "critical",
      title: "ไม่มีข้อมูลสำรองใหม่เกิน 30 ชม.",
      detail: newest ? `ไฟล์ล่าสุด ${newest.created_at.slice(0, 10)}` : "ยังไม่มีไฟล์สำรองเลย",
      href: "/admin/backups",
      action: "ดูและสำรองตอนนี้",
    });
  }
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

export const REPO = "CROC101/software-empire";

/** Headers for the GitHub API; GITHUB_ACTIONS_TOKEN (hub Worker secret) lifts the rate limit. */
export function github(token = process.env.GITHUB_ACTIONS_TOKEN): Record<string, string> {
  return {
    accept: "application/vnd.github+json",
    "user-agent": "crocwork-hub",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
}

/** Backup files as GitHub lists them (newest 100 artifacts of the repo); null when it did not answer. */
export async function recentBackups(repo: string): Promise<Backup[] | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/artifacts?per_page=100`, {
      cache: "no-store",
      headers: github(),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? backupFiles(artifacts.parse(await res.json()).artifacts) : null;
  } catch {
    return null;
  }
}

/**
 * Recent runs on main from the GitHub API (works without a token: the repo is public).
 * shortcut: without GITHUB_ACTIONS_TOKEN it is 60 requests an hour per IP and Workers share IPs,
 * so a refusal reads as "no failed jobs"; the token fixes it.
 */
export async function recentRuns(repo: string): Promise<{ runs: Run[]; ok: boolean }> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/actions/runs?branch=main&per_page=50&exclude_pull_requests=true`,
      {
        cache: "no-store",
        headers: github(),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) return { runs: [], ok: false };
    return { runs: runs.parse(await res.json()).workflow_runs, ok: true };
  } catch {
    return { runs: [], ok: false };
  }
}
