import { TAROT_HOME } from "@empire/core/cms-pages";
import { Button, cn } from "@empire/ui";
import { Bell as BellIcon, Megaphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getCheckins } from "@/lib/api";
import { useCmsContent } from "@/lib/cms";
import { bangkokDay } from "@/lib/reading";
import { signInUrl, useSession } from "@/lib/session";
import { Coin } from "./coin";
import { Owl } from "./owl";
import { Sheet } from "./sheet";

const TABS = [
  { id: "all", label: "ทั้งหมด" },
  { id: "coins", label: "เหรียญ" },
  { id: "news", label: "ประกาศ" },
] as const;
type Tab = (typeof TABS)[number]["id"];
type Paid = Awaited<ReturnType<typeof getCheckins>>[number];

const SEEN = "tt-news-seen"; // per device: the announcement the reader already opened
const dayLabel = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const daysAgo = (n: number) => bangkokDay(new Date(Date.now() - n * 86_400_000));

/** The bell in the top bar: coins from check-ins and the owner's announcement, in one sheet. */
export function Bell({ className }: { className: string | false }) {
  const { user } = useSession();
  const cms = useCmsContent(TAROT_HOME);
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [coins, setCoins] = useState<Paid[] | "failed" | null>(null);
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(SEEN) ?? "";
    } catch {
      return "";
    }
  });

  const title = cms.text("announce.title").trim();
  const body = cms.text("announce.body").trim();
  const newsOn =
    (cms.sections().find((s) => s.key === "announce")?.visible ?? true) && Boolean(title || body);
  const newsKey = `${title}|${body}`;
  const unread = newsOn && seen !== newsKey;

  const load = () => {
    if (!user) return;
    getCheckins(daysAgo(30), bangkokDay())
      .then((rows) => {
        setCoins(rows.sort((a, b) => b.day.localeCompare(a.day)));
      })
      .catch((err: unknown) => {
        console.error(err);
        setCoins("failed");
      });
  };

  useEffect(() => {
    if (!unread) return;
    const dialog = ref.current;
    const mark = () => {
      if (!dialog?.open) return;
      setSeen(newsKey);
      try {
        localStorage.setItem(SEEN, newsKey);
      } catch {
        // storage blocked: the dot shows again next visit
      }
    };
    dialog?.addEventListener("toggle", mark);
    return () => dialog?.removeEventListener("toggle", mark);
  }, [unread, newsKey]);

  const showNews = newsOn && tab !== "coins";
  const showCoins = Boolean(user) && tab !== "news";
  const empty =
    !showNews && (tab === "news" || !user || (Array.isArray(coins) && coins.length === 0));

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          ref.current?.showModal();
          load();
        }}
        aria-label={unread ? "การแจ้งเตือน (มีประกาศใหม่)" : "การแจ้งเตือน"}
        className={cn("relative -mr-2 text-foreground hover:bg-foreground/8", className)}
      >
        <BellIcon className="size-[18px]" strokeWidth={1.5} aria-hidden />
        {unread && (
          <span
            aria-hidden
            className="absolute top-2 right-2 size-2 rounded-full border border-background bg-[var(--em-coral-500)]"
          />
        )}
      </Button>
      <Sheet ref={ref} title="การแจ้งเตือน">
        <div role="group" aria-label="เลือกประเภท" className="flex gap-5 border-b">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id);
              }}
              className="relative h-10 text-[15px] text-muted-foreground hover:text-foreground aria-pressed:font-semibold aria-pressed:text-foreground"
            >
              {label}
              {tab === id && (
                <span
                  aria-hidden
                  className="tt-stitch absolute inset-x-0 -bottom-px [--tt-thread:currentColor]"
                />
              )}
            </button>
          ))}
        </div>
        <div className="min-h-64">
          <ul className="divide-y">
            {showNews && (
              <li className="flex gap-3 py-4">
                <Megaphone className="mt-1 size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-pretty text-muted-foreground">{body}</p>
                </div>
              </li>
            )}
            {showCoins &&
              Array.isArray(coins) &&
              coins.map((paid) => (
                <li key={paid.day} className="flex gap-3 py-3">
                  <Coin className="mt-1 size-[18px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p>เช็กอินสำเร็จ ได้ {paid.coins} เหรียญ</p>
                    <p className="text-sm text-muted-foreground">
                      {paid.coins > 10 ? "ครบ 7 วันติดกัน รับโบนัส" : "แวะมาพรุ่งนี้อีกนะ"}
                    </p>
                  </div>
                  <span className="text-sm whitespace-nowrap text-muted-foreground">
                    {paid.day === bangkokDay() ? "วันนี้" : dayLabel.format(new Date(paid.day))}
                  </span>
                </li>
              ))}
          </ul>
          {showCoins && coins === null && (
            <div role="status" className="space-y-5 py-4">
              <span className="sr-only">กำลังโหลดเหรียญ</span>
              {[70, 55, 62].map((width) => (
                <div key={width} className="flex items-center gap-3">
                  <Coin className="size-[18px] opacity-40" />
                  <span
                    className="h-3 rounded-sm bg-muted"
                    style={{ width: `${String(width)}%` }}
                  />
                </div>
              ))}
            </div>
          )}
          {showCoins && coins === "failed" && (
            <div role="alert" className="flex items-center justify-between gap-4 py-4">
              <p>โหลดรายการเหรียญไม่สำเร็จ</p>
              <Button
                variant="outline"
                onClick={() => {
                  setCoins(null);
                  load();
                }}
              >
                ลองใหม่
              </Button>
            </div>
          )}
          {empty && (
            <div className={cn("flex items-end gap-5 pt-8")}>
              <Owl asleep className="w-24 shrink-0" />
              <div className="pb-6">
                <p>
                  {user || tab === "news"
                    ? "ยังไม่มีการแจ้งเตือน"
                    : "เข้าสู่ระบบเพื่อดูเหรียญที่ได้รับ"}
                </p>
                {!user && tab !== "news" && (
                  <Button asChild className="tt-ink mt-3 h-10">
                    <a href={signInUrl(window.location.href)}>เข้าสู่ระบบ</a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </Sheet>
    </>
  );
}
