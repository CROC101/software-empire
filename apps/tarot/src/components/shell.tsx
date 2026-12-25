import { Button, CrocAssistant, HubLauncher, HubSwitcher, cn } from "@empire/ui";
import { subsystems } from "@empire/core/subsystems";
import { BookOpen, RotateCw, UserRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router";
import { useTarotData } from "@/lib/data";
import { crocFacts } from "@/lib/croc-facts";
import { env } from "@/lib/env";
import { homePose } from "@/lib/poses";
import { signInUrl, useSession } from "@/lib/session";
import { Bell } from "./bell";
import { Coin } from "./coin";
import { CardIcon, FanIcon, WheelIcon } from "./icons";
import { arriving, IntroSheet } from "./intro";
import { ProfileForm } from "./profile-form";
import { SceneProvider } from "./scene";
import { Sheet } from "./sheet";

const FACTS = crocFacts(env.hubUrl);

const PLACES = [
  {
    href: "/",
    label: "ไพ่ประจำวัน",
    short: "วันนี้",
    keywords: "daily today วันนี้",
    icon: CardIcon,
  },
  {
    href: "/read",
    label: "อ่านไพ่",
    short: "อ่านไพ่",
    keywords: "read spread ดูดวง",
    icon: FanIcon,
  },
  { href: "/zodiac", label: "ราศี", short: "ราศี", keywords: "zodiac ดวงราศี", icon: WheelIcon },
  {
    href: "/history",
    label: "ประวัติ",
    short: "ประวัติ",
    keywords: "history ย้อนหลัง",
    icon: BookOpen,
  },
  {
    href: "/me",
    label: "ฉัน",
    short: "ฉัน",
    keywords: "me profile โปรไฟล์ ตั้งค่า",
    icon: UserRound,
  },
];

const SECTIONS = PLACES.map(({ href, label, keywords }) => ({ href, label, keywords }));

/** Good morning / afternoon / evening, by the Bangkok clock. */
function greeting() {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Asia/Bangkok",
    }).format(new Date()),
  );
  return h < 12 ? "สวัสดีตอนเช้า" : h < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";
}

/** The table by the water, the bar above it and, on a phone, the tabs under the thumb. */
export function Shell() {
  // the profile question waits until the first-visit tour is closed: one dialog at a time
  const [introDone, setIntroDone] = useState(false);
  const onIntroDone = useCallback(() => {
    setIntroDone(true);
  }, []);
  const { pathname } = useLocation();
  return (
    // opaque: the table has its own sky, so the shared one behind the page stays hidden
    <div className="relative isolate flex min-h-dvh flex-col bg-background">
      <SceneProvider first={homePose}>
        <a
          href="#content"
          className="sr-only z-50 rounded-md bg-background focus:not-sr-only focus:fixed focus:px-4 focus:py-2 focus:top-3 focus:left-3"
        >
          ข้ามไปที่เนื้อหา
        </a>
        <Header />
        <main
          id="content"
          className={cn(
            "mx-auto w-full max-w-[90rem] flex-1 px-4 pb-28 sm:px-6 lg:px-24 lg:pb-24",
            arriving && "tt-arrive",
          )}
        >
          {/* only another page moves the whole page; what changes inside one moves by itself */}
          <ViewTransition key={pathname} default="none" enter="tt-page" exit="tt-page">
            <div className="flow-root">
              <Outlet />
            </div>
          </ViewTransition>
        </main>
      </SceneProvider>
      <Tabs />
      <CrocAssistant
        facts={FACTS}
        greeting="สวัสดีครับ ผมเป็นจระเข้ประจำห้องไพ่ ถามได้ว่ากระดานไหนใช้กี่เหรียญ หรือหน้าไหนอยู่ตรงไหน"
        unknown="เรื่องนี้ผมยังไม่รู้ครับ ลองบอกเจ้าของเว็บได้เลย"
        contactHref={`${env.hubUrl}/#contact`}
        more="เปิด"
        className="max-lg:right-1.5 max-lg:bottom-[calc(0.5rem+env(safe-area-inset-bottom))] max-lg:left-auto! max-lg:[&>*:not(button)]:right-0 max-lg:[&>*:not(button)]:left-auto max-lg:[&>button]:size-12 max-lg:[&>button]:shadow-none max-lg:[&>button>svg]:size-12"
      />
      <IntroSheet onDone={onIntroDone} />
      {introDone && <Welcome />}
      <ScrollRestoration />
    </div>
  );
}

/** Over the water beside the card table a control stands on a disc of its own. */
const BUOY = "rounded-full bg-background hover:bg-muted";

function Header() {
  const { profile } = useTarotData();
  const navigate = useNavigate();
  const buoy = useLocation().pathname === "/read" && BUOY;
  const top = useRef<HTMLSpanElement>(null);
  const [stuck, setStuck] = useState(false);
  // over the sky the bar is clear; once the page slides under it, it is paper
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => {
      setStuck(!(entry?.isIntersecting ?? true));
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
    };
  }, []);
  return (
    <>
      <span ref={top} aria-hidden className="absolute top-0 h-2 w-px" />
      <header
        className={cn(
          "vt-top z-30 border-b lg:sticky lg:top-0",
          stuck ? "lg:border-border lg:bg-background" : "border-transparent",
        )}
      >
        <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-2 px-4 sm:px-6 lg:h-16 lg:px-24">
          <HubSwitcher
            hubUrl={env.hubUrl}
            apps={subsystems}
            current="tarot"
            cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
            iconOnly
            className="-ml-2 size-11 justify-center rounded-md border-transparent bg-transparent p-0 text-foreground hover:bg-foreground/8"
          />
          <div className="min-w-0 leading-tight">
            <p className="text-xs">{greeting()}</p>
            <p className="truncate text-[15px] font-semibold">
              {profile?.nickname ?? "crocwork tarot"}
            </p>
          </div>

          <nav aria-label="เมนูหลัก" className="mx-auto hidden gap-1 lg:flex">
            {PLACES.map(({ href, label }) => (
              <NavLink
                key={href}
                to={href}
                end
                className="relative grid h-10 place-items-center rounded-md px-3.5 text-[15px] hover:bg-foreground/6 aria-[current=page]:font-semibold"
              >
                {({ isActive }) => (
                  <>
                    {label}
                    {isActive && (
                      <span
                        aria-hidden
                        className="tt-stitch absolute inset-x-3.5 bottom-1 [--tt-thread:currentColor]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 max-lg:ml-auto">
            <Coins className={buoy} />
            <HubLauncher
              hubUrl={env.hubUrl}
              current="tarot"
              sections={SECTIONS}
              navigate={(href) => void navigate(href)}
              className={cn(
                "size-10 border-transparent bg-transparent text-foreground shadow-none hover:bg-foreground/8 [&_svg]:stroke-[1.5] [&_svg]:text-foreground",
                buoy,
              )}
            />
            <Bell className={buoy} />
          </div>
        </div>
      </header>
    </>
  );
}

/** What you have to spend, always honest: signed out, loading, failed or the number. */
function Coins({ className }: { className: string | false }) {
  const { user, ready } = useSession();
  const { status, failed, reload } = useTarotData();
  if (!ready) return null;
  if (!user)
    return (
      <Button asChild size="sm" className="tt-ink mr-1">
        <a href={signInUrl(window.location.href)}>เข้าสู่ระบบ</a>
      </Button>
    );
  if (failed)
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={reload}
        aria-label="โหลดเหรียญไม่สำเร็จ ลองใหม่"
        className={cn(className)}
      >
        <RotateCw className="size-4" strokeWidth={1.5} aria-hidden />
        เหรียญ
      </Button>
    );
  return (
    <Link
      to="/#coins"
      aria-busy={!status}
      className={cn(
        "flex h-10 items-center gap-1.5 rounded-md px-2.5 font-semibold tabular-nums hover:bg-foreground/8",
        className,
      )}
    >
      <Coin />
      {status ? status.coins : <span className="h-3 w-6 rounded-sm bg-foreground/15" />}
      <span className="sr-only">{status ? "เหรียญ" : "กำลังโหลดเหรียญ"}</span>
    </Link>
  );
}

function Tabs() {
  return (
    <nav
      aria-label="เมนูหลัก"
      className="vt-top fixed inset-x-0 bottom-0 z-30 border-t bg-background pr-15 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-[34rem]">
        {PLACES.map(({ href, short, icon: Icon }) => (
          <NavLink
            key={href}
            to={href}
            end
            className="relative flex flex-1 flex-col items-center justify-center gap-1 text-xs text-muted-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
          >
            {({ isActive }) => (
              <>
                <Icon className="size-[18px]" strokeWidth={1.5} />
                {short}
                {isActive && (
                  <span
                    aria-hidden
                    className="tt-stitch absolute bottom-2 w-8 [--tt-thread:currentColor]"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

/** Asked once, right after the first sign-in: the reading talks to a person, not to an account. */
function Welcome() {
  const { user } = useSession();
  const { profile, loaded } = useTarotData();
  const ref = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const isNew = Boolean(user) && loaded && profile === null;
  // the profile page asks the same itself
  const asking = pathname !== "/me" && isNew;
  const asked = useRef(false);
  useEffect(() => {
    if (!asking || asked.current) return;
    asked.current = true;
    ref.current?.showModal();
    // it opened by itself, so no button in it is marked as chosen
    ref.current?.focus();
  }, [asking]);
  return (
    <Sheet ref={ref} title="ยินดีต้อนรับ">
      <p className="mb-5 text-muted-foreground">
        บอกนกฮูกสักนิด จะได้เรียกชื่อถูกและเปิดราศีให้ตรง
      </p>
      <ProfileForm onSaved={() => ref.current?.close()} />
    </Sheet>
  );
}
