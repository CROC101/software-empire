import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { github, REPO } from "../alerts";
import { requireAdmin } from "../guard";
import { pulls, whatsNew, type Change } from "../news";

export const metadata: Metadata = { title: "มีอะไรใหม่ · หลังบ้าน" };

/**
 * The newest 100 closed PRs into main from the GitHub API; null when it did not answer.
 * shortcut: one page of 100, so many closed-unmerged PRs shorten the list; page if it matters.
 */
async function recentChanges(): Promise<Change[] | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100`,
      { cache: "no-store", headers: github(), signal: AbortSignal.timeout(5000) },
    );
    return res.ok ? whatsNew(pulls.parse(await res.json())) : null;
  } catch {
    return null;
  }
}

const day = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });

/** What reached the live site lately: every PR merged into main, grouped by the day it landed. */
export default async function AdminNewsPage() {
  await requireAdmin("/admin/news");
  const changes = await recentChanges();
  const days = new Map<string, Change[]>();
  for (const c of changes ?? []) {
    const d = day.format(new Date(c.mergedAt));
    days.set(d, [...(days.get(d) ?? []), c]);
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Changelog
        </p>
        <h1 className="mt-1 font-heading text-3xl font-black">มีอะไรใหม่</h1>
        <p className="mt-1 text-muted-foreground">
          {changes === null
            ? "โหลดจาก GitHub ไม่สำเร็จ ลองรีเฟรชอีกครั้ง"
            : "ทุกงานที่ merge เข้า main ล่าสุดก่อน ขึ้นเว็บจริงเมื่อ deploy รอบนั้นผ่าน"}
        </p>
      </div>

      {[...days].map(([d, list]) => (
        <section key={d} className="grid gap-2">
          <h2 className="text-sm font-bold text-muted-foreground">{d}</h2>
          <ul className="cw-glass divide-y rounded-2xl px-4">
            {list.map((c) => (
              <li key={c.number} className="flex flex-wrap items-center gap-3 py-3">
                <span
                  className={`w-14 shrink-0 text-xs font-bold ${c.kind === "ใหม่" ? "cw-blue" : "text-muted-foreground"}`}
                >
                  {c.kind}
                </span>
                <span className="min-w-0 flex-1">
                  {c.scope && (
                    <span className="mr-2 font-mono text-xs text-muted-foreground">{c.scope}</span>
                  )}
                  <span className="break-words">{c.title}</span>
                </span>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-sm font-bold cw-blue hover:underline"
                >
                  #{c.number} <ArrowUpRight aria-hidden className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {changes?.length === 0 && (
        <p className="cw-glass rounded-2xl p-4 text-sm text-muted-foreground">
          ยังไม่มีงานที่ merge
        </p>
      )}
    </main>
  );
}
