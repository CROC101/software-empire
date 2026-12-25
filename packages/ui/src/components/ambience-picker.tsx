"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Check,
  GalleryHorizontalEnd,
  LayoutGrid,
  List,
  LocateFixed,
  Moon,
  PartyPopper,
  Sparkle,
  Star,
  Sun,
  Sunrise,
  Sunset,
  X,
} from "lucide-react";
import {
  currentAmbience,
  setAmbience,
  subscribeTheme,
  type Ambience as AmbienceChoice,
} from "@empire/core/theme";
import { FESTIVAL_NAMES, FESTIVALS, nextFestival, type Festival } from "@empire/core/festivals";
import { currentPlace, savePlace } from "@empire/core/place";
import { skyPhase, sunTimes } from "@empire/core/sky";
import { cn } from "../lib/cn";
import { ICON, setAmbiencePreview } from "./ambience";
import { FESTIVE, Motif } from "./festive";

/**
 * "เลือกพื้นหลัง" sheet: pick the shared sky for every app. Tapping a card previews it on the
 * page right away; nothing is saved until ใช้เลย. Bottom sheet on phones, centred card on
 * larger screens. Native <dialog>: Escape, focus trap and focus return come from the browser.
 */

type Option = {
  id: AmbienceChoice;
  title: string;
  body: string;
  /** thumbnail sky */
  sky: string;
  /** dots drawn on the thumbnail (stars, drops, flakes, petals), or the festival's own motif */
  bits:
    "stars" | "drops" | "flakes" | "petals" | "bats" | "lanterns" | "confetti" | "motif" | "none";
};

const festivalOption = (id: Festival): Option => ({
  id,
  title: FESTIVAL_NAMES[id].th,
  body: FESTIVAL_NAMES[id].en,
  sky: `linear-gradient(180deg, oklch(0.24 0.05 275), color-mix(in oklch, ${FESTIVE[id].inks[0]} 40%, oklch(0.3 0.06 280)))`,
  bits: "motif",
});
/** These five keep their hand-made thumbnails below. */
const CLASSIC: readonly Festival[] = [
  "halloween",
  "loykrathong",
  "christmas",
  "newyear",
  "songkran",
];

const SECTIONS: { title: string; note: string; icon: typeof Star; options: Option[] }[] = [
  {
    title: "ตามเวลาจริง",
    note: "ฟ้า ฤดู และเทศกาล ตามที่ที่คุณอยู่",
    icon: Sparkle,
    options: [
      {
        id: "auto",
        title: "ตามเวลาจริง",
        body: "กลางวันฟ้าสว่าง ค่ำแล้วมีดาวกับดวงจันทร์ เทศกาลมาเองตามวันที่",
        sky: "linear-gradient(180deg, oklch(0.32 0.1 285), oklch(0.62 0.12 300) 60%, oklch(0.85 0.08 330))",
        bits: "stars",
      },
    ],
  },
  {
    title: "ท้องฟ้า",
    note: "เลือกเองตายตัว ทุกระบบเห็นเหมือนกัน",
    icon: Star,
    options: [
      {
        id: "space",
        title: "อวกาศ · ดาวตก",
        body: "ฟ้ามืด ดาวตกผ่านเป็นระยะ",
        sky: "linear-gradient(180deg, oklch(0.16 0.06 275), oklch(0.3 0.12 285) 70%, oklch(0.45 0.14 300))",
        bits: "stars",
      },
      {
        id: "rain",
        title: "มีฝนตก",
        body: "สายฝนบาง ๆ ไม่บังเนื้อหา",
        sky: "linear-gradient(180deg, oklch(0.36 0.05 265), oklch(0.6 0.07 280) 70%, oklch(0.78 0.05 290))",
        bits: "drops",
      },
      {
        id: "snow",
        title: "อากาศหนาว",
        body: "ฟ้าใส ละอองหนาวลอยช้า ๆ",
        sky: "linear-gradient(180deg, oklch(0.55 0.12 255), oklch(0.8 0.07 245) 65%, oklch(0.94 0.02 240))",
        bits: "flakes",
      },
      {
        id: "bloom",
        title: "ดอกคูนบาน",
        body: "ฟ้าอุ่น กลีบทองร่วงหน้าร้อน",
        sky: "linear-gradient(180deg, oklch(0.42 0.1 300), oklch(0.75 0.12 60) 70%, oklch(0.9 0.1 85))",
        bits: "petals",
      },
      {
        id: "summer",
        title: "หน้าร้อน",
        body: "ปุยดอกไม้ลอยตอนกลางวัน หิ่งห้อยตอนกลางคืน",
        sky: "linear-gradient(180deg, oklch(0.66 0.11 230), oklch(0.84 0.1 150) 70%, oklch(0.92 0.09 115))",
        bits: "flakes",
      },
      {
        id: "leaves",
        title: "ใบไม้ร่วง",
        body: "ใบไม้แดงและเหลืองปลิวลงมา",
        sky: "linear-gradient(180deg, oklch(0.5 0.09 40), oklch(0.72 0.13 60) 65%, oklch(0.88 0.08 80))",
        bits: "petals",
      },
    ],
  },
  {
    title: "เทศกาล",
    note: `ไทยและสากล ${String(FESTIVALS.length)} เทศกาล`,
    icon: PartyPopper,
    options: [
      {
        id: "halloween",
        title: "ฮาโลวีน",
        body: "ค้างคาวบินผ่าน มาสคอตใส่หมวกแม่มด",
        sky: "linear-gradient(180deg, oklch(0.18 0.06 295), oklch(0.32 0.12 300) 65%, oklch(0.62 0.16 45))",
        bits: "bats",
      },
      {
        id: "loykrathong",
        title: "ลอยกระทง",
        body: "โคมลอยขึ้นฟ้า มาสคอตถือกระทง",
        sky: "linear-gradient(180deg, oklch(0.2 0.07 265), oklch(0.34 0.1 270) 70%, oklch(0.5 0.1 250))",
        bits: "lanterns",
      },
      {
        id: "christmas",
        title: "คริสต์มาส",
        body: "หิมะโปรย มาสคอตใส่หมวกซานต้า",
        sky: "linear-gradient(180deg, oklch(0.3 0.08 255), oklch(0.55 0.1 245) 65%, oklch(0.9 0.03 240))",
        bits: "flakes",
      },
      {
        id: "newyear",
        title: "ปีใหม่",
        body: "กระดาษสีโปรย มาสคอตใส่หมวกปาร์ตี้",
        sky: "linear-gradient(180deg, oklch(0.2 0.08 280), oklch(0.38 0.14 290) 70%, oklch(0.6 0.14 300))",
        bits: "confetti",
      },
      {
        id: "songkran",
        title: "สงกรานต์",
        body: "ละอองน้ำเย็น ๆ มาสคอตทัดดอกไม้",
        sky: "linear-gradient(180deg, oklch(0.5 0.13 235), oklch(0.75 0.1 220) 65%, oklch(0.93 0.04 210))",
        bits: "drops",
      },
      ...FESTIVALS.filter((id) => !CLASSIC.includes(id)).map(festivalOption),
    ],
  },
  {
    title: "ปิดพื้นหลัง",
    note: "ไม่มีเอฟเฟกต์ ประหยัดแบต",
    icon: X,
    options: [
      {
        id: "off",
        title: "ไม่ใช้พื้นหลัง",
        body: "หน้าจอนิ่ง ไม่มีอะไรขยับ",
        sky: "linear-gradient(180deg, oklch(0.24 0.03 275), oklch(0.32 0.04 285))",
        bits: "none",
      },
    ],
  },
];

type View = "grid" | "carousel" | "list";
const VIEWS: { id: View; label: string; icon: typeof List }[] = [
  { id: "grid", label: "ตาราง", icon: LayoutGrid },
  { id: "carousel", label: "เลื่อนข้าง", icon: GalleryHorizontalEnd },
  { id: "list", label: "รายการ", icon: List },
];

const ALL = SECTIONS.flatMap((s) => s.options);
const GOLD = "oklch(0.84 0.13 85)";

function Thumb({
  option,
  live,
  className,
}: {
  option: Option;
  /** the bits move (the picked card, or the one under the pointer); paused bits cost no frames */
  live?: boolean;
  className?: string;
}) {
  const Icon = ICON[option.id];
  return (
    <div
      aria-hidden
      data-bits={option.bits}
      data-live={live || undefined}
      className={cn("em-amb-thumb relative overflow-hidden", className)}
      style={{ background: option.sky }}
    >
      {/* soft cloud bank along the bottom */}
      <div className="absolute inset-x-[-10%] bottom-[-18%] h-1/2 rounded-[50%] bg-[oklch(0.95_0.03_300/0.55)] blur-md" />
      {option.bits === "motif" &&
        [10, 38, 66].map((left, i) => (
          <span
            key={left}
            className="em-amb-bit absolute w-[26%]"
            style={{
              left: `${String(left)}%`,
              top: `${String([34, 12, 40][i])}%`,
              animationDelay: `${String(-i * 0.9)}s`,
            }}
          >
            <Motif festival={option.id as Festival} className="block w-full" />
          </span>
        ))}
      {option.bits !== "none" &&
        option.bits !== "motif" &&
        Array.from({ length: 7 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "em-amb-bit absolute",
              option.bits === "stars" && "size-1 rounded-full bg-white/90",
              option.bits === "drops" && "h-3 w-px rotate-12 bg-white/70",
              option.bits === "flakes" &&
                "size-1.5 rounded-full bg-white/90 shadow-[0_0_4px_white]",
              option.bits === "petals" && "h-1.5 w-2.5 rounded-[80%_10%] bg-[oklch(0.86_0.15_88)]",
              option.bits === "bats" && "em-bat-shape h-1.5 w-3.5 bg-[oklch(0.12_0.03_290)]",
              option.bits === "lanterns" &&
                "h-2.5 w-2 rounded-t-full rounded-b-sm bg-[oklch(0.85_0.15_75)] shadow-[0_0_6px_oklch(0.8_0.17_70)]",
              option.bits === "confetti" && "h-1 w-2 rotate-45 bg-[oklch(0.85_0.14_85)]",
            )}
            style={{
              left: `${String(10 + ((i * 37) % 80))}%`,
              top: `${String(10 + ((i * 23) % 50))}%`,
              // spread over the loop, so a paused thumb still looks scattered
              animationDelay: `${String(-i * 0.61)}s`,
            }}
          />
        ))}
      {option.bits !== "motif" && <Icon className="absolute left-2 top-2 size-3.5 text-white/85" />}
    </div>
  );
}

function Card({
  option,
  view,
  selected,
  recommended,
  onPick,
}: {
  option: Option;
  view: View;
  selected: boolean;
  recommended: boolean;
  onPick: () => void;
}) {
  const list = view === "list";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={recommended ? `${option.title} (แนะนำ)` : option.title}
      onClick={onPick}
      className={cn(
        "em-amb-card group relative overflow-hidden rounded-xl bg-[oklch(0.2_0.06_285)] text-left text-white outline-none ring-2 ring-transparent transition-[transform,box-shadow] duration-300 active:scale-[0.96] focus-visible:ring-[var(--ring)]",
        list ? "flex w-full items-center gap-3 p-2" : "flex flex-col",
        view === "carousel" && "w-40 shrink-0 snap-center",
        selected && "-translate-y-0.5",
      )}
      style={selected ? { boxShadow: `0 0 0 2px ${GOLD}, 0 10px 24px -12px ${GOLD}` } : undefined}
    >
      <Thumb
        option={option}
        live={selected}
        className={list ? "aspect-[4/3] w-24 shrink-0 rounded-lg" : "aspect-[4/3] w-full"}
      />
      {/* grid and rail show the name only; the picked one's description sits in the footer */}
      <span className={cn("flex min-w-0 flex-col gap-0.5", list ? "py-0.5" : "px-2.5 py-2")}>
        <span
          className={cn(
            "flex min-w-0 items-center gap-1.5 font-bold",
            list ? "text-sm" : "text-xs",
          )}
          style={selected ? { color: GOLD } : undefined}
        >
          <span className="truncate">{option.title}</span>
          {recommended && list && (
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-bold text-[oklch(0.25_0.05_80)]"
              style={{ background: GOLD }}
            >
              แนะนำ
            </span>
          )}
        </span>
        {list && <span className="line-clamp-2 text-xs text-white/70">{option.body}</span>}
      </span>
      {recommended && !list && (
        <span
          aria-hidden
          className="absolute right-1.5 top-1.5 rounded-full px-1.5 py-px text-[0.6rem] font-bold text-[oklch(0.25_0.05_80)]"
          style={{ background: GOLD }}
        >
          แนะนำ
        </span>
      )}
      {selected && (
        <span
          className={cn(
            "em-amb-check absolute grid size-6 place-items-center rounded-full text-[oklch(0.25_0.05_80)] shadow",
            list ? "left-[5.25rem] top-1" : recommended ? "left-1.5 top-1.5" : "right-1.5 top-1.5",
          )}
          style={{ background: GOLD }}
        >
          <Check aria-hidden className="size-3.5" strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

const PHASE = {
  dawn: { name: "รุ่งเช้า", Icon: Sunrise },
  day: { name: "กลางวัน", Icon: Sun },
  dusk: { name: "พลบค่ำ", Icon: Sunset },
  night: { name: "กลางคืน", Icon: Moon },
};
const clock = (at: number) =>
  new Date(at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });

/** What the automatic sky sees now, and the one thing it may ask for: the real position. */
function Here({ cookieDomain }: { cookieDomain?: string }) {
  const [now] = useState(() => new Date());
  const [place, setPlace] = useState(currentPlace);
  const [note, setNote] = useState("");
  const { name, Icon } = PHASE[skyPhase(now.getTime(), place.lat, place.lon)];
  const { rise, set } = sunTimes(now.getTime(), place.lat, place.lon);
  const next = nextFestival(now, place.country);

  const locate = () => {
    setNote("กำลังหาตำแหน่ง");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // whole degrees are enough for the sun; the country stays the time zone's
        const here = {
          ...place,
          lat: Math.round(coords.latitude),
          lon: Math.round(coords.longitude),
        };
        savePlace(here, cookieDomain);
        setPlace(here);
        setNote("ใช้ตำแหน่งจริงแล้ว จำไว้แบบหยาบราว 100 กม.");
      },
      () => {
        setNote("หาตำแหน่งไม่ได้ ใช้เขตเวลาของเครื่องแทน");
      },
      { timeout: 10_000, maximumAge: 3_600_000 },
    );
  };

  return (
    <div className="mb-4 flex items-center gap-3 rounded-xl bg-[oklch(0.93_0.03_290)] p-3 text-xs">
      <Icon aria-hidden className="size-6 shrink-0 text-[var(--em-blue-600)]" />
      <div className="min-w-0 flex-1 leading-relaxed">
        <p className="text-sm font-black">ตอนนี้{name}</p>
        <p className="opacity-75">
          พระอาทิตย์ขึ้น {clock(rise)} ตก {clock(set)}
        </p>
        {next && (
          <p className="opacity-75">
            {FESTIVAL_NAMES[next.id].th}{" "}
            {next.days === 0 ? "วันนี้" : `อีก ${String(next.days)} วัน`}
          </p>
        )}
        <p aria-live="polite" className="font-bold">
          {note}
        </p>
      </div>
      <button
        type="button"
        onClick={locate}
        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-[oklch(0.99_0.005_290)] px-3 font-bold transition-transform active:scale-[0.97]"
      >
        <LocateFixed aria-hidden className="size-4" />
        ใช้ตำแหน่งจริง
      </button>
    </div>
  );
}

export function AmbiencePicker({
  cookieDomain,
  onClose,
}: {
  cookieDomain?: string;
  onClose: () => void;
}) {
  const saved = useSyncExternalStore(subscribeTheme, currentAmbience, () => "auto" as const);
  const [pick, setPick] = useState<AmbienceChoice>(saved);
  const [view, setView] = useState<View>("grid");
  const ref = useRef<HTMLDialogElement>(null);
  const picked = ALL.find((o) => o.id === pick);
  const same = pick === saved;

  useEffect(() => {
    ref.current?.showModal();
    // leaving without confirming puts the saved sky back
    return () => setAmbiencePreview(null);
  }, []);

  const choose = (id: AmbienceChoice) => {
    setPick(id);
    setAmbiencePreview(id);
  };
  const confirm = () => {
    setAmbience(pick, cookieDomain);
    setAmbiencePreview(null);
    ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="em-amb-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="em-amb-sheet mx-auto mb-0 mt-auto max-h-[88dvh] w-full max-w-xl overflow-hidden rounded-t-[1.75rem] bg-[oklch(0.97_0.015_290)] p-0 text-[oklch(0.2_0.04_285)] backdrop:bg-black/55 backdrop:backdrop-blur-sm sm:mb-auto sm:rounded-[1.75rem]"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="shrink-0 px-4 pb-3 pt-2.5">
          <span
            aria-hidden
            className="mx-auto block h-1.5 w-12 rounded-full bg-[oklch(0.8_0.08_290)]"
          />
          <div className="mt-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h2 id="em-amb-title" className="text-lg font-black leading-tight">
                เลือกพื้นหลัง
              </h2>
              <p className="truncate text-xs opacity-65">แตะดูตัวอย่างบนหน้าจริง แล้วกดใช้</p>
            </div>
            <div
              role="tablist"
              aria-label="มุมมอง"
              className="flex shrink-0 gap-0.5 rounded-lg border border-[oklch(0.85_0.06_290)] bg-[oklch(0.93_0.03_290)] p-0.5"
            >
              {VIEWS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  aria-label={label}
                  title={label}
                  onClick={() => setView(id)}
                  className={cn(
                    "grid size-8 place-items-center rounded-md transition-colors duration-200",
                    view === id
                      ? "bg-[var(--em-blue-600)] text-white"
                      : "opacity-70 hover:opacity-100",
                  )}
                >
                  <Icon aria-hidden className="size-4" />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="ปิด"
              onClick={() => ref.current?.close()}
              className="grid size-9 shrink-0 place-items-center rounded-lg opacity-70 hover:bg-[oklch(0.93_0.03_290)] hover:opacity-100"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3">
          <Here cookieDomain={cookieDomain} />
          {SECTIONS.map(({ title, note, icon: Icon, options }) => (
            <section key={title} className="pb-4">
              <h3 className="flex items-baseline gap-2 pb-2">
                <span className="flex shrink-0 items-center gap-1.5 text-sm font-black">
                  <Icon aria-hidden className="size-3.5 self-center text-[var(--em-blue-600)]" />
                  {title}
                </span>
                <span className="min-w-0 truncate text-xs font-normal opacity-60">{note}</span>
              </h3>
              <div
                role="radiogroup"
                aria-label={title}
                className={cn(
                  view === "grid" && "grid grid-cols-3 gap-2 sm:grid-cols-4",
                  view === "carousel" &&
                    "-mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-2 pt-1",
                  view === "list" && "flex flex-col gap-2",
                )}
              >
                {options.map((o) => (
                  <Card
                    key={o.id}
                    option={o}
                    view={view}
                    selected={pick === o.id}
                    recommended={o.id === "auto"}
                    onPick={() => choose(o.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-[oklch(0.88_0.04_290)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {picked && (
            <Thumb option={picked} live className="aspect-[4/3] w-14 shrink-0 rounded-lg" />
          )}
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="truncate text-sm font-black">{picked?.title}</p>
            <p className="line-clamp-2 text-xs leading-snug opacity-65">{picked?.body}</p>
          </div>
          <button
            type="button"
            onClick={confirm}
            disabled={same}
            className={cn(
              "flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-3 text-sm font-bold transition-[background-color,color,transform] duration-300 active:scale-[0.97]",
              same
                ? "bg-[oklch(0.92_0.03_290)] text-[oklch(0.45_0.04_285)]"
                : "em-amb-go bg-[var(--em-blue-600)] text-white",
            )}
          >
            <Check aria-hidden className="size-4" strokeWidth={3} />
            {same ? "ใช้อยู่" : "ใช้เลย"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
