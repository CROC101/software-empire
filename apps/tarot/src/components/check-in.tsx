import { Button, cn } from "@empire/ui";
import { useState } from "react";
import { checkIn } from "@/lib/api";
import { useTarotData } from "@/lib/data";
import { signInUrl, useSession } from "@/lib/session";
import { CheckInCalendar } from "./calendar";
import { Coin } from "./coin";

const WEEK = [10, 10, 10, 10, 10, 10, 30];

/** The daily check-in: a wooden tray with a week of round places, one coin a day, 30 on the 7th. */
export function CheckIn() {
  const { user } = useSession();
  const { status, failed, reload, setStatus } = useTarotData();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [paidNow, setPaidNow] = useState(0);
  const [refresh, setRefresh] = useState(0);

  const streak = status?.streak ?? 0;
  const today = status?.checked_today ?? false;
  // a finished week stays in the tray until the next check-in starts a new one
  const filled = today && streak > 0 ? ((streak - 1) % 7) + 1 : streak % 7;

  const run = async () => {
    setBusy(true);
    setNote("");
    try {
      const { earned, ...next } = await checkIn();
      setStatus(next);
      setPaidNow(earned);
      setRefresh((n) => n + 1);
      setNote(earned > 0 ? `ได้รับ ${String(earned)} เหรียญ` : "วันนี้เช็กอินไปแล้ว");
    } catch (error) {
      console.error("เช็กอินไม่สำเร็จ", error);
      setNote("เช็กอินไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="coins" aria-labelledby="coins-title" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <h2 id="coins-title" className="text-2xl font-semibold lg:text-3xl">
            เช็กอินรายวัน
          </h2>
          <p className="mt-1.5 max-w-[34rem] text-muted-foreground">
            <span className="block text-balance">
              เช็กอินวันละครั้งได้ 10 เหรียญ ครบ 7 วันติดกันได้ 30 เหรียญ
            </span>
            <span className="block text-balance">
              ใช้เปิดไพ่ความรัก 5 ใบ (10 เหรียญ) และเซลติกครอส (20 เหรียญ)
            </span>
          </p>
        </div>
        {status && (
          <p className="flex items-center gap-2.5">
            <Coin className="size-8" />
            <span className="text-3xl font-semibold tabular-nums">{status.coins}</span>
            <span className="text-muted-foreground">เหรียญของคุณ</span>
          </p>
        )}
      </div>

      <div className="tt-tray relative mt-6 flex flex-col gap-5 rounded-xl p-4 sm:p-5 lg:flex-row lg:items-center lg:gap-8 lg:px-7">
        <Grain />
        <ol
          aria-label={
            status ? `รอบนี้เช็กอินแล้ว ${String(filled)} จาก 7 วัน` : "เหรียญของแต่ละวันในหนึ่งรอบ"
          }
          className="relative grid flex-1 grid-cols-7 justify-items-center gap-1"
        >
          {WEEK.map((coins, i) => {
            const has = i < filled;
            const isToday = today ? i === filled - 1 : i === filled;
            return (
              <li key={i} className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className={cn(
                    "tt-recess relative grid place-items-center rounded-full tabular-nums",
                    i === 6 ? "size-11 sm:size-[4.5rem]" : "size-10 sm:size-15",
                  )}
                >
                  {has ? (
                    <Coin
                      phase={(i + 1) / 14}
                      className={cn("absolute inset-0 size-full", isToday && paidNow && "tt-drop")}
                    />
                  ) : (
                    <span className="text-sm font-medium sm:text-base">{coins}</span>
                  )}
                </span>
                <span
                  className={cn(
                    "text-xs whitespace-nowrap",
                    status && isToday ? "font-semibold" : "opacity-90",
                  )}
                >
                  {status && isToday ? "วันนี้" : `วันที่ ${String(i + 1)}`}
                  <span className="sr-only">
                    {has ? ` ได้ ${String(coins)} เหรียญแล้ว` : ` ${String(coins)} เหรียญ`}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="relative flex flex-col gap-1.5 lg:w-52">
          {!user ? (
            <Button asChild className="tt-ink h-11">
              <a href={signInUrl(window.location.href)}>เข้าสู่ระบบเพื่อเช็กอิน</a>
            </Button>
          ) : failed ? (
            <Button className="tt-ink h-11" onClick={reload}>
              โหลดอีกครั้ง
            </Button>
          ) : (
            <Button
              className="tt-ink h-11"
              onClick={() => void run()}
              disabled={busy || today || !status}
            >
              {busy ? "กำลังเช็กอิน" : today ? "เช็กอินวันนี้แล้ว" : "เช็กอินวันนี้"}
            </Button>
          )}
          <p role="status" className="min-h-5 text-center text-sm empty:hidden">
            {failed
              ? "โหลดเหรียญของคุณไม่สำเร็จ"
              : note || (streak > 1 && `ติดกัน ${String(streak)} วัน`)}
          </p>
        </div>
      </div>

      {user && <CheckInCalendar refresh={refresh} />}
    </section>
  );
}

/** The lines of the board the tray is cut from. */
function Grain() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full opacity-55"
    >
      <g
        fill="none"
        stroke="var(--tt-wood-dark)"
        strokeWidth="1"
        className="[&>*]:[vector-effect:non-scaling-stroke]"
      >
        <path d="M0 9c160-4 270 3 430 0s260-4 380-1 130 2 190 0" />
        <path d="M0 21c120-2 210 4 330 3s160-9 260-8 250 8 410 4" />
        <path d="M0 38c90 0 150 3 230 2 70-1 90-11 150-11s80 9 150 10 290-4 470-1" />
        <path d="M0 55c100 1 170 2 240-2 60-4 80-6 140-6s80 7 160 9 260-1 460 1" />
        <path d="M322 42c18-6 92-6 112-1-14 6-92 7-112 1z" />
        <path d="M0 72c180 3 300-5 460-2s330 5 540 0" />
        <path d="M0 88c220-3 330 4 520 1s300-4 480 1" />
      </g>
    </svg>
  );
}
