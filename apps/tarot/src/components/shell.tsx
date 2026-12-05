import { CrocAssistant, HubLauncher, HubSwitcher, MeshMascot, cn } from "@empire/ui";
import { subsystems } from "@empire/core/subsystems";
import { Coins, History, Layers, Sun, UserRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useTarotData } from "@/lib/data";
import { crocFacts } from "@/lib/croc-facts";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session";
import { Bell } from "./bell";
import { IntroSheet, Splash } from "./intro";
import { ProfileForm } from "./profile-form";

const NAV = [
  { to: "/", label: "ไพ่ประจำวัน", icon: Sun },
  { to: "/read", label: "อ่านไพ่", icon: Layers },
  { to: "/history", label: "ประวัติ", icon: History },
  { to: "/me", label: "ฉัน", icon: UserRound },
];

const FACTS = crocFacts(env.hubUrl);

const SECTIONS = [
  { href: "/", label: "ไพ่ประจำวัน", keywords: "daily today วันนี้" },
  { href: "/read", label: "อ่านไพ่", keywords: "read spread ดูดวง" },
  { href: "/history", label: "ประวัติ", keywords: "history ย้อนหลัง" },
  { href: "/zodiac", label: "ราศี", keywords: "zodiac ดวงราศี" },
  { href: "/me", label: "ฉัน", keywords: "me profile โปรไฟล์ ตั้งค่า" },
];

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

/** Night sky, a top bar (owl greeting, coins, bell) and a bottom tab bar like a phone app. */
export function Shell() {
  const { status, profile } = useTarotData();
  // the profile question waits until the first-visit tour is closed: one dialog at a time
  const [introDone, setIntroDone] = useState(false);
  const onIntroDone = useCallback(() => setIntroDone(true), []);
  const navigate = useNavigate();
  return (
    <div className="flex min-h-dvh flex-col text-[var(--em-ink-50)]">
      <div aria-hidden className="tt-sky">
        <div className="tt-stars" />
        <div className="tt-moon" />
        <div className="tt-clouds" />
      </div>
      <header className="mx-auto flex w-full max-w-md items-center gap-2 px-4 pt-3">
        <HubSwitcher
          hubUrl={env.hubUrl}
          apps={subsystems}
          current="tarot"
          cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
          iconOnly
          className="size-11 justify-center rounded-md text-[var(--em-ink-0)] hover:bg-[color-mix(in_oklab,var(--em-ink-0)_10%,transparent)]"
        />
        <div className="mr-auto flex min-w-0 items-center gap-2">
          <MeshMascot kind="owl" className="size-9 shrink-0" />
          <p className="min-w-0 leading-tight">
            <span className="block text-xs text-[var(--em-ink-300)]">{greeting()}</span>
            <span className="block truncate font-heading font-bold text-[var(--em-ink-0)]">
              {profile?.nickname ?? "crocwork tarot"}
            </span>
          </p>
        </div>
        {status && (
          <p className="flex items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--em-ink-975)_60%,transparent)] px-3 py-1 font-heading text-sm font-bold tabular-nums text-[var(--em-gold-300)]">
            <Coins className="size-4" aria-hidden />
            <span className="sr-only">เหรียญ</span>
            {status.coins}
          </p>
        )}
        <HubLauncher
          hubUrl={env.hubUrl}
          current="tarot"
          sections={SECTIONS}
          navigate={(href) => void navigate(href)}
        />
        <Bell />
      </header>
      <main id="content" className="flex-1">
        <Outlet />
      </main>
      <nav
        aria-label="เมนูหลัก"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[color-mix(in_oklab,var(--em-ink-0)_12%,transparent)] bg-[color-mix(in_oklab,var(--em-ink-975)_92%,transparent)] pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end
                className={({ isActive }) =>
                  cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs",
                    isActive ? "text-[var(--em-blue-300)]" : "text-[var(--em-ink-300)]",
                  )
                }
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <CrocAssistant
        facts={FACTS}
        greeting="สวัสดีครับ ผมเป็นจระเข้ประจำห้องไพ่ ถามได้ว่ากระดานไหนใช้กี่เหรียญ หรือหน้าไหนอยู่ตรงไหน"
        unknown="เรื่องนี้ผมยังไม่รู้ครับ ลองบอกเจ้าของเว็บได้เลย"
        contactHref={`${env.hubUrl}/#contact`}
        more="เปิด"
        // sits above the bottom menu bar, which is fixed on every width
        className="bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-3 sm:left-4"
      />
      <Splash />
      <IntroSheet onDone={onIntroDone} />
      {introDone && <Welcome />}
    </div>
  );
}

/** First sign-in: ask for a nickname, birthday and gender before the first reading. */
function Welcome() {
  const { user } = useSession();
  const { profile, loaded } = useTarotData();
  const ref = useRef<HTMLDialogElement>(null);
  const needed = Boolean(user) && loaded && profile === null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (needed && !dialog.open) dialog.showModal();
    if (!needed && dialog.open) dialog.close();
  }, [needed]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="welcome-title"
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-xl border border-[color-mix(in_oklab,var(--em-ink-0)_14%,transparent)] bg-[var(--em-ink-950)] p-5 text-[var(--em-ink-50)] backdrop:bg-black/60"
    >
      <h2 id="welcome-title" className="text-xl font-black text-[var(--em-ink-0)]">
        ยินดีต้อนรับ
      </h2>
      <p className="mb-4 text-sm text-[var(--em-ink-300)]">
        บอกนกฮูกสักนิด เพื่อคำทำนายที่ตรงกับคุณ
      </p>
      {needed && <ProfileForm onSaved={() => ref.current?.close()} />}
    </dialog>
  );
}
