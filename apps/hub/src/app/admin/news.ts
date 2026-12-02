import { z } from "zod";

export const pulls = z.array(
  z.object({
    number: z.number(),
    title: z.string(),
    html_url: z.string(),
    merged_at: z.string().nullable(),
    user: z.object({ login: z.string() }).nullable().catch(null),
  }),
);
export type Pull = z.infer<typeof pulls>[number];

export type Change = {
  number: number;
  /** "ใหม่" (feat), "แก้" (fix), "อื่น ๆ" (docs, refactor, ci, ...) */
  kind: string;
  /** the app or area from "feat(hub): ...", null without one */
  scope: string | null;
  title: string;
  url: string;
  mergedAt: string;
};

const KIND: Record<string, string> = { feat: "ใหม่", fix: "แก้" };
const CONVENTIONAL = /^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/;

/** What reached main, newest first: merged PRs only, dependency bumps left out. */
export function whatsNew(list: Pull[]): Change[] {
  return list
    .filter((p): p is Pull & { merged_at: string } => p.merged_at !== null)
    .filter((p) => !p.user?.login.startsWith("dependabot") && !p.title.startsWith("chore(deps"))
    .sort((a, b) => b.merged_at.localeCompare(a.merged_at))
    .map((p) => {
      const m = CONVENTIONAL.exec(p.title);
      return {
        number: p.number,
        kind: KIND[m?.[1] ?? ""] ?? "อื่น ๆ",
        scope: m?.[2] ?? null,
        title: m?.[3] ?? p.title,
        url: p.html_url,
        mergedAt: p.merged_at,
      };
    });
}
