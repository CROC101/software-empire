import { Plus, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { CmsContent } from "@empire/core/cms";
import { Button, cn, Input } from "@empire/ui";
import { SLOTS, type Slot } from "@/lib/build";
import type { Kind, Part } from "@/lib/data";
import { compareHash, MAX } from "@/lib/route";
import { beats, best, brief, KINDS, search, show, SPECS, title } from "@/lib/specs";
import { useList } from "@/lib/use-list";
import { ShopLink } from "./ads";
import { Lineup } from "./lineup";
import { ListState } from "./list-state";

/** What a list opens with: well known models that differ enough to be worth reading. */
export const FIRST: Record<Kind, string[]> = {
  laptop: ["lenovo-thinkpad-t14-gen-3", "framework-laptop-13", "dell-xps-15-9520"],
  desktop: ["dell-optiplex-7000", "minisforum-um690", "intel-nuc12wshi5"],
  cpu: ["7ab840c3", "09086e21", "fe2cf1aa"],
  gpu: ["1d98afc3", "5a7bb041", "1487a153"],
  board: ["265100d3", "c5644c26", "f24caa89"],
  ram: ["3a994414", "51d14f6b", "3400d8e0"],
  ssd: ["060a50e7", "bfc7e304", "3d3d29e2"],
  psu: ["11449671", "3cb3a850", "15681140"],
  cooler: ["5b1076f9", "7ff0c85c", "55036bf4"],
  case: ["73ae628d", "1f0f0b1f", "abd24b5b"],
  fan: ["cdddc308", "a6cf921a", "8ae5f7d9"],
  monitor: ["1d1d3e44", "9b36cb68"],
  keyboard: ["245b5474", "ca0af0ad", "caf92afb"],
  mouse: ["fb841758", "50a10fe4", "5e1efda4"],
  headphones: ["1b40df25", "75973954", "d072078d"],
  speaker: ["2331db01", "26728a9c", "0e0a0a1b"],
  webcam: ["5ce7285a", "48d16a91", "eb1ad3e3"],
  mic: ["2076877b", "8e17e10b", "6dadaf2c"],
  mousepad: ["a73b842e", "ae3e9f6e", "a0811bc8"],
  desk: ["f22e6283", "d68d5988", "000b14fa"],
  chair: ["b3f43333", "2437c927", "b61d072b"],
};

const go = (kind: Kind, items: Part[]) => {
  location.hash = compareHash(
    kind,
    items.map((p) => p.id),
  );
};
const line = "border-[color-mix(in_oklab,var(--foreground)_8%,transparent)]";

export function Compare({
  kind,
  ids,
  cms,
  onUse,
}: {
  kind: Kind;
  ids: string[];
  cms: CmsContent;
  onUse: (slot: Slot, part: Part) => void;
}) {
  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">เทียบสเป็ก</h1>
      <nav aria-label="ประเภท" className="mt-4 flex gap-1 overflow-x-auto pb-2 lg:flex-wrap">
        {KINDS.map((k) => (
          <a
            key={k.kind}
            href={compareHash(k.kind, [])}
            aria-current={k.kind === kind ? "page" : undefined}
            className={cn(
              "flex h-9 shrink-0 items-center rounded-lg px-3 text-sm transition-colors hover:bg-[var(--muted)]",
              k.kind === kind &&
                "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent)]",
            )}
          >
            {k.label}
          </a>
        ))}
      </nav>
      <Table key={kind} kind={kind} ids={ids} cms={cms} onUse={onUse} />
    </div>
  );
}

function Table({
  kind,
  ids,
  cms,
  onUse,
}: {
  kind: Kind;
  ids: string[];
  cms: CmsContent;
  onUse: (slot: Slot, part: Part) => void;
}) {
  const got = useList(kind);
  const list: Part[] | null = got.list;
  const specs = SPECS[kind];
  const [picked, setPicked] = useState<string>();
  const label = KINDS.find((k) => k.kind === kind)?.label ?? "";
  const slot = SLOTS.find((s) => s.kind === kind)?.slot;

  const items = useMemo(() => {
    if (!list) return [];
    const byId = (want: string[]) => want.flatMap((id) => list.find((p) => p.id === id) ?? []);
    const asked = byId(ids);
    if (asked.length) return asked;
    return byId(FIRST[kind]);
  }, [list, ids, kind]);

  if (!list) return <ListState failed={got.failed} retry={got.retry} />;

  // the chart opens on the first row these items have numbers for
  const numeric = specs.filter((s) => s.better && items.some((p) => typeof s.get(p) === "number"));
  const main = numeric.find((s) => s.key === picked) ?? numeric[0];
  return (
    <>
      {/* computers in the list carry no shape to draw */}
      {kind !== "laptop" && kind !== "desktop" && <Lineup kind={kind} parts={items} />}
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {main && <Chart spec={main} items={items} list={list} label={label} />}
        <Finder
          kind={kind}
          list={list}
          items={items}
          label={label}
          onAdd={(part) => go(kind, [...items, part])}
        />
      </div>

      <div className="relative mt-8 overflow-x-auto">
        <table className="w-full min-w-[36rem] table-fixed border-collapse text-sm">
          <caption className="sr-only">สเป็กทีละข้อของ{label}ที่เลือก</caption>
          <thead>
            <tr className={cn("border-b align-top", line)}>
              <th className="sticky left-0 z-10 w-32 bg-[var(--background)] py-3 pr-4 text-left font-normal text-[var(--muted-foreground)] lg:w-60">
                กดชื่อสเป็กเพื่อดูเป็นกราฟ
              </th>
              {items.map((p) => (
                <th key={p.id} scope="col" className="px-3 py-3 text-left font-semibold">
                  <div className="flex items-start gap-1">
                    <span className="flex-1 break-words">{title(p)}</span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          go(
                            kind,
                            items.filter((q) => q !== p),
                          )
                        }
                        aria-label={`เอา ${title(p)} ออก`}
                        className="-mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]"
                      >
                        <X size={16} strokeWidth={1.5} aria-hidden />
                      </button>
                    )}
                  </div>
                  <ShopLink cms={cms} name={title(p)} />
                  {slot && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      onClick={() => onUse(slot, p)}
                    >
                      ใส่ในชุดที่ประกอบ
                    </Button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {specs.map((s) => {
              const wins = best(s, items);
              const chart = numeric.includes(s);
              return (
                <tr key={s.key} className={cn("border-b", line, s === main && "bg-[var(--muted)]")}>
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-10 py-0 pr-4 text-left font-normal text-[var(--muted-foreground)]",
                      s === main ? "bg-[var(--muted)]" : "bg-[var(--background)]",
                    )}
                  >
                    {chart ? (
                      <button
                        type="button"
                        aria-pressed={s === main}
                        onClick={() => setPicked(s.key)}
                        className="min-h-11 w-full px-2 py-2 text-left underline-offset-4 hover:text-[var(--foreground)] hover:underline aria-pressed:text-[var(--foreground)]"
                      >
                        {s.label}
                        {s.calc && " *"}
                      </button>
                    ) : (
                      <span className="block px-2 py-3">{s.label}</span>
                    )}
                  </th>
                  {items.map((p, i) => {
                    const value = s.get(p);
                    return (
                      <td
                        key={p.id}
                        className={cn(
                          "break-words px-3 py-2 tabular-nums",
                          value === null && "text-[var(--muted-foreground)]",
                          wins[i] && "font-semibold text-[var(--primary)]",
                        )}
                      >
                        {show(value, s.unit)}
                        {wins[i] && <span className="sr-only"> ดีที่สุดในแถว</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid max-w-[70ch] gap-2 text-sm text-[var(--muted-foreground)]">
        {specs.some((s) => s.calc) && (
          <p>* คำนวณจากสเป็กของผู้ผลิต ไม่ใช่ผลทดสอบ ใช้เทียบรุ่นตระกูลเดียวกันได้ดีกว่าข้ามค่าย</p>
        )}
        {(kind === "laptop" || kind === "desktop") && (
          <p>
            ข้อมูลรุ่นนี้มาจากเครื่องที่ผู้ใช้ Linux ส่งรายงานเข้ามา รุ่นหนึ่งขายหลายสเป็ก
            ค่าที่เห็นคือค่าสูงสุดที่พบ มีรุ่นถึงปี 2024 เครื่องที่ขายในไทยอาจต่างออกไป
          </p>
        )}
      </div>
    </>
  );
}

function Chart({
  spec,
  items,
  list,
  label,
}: {
  spec: (typeof SPECS)["cpu"][number];
  items: Part[];
  list: Part[];
  label: string;
}) {
  const known = useMemo(
    () =>
      list
        .map((p) => spec.get(p))
        .filter((v) => typeof v === "number")
        .sort((a, b) => a - b),
    [list, spec],
  );
  const middle = known[Math.floor(known.length / 2)] ?? 0;
  const values = items.map((p) => spec.get(p)).map((v) => (typeof v === "number" ? v : null));
  const top = Math.max(middle, ...values.map((v) => v ?? 0)) || 1;
  const wins = best(spec, items);
  return (
    <figure className="min-w-0">
      <figcaption>
        <h2 className="text-lg font-semibold">
          {spec.label}
          {spec.calc && " *"}
        </h2>
        <p className="text-sm text-[var(--muted-foreground)]">
          {spec.better === "low" ? "ยิ่งน้อยยิ่งดี" : "ยิ่งมากยิ่งดี"} เส้นตั้งคือค่ากลางของ{label}{" "}
          {known.length.toLocaleString("en-US")} รุ่น ที่ {show(middle, spec.unit)}
        </p>
      </figcaption>
      <ul className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5">
        {items.map((p, i) => {
          const value = values[i] ?? null;
          const share = beats(spec, p, list);
          return (
            <li key={p.id}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="line-clamp-2 min-w-0">{title(p)}</span>
                <span
                  className={cn(
                    "shrink-0 text-base font-semibold tabular-nums",
                    value === null && "text-sm font-normal text-[var(--muted-foreground)]",
                  )}
                >
                  {show(value, spec.unit)}
                </span>
              </div>
              <div className="relative mt-1.5 h-6">
                <div
                  className={cn(
                    "h-full origin-left rounded-r transition-transform duration-300 motion-reduce:transition-none",
                    wins[i]
                      ? "bg-[var(--primary)]"
                      : "bg-[color-mix(in_oklab,var(--foreground)_28%,var(--background))]",
                  )}
                  style={{ transform: `scaleX(${(value ?? 0) / top})` }}
                />
                <span
                  aria-hidden
                  className="absolute -inset-y-1 w-0.5 bg-[var(--foreground)] outline outline-2 outline-[var(--background)]"
                  style={{ left: `calc(${(middle / top) * 100}% - 1px)` }}
                />
              </div>
              {share !== null && (
                <p className="mt-1.5 text-xs tabular-nums text-[var(--muted-foreground)]">
                  ดีกว่า {share}% ของรุ่นในรายการ
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

function Finder({
  kind,
  list,
  items,
  label,
  onAdd,
}: {
  kind: Kind;
  list: Part[];
  items: Part[];
  label: string;
  onAdd: (part: Part) => void;
}) {
  const [query, setQuery] = useState("");
  const words = useDeferredValue(query);
  const found = useMemo(
    () => search(list, words).filter((p) => !items.includes(p)),
    [list, words, items],
  );
  const full = items.length >= MAX;
  return (
    <section
      aria-label="เพิ่มรุ่น"
      className={cn("flex h-80 flex-col rounded-xl border bg-[var(--card)]", line)}
    >
      <div className={cn("border-b p-3", line)}>
        <Input
          type="search"
          aria-label={`ค้นหา${label}`}
          placeholder={`ค้นหา${label}`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p role="status" className="mt-2 text-xs tabular-nums text-[var(--muted-foreground)]">
          {full
            ? `ครบ ${MAX} รุ่นแล้ว เอาออกก่อนเพื่อเพิ่มรุ่นใหม่`
            : `${found.length.toLocaleString("en-US")} รุ่น เทียบได้พร้อมกัน ${MAX} รุ่น`}
        </p>
      </div>
      {/* shortcut: shows the first 40 matches, add paging when people ask for browsing without a search */}
      <ul className="min-h-0 flex-1 overflow-y-auto p-1">
        {found.slice(0, 40).map((p) => (
          <li key={p.id}>
            <button
              type="button"
              disabled={full}
              onClick={() => onAdd(p)}
              className="flex min-h-12 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--muted)] disabled:opacity-50"
            >
              <span className="grid min-w-0 flex-1">
                <span className="line-clamp-2 text-sm">{title(p)}</span>
                <span className="truncate text-xs tabular-nums text-[var(--muted-foreground)]">
                  {brief(kind, p)}
                </span>
              </span>
              <Plus
                size={16}
                strokeWidth={1.5}
                aria-hidden
                className="shrink-0 text-[var(--muted-foreground)]"
              />
            </button>
          </li>
        ))}
        {!found.length && (
          <li className="p-3 text-sm text-[var(--muted-foreground)]">ไม่พบรุ่นนี้ในรายการ</li>
        )}
      </ul>
    </section>
  );
}
