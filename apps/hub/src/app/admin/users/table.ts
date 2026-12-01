export type UserRow = {
  id: string;
  email: string | null;
  name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  last_seen: string | null;
  visits_30d: number;
  banned: boolean;
  admin: boolean;
  role: "owner" | "admin" | null;
};

export type Sort = "email" | "last_seen" | "visits_30d" | "created_at";
export type Filter = "all" | "active" | "banned" | "admin";
export const PAGE = 25;

// shortcut: filter, sort and pages run in the browser on the whole admin_users() list; move to SQL when accounts reach thousands
/** Search text and the status filter, both on what the table shows. */
export function matches(r: UserRow, filter: Filter, q: string): boolean {
  if (filter === "active" && r.banned) return false;
  if (filter === "banned" && !r.banned) return false;
  if (filter === "admin" && !r.role) return false;
  return !q || `${r.email ?? ""} ${r.name ?? ""}`.toLowerCase().includes(q);
}

/** desc = newest / most first; empty dates always go last. */
export function compare(sort: Sort, desc: boolean) {
  const key = (r: UserRow) =>
    sort === "last_seen" ? (r.last_seen ?? r.last_sign_in_at) : sort === "email" ? r.email : null;
  return (a: UserRow, b: UserRow) => {
    if (sort === "visits_30d")
      return desc ? b.visits_30d - a.visits_30d : a.visits_30d - b.visits_30d;
    const x = sort === "created_at" ? a.created_at : key(a);
    const y = sort === "created_at" ? b.created_at : key(b);
    if (!x || !y) return x ? -1 : y ? 1 : 0;
    return desc ? y.localeCompare(x) : x.localeCompare(y);
  };
}

/** One page of the list; a page past the end shows the last one (after a filter shrinks it). */
export function paginate<T>(list: T[], page: number, size = PAGE) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const at = Math.min(Math.max(1, page), pages);
  return { rows: list.slice((at - 1) * size, at * size), page: at, pages };
}

/** Quote every cell; a leading = + - @ would run as a formula in Excel / Sheets, so it gets a '. */
const cell = (v: string | number | boolean | null) => {
  const s = v === null ? "" : String(v);
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
};

export const BOM = String.fromCharCode(0xfeff);

export function toCsv(rows: UserRow[]): string {
  const head = ["email", "name", "role", "banned", "last_seen", "visits_30d", "created_at"];
  const body = rows.map((r) =>
    [
      r.email,
      r.name,
      r.role ?? "",
      r.banned,
      r.last_seen ?? r.last_sign_in_at,
      r.visits_30d,
      r.created_at,
    ]
      .map(cell)
      .join(","),
  );
  // BOM so Excel opens Thai names as UTF-8
  return `${BOM}${[head.map(cell).join(","), ...body].join("\r\n")}\r\n`;
}
