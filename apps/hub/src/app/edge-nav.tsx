"use client";

import { LineSidebar, useSectionSpy } from "@empire/ui";
import { useCallback, useRef, useState, type CSSProperties } from "react";
import { CHAPTERS } from "@/lib/chapters";
import { LineHouse } from "./house/line-house";

/**
 * Desktop only: touch the screen's left edge and the page's sections slide out as a list whose
 * lines lean toward the pointer (LineSidebar); the section on screen is lit, and so is the window
 * of its chapter in the small house on top. It slides back when the pointer leaves. Keyboard users
 * reach the same places through the header nav.
 */
export function EdgeNav({ items }: { items: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>();
  const panel = useRef<HTMLElement>(null);

  // the section crossing the middle of the screen is the one being read
  const ids = items.flatMap((i) => (i.href.startsWith("#") ? [i.href.slice(1)] : []));
  const onEnter = useCallback((id: string) => setActive(`#${id}`), []);
  useSectionSpy(ids, "-50% 0px -50% 0px", onEnter);
  // the chapter whose row stands last above the lit one; before the first you are on the tour
  const above = items.slice(0, items.findIndex((i) => i.href === active) + 1).map((i) => i.href);
  const here = [...CHAPTERS].reverse().find((c) => above.includes(`#${c.id}`));

  return (
    <div
      className="fixed inset-y-0 left-0 z-40 hidden lg:pointer-fine:block"
      onPointerLeave={() => setOpen(false)}
    >
      {/* the hot strip along the edge */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 w-3"
        onPointerEnter={() => {
          // a list longer than the screen opens at the row being read
          const row = panel.current?.querySelector("[aria-current]")?.getBoundingClientRect();
          if (row) panel.current?.scrollBy(0, row.top - innerHeight / 2);
          setOpen(true);
        }}
      />
      <nav
        ref={panel}
        aria-label="ไปยังส่วนต่าง ๆ ของหน้า"
        aria-hidden={!open}
        inert={!open}
        className={`absolute top-1/2 left-0 max-h-[86svh] w-80 -translate-y-1/2 overflow-x-hidden overflow-y-auto rounded-r-xl border bg-background py-1 pr-6 pl-2 [scrollbar-width:none] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0"
        }`}
      >
        <div className="flex h-24 items-end gap-4 px-3 pt-4 pb-2">
          <LineHouse lit={here?.room ?? "hall"} />
          <p className="pb-1 text-sm leading-snug text-muted-foreground">
            ตอนนี้อยู่ที่
            <span className="block font-semibold text-foreground">{here?.short ?? "ในบ้าน"}</span>
          </p>
        </div>
        <LineSidebar
          items={items}
          activeHref={active}
          showIndex={false}
          style={{ "--ls-marker": "36px", "--ls-gap": "4px", "--ls-shift": "0px" } as CSSProperties}
          className="edge-nav"
        />
      </nav>
    </div>
  );
}
