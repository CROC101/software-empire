import { cn } from "@empire/ui";
import {
  Backpack,
  BookOpen,
  ChevronLeft,
  Egg,
  Medal,
  Menu,
  Palette,
  Store,
  Users,
  X,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { ELEMENT_INFO, type Hero } from "@/game/data";
import type { Save } from "@/game/save";
import { skinRef, Sprite, Stars } from "./sprite";

/** the meta screens that open over the battle or the pages */
export type Panel = "heroes" | "gear" | "emblem" | "codex" | "pets" | "shop" | "more" | "studio";
export type SetSave = (f: (s: Save) => Save) => void;

const SIDE: { id: Panel; label: string; icon: typeof Users; key: string }[] = [
  { id: "heroes", label: "ฮีโร่", icon: Users, key: "var(--em-violet-600)" },
  {
    id: "gear",
    label: "กระเป๋า",
    icon: Backpack,
    key: "color-mix(in oklab, var(--em-gold-500) 45%, var(--em-ink-900))",
  },
  { id: "emblem", label: "เหรียญตรา", icon: Medal, key: "var(--em-blue-600)" },
  { id: "codex", label: "ดัชนี", icon: BookOpen, key: "var(--em-violet-600)" },
  { id: "pets", label: "สัตว์เลี้ยง", icon: Egg, key: "var(--em-blue-600)" },
  { id: "shop", label: "ร้านค้า", icon: Store, key: "var(--em-coral-500)" },
  { id: "more", label: "เพิ่มเติม", icon: Menu, key: "var(--em-ink-700)" },
  { id: "studio", label: "สตูดิโอ", icon: Palette, key: "var(--em-coral-500)" },
];

/** gold-framed modal: name plate on top, red X closes, blue < goes back a step, side menu left */
export function MetaFrame({
  title,
  panel,
  onPanel,
  onClose,
  onBack,
  children,
}: {
  title: string;
  panel: Panel;
  onPanel: (p: Panel) => void;
  onClose: () => void;
  /** a sub view (picker, detail) is open: < closes it; otherwise < closes the screen */
  onBack?: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && (onBack ?? onClose)();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onBack, onClose]);

  return (
    <div
      className="px-modal fixed inset-0 z-50 flex items-stretch justify-center gap-2 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meta-title"
    >
      <nav className="hidden flex-col gap-2.5 pt-10 sm:flex" aria-label="เมนูหลัก">
        {SIDE.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onPanel(m.id)}
            aria-current={panel === m.id ? "page" : undefined}
            className={cn("px-tile size-16 shrink-0", panel === m.id && "px-key-gold")}
            style={{ "--key": m.key } as React.CSSProperties}
          >
            <m.icon className="size-6" aria-hidden />
            {m.label}
          </button>
        ))}
      </nav>

      <div className="px-frame relative mt-5 flex w-full max-w-6xl min-w-0 flex-col">
        <div className="absolute inset-x-0 -top-5 z-10 flex justify-center">
          <h2 id="meta-title" className="px-plate text-lg">
            {title}
          </h2>
        </div>
        <div className="flex items-center justify-between px-2 pt-2">
          <button
            type="button"
            className="px-key size-10 p-0"
            onClick={onBack ?? onClose}
            aria-label="ย้อนกลับ"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          {/* phones: the side menu folds into this row */}
          <div className="flex gap-1.5 sm:hidden">
            {SIDE.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onPanel(m.id)}
                aria-label={m.label}
                aria-current={panel === m.id ? "page" : undefined}
                className={cn("px-key size-10 p-0", panel === m.id && "px-key-gold")}
                style={{ "--key": m.key } as React.CSSProperties}
              >
                <m.icon className="size-5" aria-hidden />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="px-key size-10 p-0"
            style={{ "--key": "var(--em-coral-500)" } as React.CSSProperties}
            onClick={onClose}
            aria-label="ปิด"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">{children}</div>
      </div>
    </div>
  );
}

/** inner tabs of a meta screen */
export function MetaTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (t: T) => void;
}) {
  return (
    <div className="mb-3 flex flex-wrap gap-1.5" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn("px-key min-h-9 px-3 text-sm", value === t.id && "px-key-gold")}
          style={
            {
              "--key": value === t.id ? "var(--em-blue-600)" : "var(--em-ink-800)",
            } as React.CSSProperties
          }
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** one hero in a grid: sprite, element dot, level and stars; unowned shows a silhouette */
export function HeroChip({
  hero,
  save,
  onClick,
  selected,
  note,
}: {
  hero: Hero;
  save: Save;
  onClick: () => void;
  selected?: boolean;
  /** small label in the top right, e.g. ในทีม */
  note?: string;
}) {
  const o = save.roster[hero.id];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={o ? `${hero.name} เลเวล ${o.level}` : `${hero.name} ยังไม่มี`}
      className={cn("px-slot flex flex-col items-center p-1.5", hero.stars === 5 && o && "px-rare")}
      style={
        {
          "--rare":
            hero.stars === 5
              ? "var(--em-gold-500)"
              : hero.stars === 4
                ? "var(--em-violet-400)"
                : undefined,
        } as React.CSSProperties
      }
    >
      <span
        className="absolute left-1 top-1 size-2"
        style={{ background: ELEMENT_INFO[hero.element].color }}
        aria-hidden
      />
      {note && (
        <span className="absolute right-1 top-0.5 text-[10px] text-(--em-gold-300)">{note}</span>
      )}
      <Sprite id={skinRef(hero.id, o?.skin ?? 0)} silhouette={!o} className="h-14 w-11" />
      <span className="w-full truncate text-center text-[11px] font-semibold">
        {o ? hero.name : "???"}
      </span>
      <Stars n={hero.stars} />
      {o && <span className="text-[10px] tabular-nums text-white/70">Lv {o.level}</span>}
    </button>
  );
}
