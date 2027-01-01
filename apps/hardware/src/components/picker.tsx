import { ArrowLeft } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { cn, Input } from "@empire/ui";
import { check, fits, type Build, type SLOTS } from "@/lib/build";
import type { Part } from "@/lib/data";
import { compareHash } from "@/lib/route";
import { brief, search, title } from "@/lib/specs";
import { useList } from "@/lib/use-list";
import { ListState } from "./list-state";

const PAGE = 40;

// On a phone the list replaces the parts further down the page, so bring its head back into view.
const reveal = (heading: HTMLHeadingElement | null) => {
  heading?.focus({ preventScroll: true });
  heading?.parentElement?.scrollIntoView({ block: "nearest" });
};

export function Picker({
  slot: { slot, kind, label },
  build,
  onPick,
  onBack,
}: {
  slot: (typeof SLOTS)[number];
  build: Build;
  onPick: (part: Part) => void;
  onBack: () => void;
}) {
  const { list, failed, retry } = useList(kind);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const words = useDeferredValue(query);
  const part = build[slot];

  const ok = useMemo(
    () => new Set((list ?? []).filter((p) => fits(build, slot, p as never))),
    [list, build, slot],
  );
  const found = useMemo(
    () => search<Part>(list ?? [], words).filter((p) => !only || ok.has(p as never)),
    [list, words, only, ok],
  );
  const why = (p: Part) =>
    check({ ...build, [slot]: p }).find((c) => c.level === "bad" && c.slots.includes(slot))?.text;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid gap-3 border-b border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] p-4">
        <div className="flex scroll-mt-20 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="กลับไปรายการชิ้นส่วน"
            className="-ml-2 grid size-9 place-items-center rounded-lg transition-colors hover:bg-[var(--muted)]"
          >
            <ArrowLeft size={18} strokeWidth={1.5} aria-hidden />
          </button>
          <h2 ref={reveal} tabIndex={-1} className="flex-1 font-semibold outline-none">
            เลือก{label}
          </h2>
          {part && (
            <a
              href={compareHash(kind, [part.id])}
              className="text-sm text-[var(--primary)] underline-offset-4 hover:underline"
            >
              เทียบสเป็กตัวนี้
            </a>
          )}
        </div>
        <Input
          type="search"
          aria-label={`ค้นหา${label}`}
          placeholder="ค้นหายี่ห้อหรือรุ่น"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE);
          }}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={only}
            onChange={(e) => setOnly(e.target.checked)}
            className="size-4 accent-[var(--primary)]"
          />
          เฉพาะที่ใส่กับชุดนี้ได้
          <span className="ml-auto tabular-nums text-[var(--muted-foreground)]">
            {list && `${found.length.toLocaleString("en-US")} รุ่น`}
          </span>
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {!list ? (
          <div className="px-2">
            <ListState failed={failed} retry={retry} />
          </div>
        ) : found.length === 0 ? (
          <p className="px-2 py-6 text-sm text-[var(--muted-foreground)]">
            ไม่พบรุ่นที่ตรง ลองคำสั้นลง หรือปิดตัวกรองที่ใส่ได้
          </p>
        ) : (
          <ul>
            {found.slice(0, shown).map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onPick(p)}
                  aria-current={p.id === part?.id || undefined}
                  className={cn(
                    "grid min-h-14 w-full content-center gap-0.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-[var(--muted)]",
                    p.id === part?.id &&
                      "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent)]",
                  )}
                >
                  <span className="text-sm">{title(p)}</span>
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      p.id !== part?.id && "text-[var(--muted-foreground)]",
                    )}
                  >
                    {brief(kind, p)}
                  </span>
                  {!ok.has(p as never) && (
                    <span className="text-xs text-[var(--destructive)]">{why(p)}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
        {found.length > shown && (
          <button
            type="button"
            onClick={() => setShown(shown + PAGE)}
            className="mt-1 h-10 w-full rounded-lg text-sm text-[var(--primary)] transition-colors hover:bg-[var(--muted)]"
          >
            แสดงเพิ่ม
          </button>
        )}
      </div>
    </div>
  );
}
