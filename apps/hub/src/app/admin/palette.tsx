"use client";

import { FileText, Search, ShoppingBag, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { matchPages, move, type Item } from "./palette-items";
import { adminSearch } from "./search";

const GROUP = { page: "หน้า", user: "ผู้ใช้", order: "คำสั่งซื้อ" } as const;
const ICON = { page: FileText, user: User, order: ShoppingBag } as const;

/** Ctrl+K (⌘K on Mac) anywhere in the back office: jump to a page, an account or an order. */
export function CommandPalette() {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; items: Item[] }>({ q: "", items: [] });
  const [at, setAt] = useState(0);
  const term = q.trim();
  const searching = term.length >= 2 && found.q !== term;
  const items = [...matchPages(q), ...(found.q === term ? found.items : [])];
  const active = Math.min(at, items.length - 1);

  const open = () => {
    setQ("");
    setAt(0);
    dialog.current?.showModal();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (term.length < 2) return;
    // wait for a pause in typing; a late answer for an older term is dropped
    const t = setTimeout(() => {
      void adminSearch(term).then((items) =>
        setFound((f) => (f.q === term ? f : { q: term, items })),
      );
    }, 200);
    return () => clearTimeout(t);
  }, [term]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    dialog.current?.close();
    if (item.href.startsWith("/")) router.push(item.href);
    else window.location.assign(item.href);
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-keyshortcuts="Control+K Meta+K"
        className="cw-glass flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-muted-foreground hover:text-foreground"
      >
        <Search aria-hidden className="size-4" />
        <span>ค้นหา</span>
        <kbd className="hidden rounded border px-1.5 font-mono text-xs sm:inline">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="ค้นหาในหลังบ้าน"
        className="mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-lg rounded-2xl border bg-background p-0 text-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex items-center gap-2 border-b px-4">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input
            role="combobox"
            aria-expanded={items.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
            aria-autocomplete="list"
            aria-label="ค้นหาหน้า อีเมล ชื่อ หรือเลขคำสั่งซื้อ"
            placeholder="หน้า อีเมล ชื่อ หรือเลขคำสั่งซื้อ"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setAt(move(active, e.key === "ArrowDown" ? 1 : -1, items.length));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(items[active]);
              }
            }}
            className="min-h-12 w-full bg-transparent text-base outline-none"
          />
        </div>
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="ผลการค้นหา"
          className="max-h-[50vh] overflow-y-auto p-2"
        >
          {items.map((item, i) => {
            const Icon = ICON[item.group];
            const first = i === 0 || items[i - 1]?.group !== item.group;
            return (
              <li key={`${item.group}-${item.id}`} role="presentation">
                {first && (
                  <p aria-hidden className="px-3 pb-1 pt-2 text-xs font-bold text-muted-foreground">
                    {GROUP[item.group]}
                  </p>
                )}
                <div
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => go(item)}
                  onMouseMove={() => i !== active && setAt(i)}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 ${
                    i === active ? "bg-accent" : ""
                  }`}
                >
                  <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {item.label}
                  </span>
                  <span className="max-w-[45%] truncate font-mono text-xs text-muted-foreground">
                    {item.hint}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <p role="status" className="border-t px-4 py-2 text-xs text-muted-foreground">
          {searching
            ? "กำลังค้นหา…"
            : items.length === 0
              ? "ไม่พบ ลองพิมพ์อีเมล ชื่อ หรือเลขคำสั่งซื้อ"
              : "↑ ↓ เลือก · Enter ไป · Esc ปิด"}
        </p>
      </dialog>
    </>
  );
}
