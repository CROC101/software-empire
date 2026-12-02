"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import Link from "next/link";
import { useActionState, useDeferredValue, useState } from "react";
import { ConfirmButton } from "../confirm";
import { Toast } from "../toast";
import { changeUser, changeUsers, type UserActionState } from "./actions";
import { compare, type Filter, matches, paginate, type Sort, toCsv, type UserRow } from "./table";

const FILTERS: [Filter, string][] = [
  ["all", "ทั้งหมด"],
  ["active", "ใช้งานได้"],
  ["banned", "ถูกระงับ"],
  ["admin", "แอดมิน"],
];

const when = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});
const show = (iso: string | null) => (iso ? when.format(new Date(iso)) : "–");

function download(rows: UserRow[]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: `users-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Every account: search, filter, sort by any column, pages of 25, CSV of what is shown, and bulk
 * ban / unban / sign out. One row: suspend for days, ban, sign out, give or take admin.
 * The SQL decides who may; this only hides what would be refused (admin rights are the owner's, owners change in SQL).
 */
export function UsersTable({
  rows,
  me,
  owner,
  query: start = "",
}: {
  rows: UserRow[];
  me: string;
  owner: boolean;
  query?: string;
}) {
  const [query, setQuery] = useState(start);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<{ by: Sort; desc: boolean }>({ by: "last_seen", desc: true });
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [state, act, pending] = useActionState<UserActionState, FormData>(changeUser, null);
  const [bulkState, bulkAct, bulkPending] = useActionState<UserActionState, FormData>(
    changeUsers,
    null,
  );
  // a finished bulk action clears the selection (state changes once per submit)
  const [seen, setSeen] = useState(bulkState);
  if (seen !== bulkState) {
    setSeen(bulkState);
    if (bulkState?.ok) setPicked(new Set());
  }

  const q = useDeferredValue(query.trim().toLowerCase());
  const shown = rows.filter((r) => matches(r, filter, q)).sort(compare(sort.by, sort.desc));
  const view = paginate(shown, page);
  const pickable = (r: UserRow) => r.id !== me && r.role !== "owner";
  const onPage = view.rows.filter(pickable);
  const allPicked = onPage.length > 0 && onPage.every((r) => picked.has(r.id));
  const busy = pending || bulkPending;

  const toggle = (ids: string[], on: boolean) =>
    setPicked((p) => {
      const next = new Set(p);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  const sortBy = (by: Sort) => {
    setSort((s) => ({ by, desc: s.by === by ? !s.desc : by !== "email" }));
    setPage(1);
  };
  const head = (by: Sort, label: string, right = false) => (
    <th
      scope="col"
      aria-sort={sort.by === by ? (sort.desc ? "descending" : "ascending") : "none"}
      className={`whitespace-nowrap px-4 py-3 font-semibold ${right ? "text-right" : ""}`}
    >
      <button
        type="button"
        onClick={() => sortBy(by)}
        className="inline-flex min-h-9 items-center gap-1 rounded hover:text-foreground"
      >
        {label}
        {sort.by === by &&
          (sort.desc ? (
            <ArrowDown aria-hidden className="size-3.5" />
          ) : (
            <ArrowUp aria-hidden className="size-3.5" />
          ))}
      </button>
    </th>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="cw-glass flex min-h-11 flex-1 items-center gap-2 rounded-xl px-3 sm:max-w-sm">
          <Search aria-hidden className="size-4 text-muted-foreground" />
          <span className="sr-only">ค้นหาผู้ใช้</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="ค้นหาอีเมลหรือชื่อ"
            className="w-full bg-transparent py-2 text-base outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">แสดง</span>
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as Filter);
              setPage(1);
            }}
            className="cw-glass min-h-11 rounded-xl bg-background px-3 text-sm"
          >
            {FILTERS.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => download(shown)}
          disabled={shown.length === 0}
          className="cw-glass inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold disabled:opacity-50"
        >
          <Download aria-hidden className="size-4" />
          CSV
        </button>
        <p className="text-sm text-muted-foreground">
          {shown.length} จาก {rows.length} บัญชี
        </p>
      </div>
      <Toast state={state} />
      <Toast state={bulkState} />

      {picked.size > 0 && (
        <form
          action={bulkAct}
          className="cw-glass flex flex-wrap items-center gap-2 rounded-xl px-4 py-2"
          aria-label="จัดการหลายบัญชี"
        >
          {[...picked].map((id) => (
            <input key={id} type="hidden" name="targets" value={id} />
          ))}
          <p className="mr-auto text-sm font-semibold">เลือก {picked.size} บัญชี</p>
          <ConfirmButton
            name="kind"
            value="sign_out"
            title={`ออกจากระบบทุกเครื่อง ${String(picked.size)} บัญชี?`}
            body="ทุกบัญชีที่เลือกจะต้องเข้าสู่ระบบใหม่ในทุกเครื่อง"
            disabled={busy}
            className="min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-accent disabled:opacity-50"
          >
            ออกทุกเครื่อง
          </ConfirmButton>
          <button
            type="submit"
            name="kind"
            value="unban"
            disabled={busy}
            className="min-h-9 rounded-lg border px-3 text-xs font-semibold hover:bg-accent disabled:opacity-50"
          >
            ปลดระงับ
          </button>
          <ConfirmButton
            name="kind"
            value="ban"
            typed
            title={`ระงับ ${String(picked.size)} บัญชี?`}
            body="ทุกบัญชีที่เลือกจะถูกออกจากระบบทุกเครื่องและเข้าใช้ไม่ได้จนกว่าจะปลด"
            disabled={busy}
            className="min-h-9 rounded-lg border px-3 text-xs font-semibold text-destructive hover:bg-accent disabled:opacity-50"
          >
            ระงับ
          </ConfirmButton>
          <button
            type="button"
            onClick={() => setPicked(new Set())}
            className="min-h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            ล้าง
          </button>
        </form>
      )}

      <div className="cw-glass relative overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="border-b text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="w-10 py-3 pl-4">
                <input
                  type="checkbox"
                  aria-label="เลือกทุกบัญชีในหน้านี้"
                  checked={allPicked}
                  disabled={onPage.length === 0}
                  onChange={(e) =>
                    toggle(
                      onPage.map((r) => r.id),
                      e.target.checked,
                    )
                  }
                  className="size-4 accent-primary"
                />
              </th>
              {head("email", "ผู้ใช้")}
              <th scope="col" className="px-4 py-3 font-semibold">
                สถานะ
              </th>
              {head("last_seen", "เข้าใช้ล่าสุด")}
              {head("visits_30d", "หน้า 30 วัน", true)}
              {head("created_at", "สมัครเมื่อ")}
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {view.rows.map((r) => (
              <tr key={r.id} className={r.banned ? "opacity-60" : undefined}>
                <td className="py-3 pl-4">
                  {pickable(r) && (
                    <input
                      type="checkbox"
                      aria-label={`เลือก ${r.email ?? "บัญชีนี้"}`}
                      checked={picked.has(r.id)}
                      onChange={(e) => toggle([r.id], e.target.checked)}
                      className="size-4 accent-primary"
                    />
                  )}
                </td>
                <td className="max-w-64 px-4 py-3">
                  <Link
                    href={`/admin/users/${r.id}`}
                    className="block truncate font-semibold hover:underline"
                  >
                    {r.name || "–"}
                  </Link>
                  <span className="block truncate text-xs text-muted-foreground">{r.email}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="flex flex-wrap gap-1">
                    {r.role && (
                      <Tag tone="blue">{r.role === "owner" ? "เจ้าของเว็บ" : "แอดมิน"}</Tag>
                    )}
                    {r.banned ? <Tag tone="red">ระงับ</Tag> : <Tag>ปกติ</Tag>}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  {show(r.last_seen ?? r.last_sign_in_at)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{r.visits_30d}</td>
                <td className="whitespace-nowrap px-4 py-3">{show(r.created_at)}</td>
                <td className="px-4 py-3">
                  {r.id === me || r.role === "owner" ? (
                    <span className="block text-right text-xs text-muted-foreground">
                      {r.id === me ? "บัญชีของคุณ" : "เจ้าของเว็บ"}
                    </span>
                  ) : (
                    <form action={act} className="flex flex-wrap justify-end gap-1">
                      <input type="hidden" name="target" value={r.id} />
                      {!r.banned && (
                        <>
                          <label className="sr-only" htmlFor={`days-${r.id}`}>
                            จำนวนวันที่พัก
                          </label>
                          <select
                            id={`days-${r.id}`}
                            name="days"
                            defaultValue="7"
                            className="min-h-9 rounded-lg border bg-background px-2 text-xs"
                          >
                            <option value="1">1 วัน</option>
                            <option value="7">7 วัน</option>
                            <option value="30">30 วัน</option>
                          </select>
                          <Action kind="suspend" who={r.email} pending={busy} />
                        </>
                      )}
                      <Action kind={r.banned ? "unban" : "ban"} who={r.email} pending={busy} />
                      <Action kind="sign_out" who={r.email} pending={busy} />
                      {owner && (
                        <Action
                          kind={r.admin ? "remove_admin" : "make_admin"}
                          who={r.email}
                          pending={busy}
                        />
                      )}
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="px-4 py-8 text-center text-muted-foreground">ไม่พบผู้ใช้</p>
        )}
      </div>

      {view.pages > 1 && (
        <nav aria-label="หน้าของรายชื่อ" className="flex items-center justify-end gap-2 text-sm">
          <button
            type="button"
            onClick={() => setPage(view.page - 1)}
            disabled={view.page === 1}
            aria-label="หน้าก่อน"
            className="cw-glass inline-flex size-11 items-center justify-center rounded-xl disabled:opacity-40"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <p className="tabular-nums text-muted-foreground" aria-live="polite">
            หน้า {view.page} / {view.pages}
          </p>
          <button
            type="button"
            onClick={() => setPage(view.page + 1)}
            disabled={view.page === view.pages}
            aria-label="หน้าถัดไป"
            className="cw-glass inline-flex size-11 items-center justify-center rounded-xl disabled:opacity-40"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </nav>
      )}
    </div>
  );
}

const LABEL = {
  ban: "ระงับ",
  unban: "ปลดระงับ",
  make_admin: "ตั้งแอดมิน",
  remove_admin: "ถอดแอดมิน",
  suspend: "พัก",
  sign_out: "ออกทุกเครื่อง",
} as const;

/** What each action does, said in the dialog; `typed` ones need DELETE (they lock someone out or hand over the back office). */
const ASK: Record<keyof typeof LABEL, { body: string; typed?: boolean } | null> = {
  ban: { body: "บัญชีนี้จะถูกออกจากระบบทุกเครื่องและเข้าใช้ไม่ได้จนกว่าจะปลด", typed: true },
  unban: null,
  make_admin: {
    body: "บัญชีนี้จะเข้าหลังบ้านได้ทั้งหมด แก้เนื้อหาและจัดการผู้ใช้ได้",
    typed: true,
  },
  remove_admin: { body: "บัญชีนี้จะเข้าหลังบ้านไม่ได้อีก", typed: true },
  suspend: { body: "บัญชีนี้จะถูกออกจากระบบและเข้าใช้ไม่ได้ตามจำนวนวันที่เลือก" },
  sign_out: { body: "บัญชีนี้จะต้องเข้าสู่ระบบใหม่ในทุกเครื่อง" },
};

function Action({
  kind,
  who,
  pending,
}: {
  kind: keyof typeof LABEL;
  who: string | null;
  pending: boolean;
}) {
  const ask = ASK[kind];
  return (
    <ConfirmButton
      name="kind"
      value={kind}
      ask={ask !== null}
      typed={ask?.typed}
      title={`${LABEL[kind]} ${who ?? "บัญชีนี้"}?`}
      body={ask?.body ?? ""}
      disabled={pending}
      className={`min-h-9 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold hover:bg-accent disabled:opacity-50 ${
        kind === "ban" || kind === "suspend" ? "text-destructive" : ""
      }`}
    >
      {LABEL[kind]}
    </ConfirmButton>
  );
}

function Tag({ tone, children }: { tone?: "blue" | "red"; children: string }) {
  const color =
    tone === "blue"
      ? "bg-primary/15 text-primary"
      : tone === "red"
        ? "bg-destructive/15 text-destructive"
        : "bg-muted text-muted-foreground";
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>{children}</span>
  );
}
