import { Button, cn } from "@empire/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getCheckins } from "@/lib/api";
import { moonAt } from "@/lib/moon";
import { bangkokDay } from "@/lib/reading";
import { Coin } from "./coin";
import { MoonMark } from "./moon-mark";

/*
 * The month as a tide table: one line of days, each under the moon it really has, with a coin on
 * the days you came. A narrow screen slides it sideways; "รายเดือน" folds it into weeks.
 */

const WEEK = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const monthName = new Intl.DateTimeFormat("th-TH", { month: "long", timeZone: "UTC" });
const yearName = new Intl.DateTimeFormat("th-TH", { year: "numeric", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("th-TH", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const iso = (y: number, m: number, d: number) =>
  `${String(y)}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const utc = (day: string) => new Date(`${day}T00:00:00Z`);
/** The moon over Thailand that evening, 20:00. Today it is the one that is up in the sky now. */
const moonOf = (day: string) =>
  moonAt(day === bangkokDay() ? undefined : new Date(`${day}T20:00:00+07:00`).getTime());

export function CheckInCalendar({ refresh }: { refresh: number }) {
  const today = bangkokDay();
  const [ty, tm] = today.split("-").map(Number) as [number, number];
  const [view, setView] = useState({ y: ty, m: tm - 1 });
  const [mode, setMode] = useState<"strip" | "month">("strip");
  const [selected, setSelected] = useState(today);
  const [paid, setPaid] = useState<Map<string, number>>(new Map());
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const todayRef = useRef<HTMLButtonElement>(null);

  const total = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const lead = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const days = useMemo(
    () => Array.from({ length: total }, (_, i) => iso(view.y, view.m, i + 1)),
    [view, total],
  );
  const isThisMonth = view.y === ty && view.m === tm - 1;

  useEffect(() => {
    let active = true;
    getCheckins(iso(view.y, view.m, 1), iso(view.y, view.m, total))
      .then((rows) => {
        if (!active) return;
        setPaid(new Map(rows.map((r) => [r.day, r.coins])));
        setFailed(false);
      })
      .catch((error: unknown) => {
        console.error("โหลดปฏิทินไม่สำเร็จ", error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [view, total, refresh, attempt]);

  // the strip opens with today in view. Only the strip moves, never the page
  useLayoutEffect(() => {
    const [box, day] = [strip.current, todayRef.current];
    if (mode === "strip" && isThisMonth && box && day)
      box.scrollLeft = day.offsetLeft - (box.clientWidth - day.offsetWidth) / 2;
  }, [mode, isThisMonth]);

  const step = (by: number) => {
    const d = new Date(Date.UTC(view.y, view.m + by, 1));
    setView({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };

  const dayButton = (day: string, i: number) => {
    const coins = paid.get(day);
    const chosen = day === selected;
    return (
      <button
        key={day}
        ref={day === today ? todayRef : undefined}
        type="button"
        onClick={() => {
          setSelected(day);
        }}
        aria-pressed={chosen}
        aria-label={`${longDay.format(utc(day))}${coins ? ` เช็กอินแล้ว ${String(coins)} เหรียญ` : ""}`}
        className={cn(
          "flex w-full flex-col items-center gap-1.5 rounded-md py-2.5 transition-colors",
          chosen ? "bg-foreground text-background" : "hover:bg-foreground/6",
          !chosen && day > today && "text-muted-foreground",
        )}
      >
        {mode === "strip" && (
          <span className={cn("text-xs", !chosen && "text-muted-foreground")}>
            {WEEK[utc(day).getUTCDay()]}
          </span>
        )}
        <MoonMark phase={moonOf(day).phase} />
        <span className={cn("text-[15px] tabular-nums", day === today && "font-semibold")}>
          {i + 1}
        </span>
        <span className="grid h-3.5 place-items-center">
          {coins ? (
            <Coin className={coins > 10 ? "size-4" : "size-3"} />
          ) : (
            day === today && <span className="size-1 rounded-full bg-current" />
          )}
        </span>
      </button>
    );
  };

  const chosenCoins = paid.get(selected);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex items-baseline gap-2" aria-live="polite">
          <span className="text-xl font-semibold">
            {monthName.format(new Date(Date.UTC(view.y, view.m, 1)))}
          </span>
          <span className="text-sm text-muted-foreground">
            {yearName.format(new Date(Date.UTC(view.y, view.m, 1)))}
          </span>
        </p>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              step(-1);
            }}
            aria-label="เดือนก่อน"
          >
            <ChevronLeft className="size-[18px]" strokeWidth={1.5} aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              step(1);
            }}
            disabled={isThisMonth}
            aria-label="เดือนถัดไป"
          >
            <ChevronRight className="size-[18px]" strokeWidth={1.5} aria-hidden />
          </Button>
        </div>
        <div
          role="tablist"
          aria-label="มุมมอง"
          className="flex gap-5 text-sm max-sm:w-full lg:ml-auto"
        >
          {(
            [
              ["strip", "รายวัน"],
              ["month", "รายเดือน"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => {
                setMode(id);
              }}
              className="relative min-h-10 text-muted-foreground aria-selected:font-medium aria-selected:text-foreground"
            >
              {label}
              {mode === id && (
                <span aria-hidden className="tt-stitch absolute inset-x-0 bottom-1.5" />
              )}
            </button>
          ))}
        </div>
      </div>

      {mode === "strip" ? (
        <div
          ref={strip}
          className="tt-no-scrollbar relative -mx-4 mt-2 overflow-x-auto overscroll-x-contain px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
        >
          <div
            className="grid [--day:2.75rem] lg:[--day:1.9rem]"
            style={{ gridTemplateColumns: `repeat(${String(total)}, minmax(var(--day), 1fr))` }}
          >
            {days.map(dayButton)}
          </div>
        </div>
      ) : (
        <div className="mt-2 grid max-w-[34rem] grid-cols-7">
          {WEEK.map((w) => (
            <span key={w} className="py-1 text-center text-xs text-muted-foreground">
              {w}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`lead-${String(i)}`} aria-hidden />
          ))}
          {days.map(dayButton)}
        </div>
      )}

      <div aria-hidden className="tt-stitch mt-3" />
      {failed ? (
        <p role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          โหลดวันที่เช็กอินไม่สำเร็จ
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAttempt((n) => n + 1);
            }}
          >
            ลองใหม่
          </Button>
        </p>
      ) : (
        <p className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
          <span>
            {longDay.format(utc(selected))}{" "}
            <span className="text-muted-foreground">{moonOf(selected).name}</span>
          </span>
          {chosenCoins ? (
            <span className="flex items-center gap-1.5 font-semibold tabular-nums">
              <Coin className="size-4" /> +{chosenCoins}
            </span>
          ) : (
            <span className="text-muted-foreground">
              {selected > today
                ? "ยังไม่ถึง"
                : selected === today
                  ? "ยังไม่ได้เช็กอิน"
                  : "ไม่ได้เช็กอิน"}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
