export type Item = {
  id: string;
  group: "page" | "user" | "order";
  label: string;
  hint: string;
  href: string;
};

/** The back office pages, found by Thai label or by path (Latin words like "users", "log"). */
export const PAGES: Item[] = (
  [
    ["/admin", "ภาพรวม"],
    ["/admin/content", "เนื้อหา"],
    ["/admin/live", "แก้บนหน้าจริง"],
    ["/admin/users", "ผู้ใช้"],
    ["/admin/stats", "สถิติ"],
    ["/admin/system", "ระบบ"],
    ["/admin/jobs", "งานเบื้องหลัง"],
    ["/admin/backups", "สำรองข้อมูล"],
    ["/admin/news", "มีอะไรใหม่"],
    ["/admin/inbox", "ข้อความ"],
    ["/admin/flags", "แฟล็ก"],
    ["/admin/log", "บันทึก"],
  ] as const
).map(([href, label]) => ({ id: href, group: "page", label, hint: href, href }));

export function matchPages(q: string): Item[] {
  const t = q.trim().toLowerCase();
  return t ? PAGES.filter((p) => `${p.label} ${p.href}`.toLowerCase().includes(t)) : PAGES;
}

/** Arrow keys wrap round the list; an empty list has no active row. */
export function move(at: number, by: number, count: number): number {
  return count ? (at + by + count) % count : -1;
}
