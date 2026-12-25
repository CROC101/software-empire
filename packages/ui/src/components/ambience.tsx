"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import {
  CloudRain,
  Droplets,
  Flame,
  Flower2,
  Ghost,
  Orbit,
  PartyPopper,
  Snowflake,
  Sparkles,
  TreePine,
  Sun,
  Leaf,
  X,
  type LucideIcon,
} from "lucide-react";
import { FESTIVAL_NAMES, FESTIVALS, festivalFor, type Festival } from "@empire/core/festivals";
import { currentPlace, rememberPlace } from "@empire/core/place";
import {
  currentAmbience,
  currentChoice,
  resolvedNow,
  seasonFor,
  subscribeTheme,
  type Ambience as AmbienceChoice,
  type Season,
} from "@empire/core/theme";
import { cn } from "../lib/cn";
import { useTokenColors } from "../lib/token-colors";
import { useLiveWeather } from "./live-sky";
import { DataRain } from "./data-rain";
import { MurmurationWordmark } from "./murmuration-wordmark";

// drawn only when a sky is on or the picker is opened, so an app's first load does not carry them
const SkyBackdrop = lazy(() => import("./sky-backdrop").then((m) => ({ default: m.SkyBackdrop })));
const Festive = lazy(() => import("./festive").then((m) => ({ default: m.Festive })));
const Garland = lazy(() => import("./festive").then((m) => ({ default: m.Garland })));
const AmbiencePicker = lazy(() =>
  import("./ambience-picker").then((m) => ({ default: m.AmbiencePicker })),
);

/**
 * Portfolio-wide ambience: the real sky behind the page (sky-backdrop.tsx), and over it the season
 * or the festival of the visitor's own country (festive.tsx).
 * The choice is the shared `em-ambience` cookie, so every app shows the same sky.
 *
 * Cost: a fixed, pointer-events-none layer of ≤40 elements animating transform + opacity only
 * (compositor), `contain: strict` so it never triggers layout. Hidden tabs pause CSS animations
 * on their own; reduced motion keeps the still sky and drops every particle.
 */

/** Seasons and festivals drawn by CSS alone; every other festival is a motif of festive.tsx. */
const COUNT = {
  space: 5,
  rain: 40,
  snow: 34,
  bloom: 18,
  summer: 22,
  leaves: 22,
  halloween: 12,
  loykrathong: 16,
  christmas: 34,
  newyear: 30,
  songkran: 28,
} satisfies Partial<Record<Season, number>>;
type Drawn = keyof typeof COUNT;
const isDrawn = (season: Season): season is Drawn => season in COUNT;
const isFestival = (season: AmbienceChoice): season is Festival => season in FESTIVAL_NAMES;

// deterministic scatter: same markup on server and client
const at = (i: number, a: number, b: number) => (((i * a) % b) + b) % b;

/* live preview while the picker is open: the page sky follows the highlighted card, without
   writing the shared cookie until the user confirms */
let preview: AmbienceChoice | null = null;
const previewSubs = new Set<() => void>();
export function setAmbiencePreview(value: AmbienceChoice | null) {
  preview = value;
  previewSubs.forEach((notify) => notify());
}
const subscribePreview = (notify: () => void) => {
  previewSubs.add(notify);
  return () => previewSubs.delete(notify);
};

export function useAmbience(): {
  choice: AmbienceChoice;
  season: Season | null;
  dark: boolean;
} {
  const saved = useSyncExternalStore(subscribeTheme, currentAmbience, () => "off" as const);
  const previewing = useSyncExternalStore(
    subscribePreview,
    () => preview,
    () => null,
  );
  const choice = previewing ?? saved;
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => resolvedNow(currentChoice()) === "dark",
    () => false,
  );
  // date read after mount so the server render never guesses a different season
  const [date, setDate] = useState<[number, number, number] | null>(null);
  useEffect(() => {
    const d = new Date();
    setDate([d.getMonth(), d.getDate(), d.getFullYear()]);
  }, []);
  const weather = useLiveWeather();
  if (choice === "off" || date === null) return { choice, season: null, dark };
  if (choice !== "auto") return { choice, season: choice, dark };
  // a festival wins over the weather, real rain over the calendar, day or night
  const { lat, country } = currentPlace();
  // the live weather is Chiang Mai's, so it only speaks for Thailand
  const raining = country === "TH" && weather?.rain;
  const season =
    festivalFor(date[0], date[1], date[2], country) ?? (raining ? "rain" : seasonFor(date[0], lat));
  return { choice, season, dark };
}

// rain over a page: glowing light at night, deep ink by day (a pale page would swallow light)
const RAIN_DARK = ["--em-sky-500", "--em-blue-500", "--em-violet-400"] as const;
const RAIN_LIGHT = ["--em-blue-600", "--em-blue-700", "--em-violet-600"] as const;
// bats: body, membrane, the rim the light catches (festival gold); a touch lighter by night so
// they read against the dark page
const BATS_DARK = ["--em-ink-800", "--em-ink-700", "--em-gold-500"] as const;
const BATS_LIGHT = ["--em-ink-950", "--em-ink-800", "--em-gold-500"] as const;

/**
 * `rich` (the portfolio): the rainy season becomes DataRain over the whole page, parting round
 * the pointer, and Halloween sends a flock of bats that keeps forming BOO (MurmurationWordmark, clear sky). Without it (the working apps), the light CSS particles only.
 */
export function Ambience({ rich = false }: { rich?: boolean }) {
  const { season, dark } = useAmbience();
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    // no matchMedia (test DOMs, very old embedded browsers): no sky at all

    if (typeof window.matchMedia !== "function") return;
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(q.matches);
    const on = () => setReduced(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  if (!season || reduced === null) return null;
  // on <body>: a header with backdrop-filter is the containing block of its fixed children, so a
  // sky rendered from inside it (HubSwitcher) would be trapped in the header
  return createPortal(
    <Suspense fallback={null}>
      <SkyBackdrop season={season} dark={dark} rich={rich} />
      {rich && isFestival(season) && <Garland festival={season} rich />}
      {!reduced && <Sky season={season} dark={dark} rich={rich} />}
      {!reduced && rich && dark && season !== "space" && <Meteors count={4} />}
    </Suspense>,
    document.body,
  );
}

/**
 * The season seen through a window: the same sky, smaller, inside the parent's box. CSS hides it under reduced
 * motion.
 */
export function WindowSeason() {
  const { season, dark } = useAmbience();
  if (!season) return null;
  return (
    <Suspense fallback={null}>
      <div className="em-ambience-box">
        <Sky season={season} dark={dark} rich={false} />
      </div>
    </Suspense>
  );
}

function Sky({ season, dark, rich }: { season: Season; dark: boolean; rich: boolean }) {
  const rainColors = useTokenColors(dark ? RAIN_DARK : RAIN_LIGHT);
  const batColors = useTokenColors(dark ? BATS_DARK : BATS_LIGHT);
  if (rich && season === "rain") {
    const [calm = "", mid = "", hot = ""] = rainColors ?? [];
    return rainColors ? (
      <DataRain
        overlay
        tone={dark ? "dark" : "light"}
        count={dark ? 2600 : 1800}
        flowSpeed={1.15}
        obstacleRadius={58}
        palette={{ calm, mid, hot }}
      />
    ) : null;
  }
  if (rich && season === "halloween") {
    // a flock of bats that keeps closing into BOO, on a clear sky over the page
    const [body = ""] = batColors ?? [];
    return batColors ? (
      <div aria-hidden className="vt-live pointer-events-none fixed inset-0 z-[60]">
        <MurmurationWordmark
          word="BOO"
          birds={1600}
          palette={{ ink: body }}
          transparent
          reeds={false}
          interactive={false}
          flyFor={7}
          holdFor={3}
          fontFamily='"Plus Jakarta Sans UI", sans-serif'
          height="100svh"
        />
      </div>
    ) : null;
  }
  if (!isDrawn(season)) return <Festive festival={season} />;
  return <Particles season={season} count={COUNT[season]} />;
}

function Particles({ season, count }: { season: Drawn; count: number }) {
  return (
    <div aria-hidden className={cn("em-ambience", `em-ambience--${season}`)}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          style={
            {
              "--x": `${String(at(i, 37, 100))}%`,
              "--y": `${String(at(i, 23, 60))}%`,
              "--d": `${String(at(i, 53, 97) / 10)}s`,
              "--t": `${String(season === "space" || season === "halloween" ? 7 + at(i, 3, 6) : 5 + at(i, 7, 9))}s`,
              "--s": String(0.55 + at(i, 13, 10) / 20),
            } as CSSProperties
          }
        >
          <i />
        </span>
      ))}
    </div>
  );
}

/** Falling snow on its own, for an app with its own on/off switch. CSS hides it under reduced motion. */
export function Snow({ count = COUNT.snow }: { count?: number }) {
  return <Particles season="snow" count={count} />;
}

/** Meteors inside one dark band only (position: absolute), whatever the page-wide ambience. */
export function Meteors({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden className="em-ambience em-ambience--space em-ambience--local">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          style={
            {
              "--x": `${String(40 + at(i, 29, 60))}%`,
              "--y": `${String(at(i, 31, 50))}%`,
              "--d": `${String(1 + at(i, 41, 70) / 10)}s`,
              "--t": `${String(6 + at(i, 5, 5))}s`,
              "--s": String(0.6 + at(i, 13, 10) / 25),
            } as CSSProperties
          }
        >
          <i />
        </span>
      ))}
    </div>
  );
}

export const LABEL = {
  ...Object.fromEntries(FESTIVALS.map((id) => [id, FESTIVAL_NAMES[id].th])),
  auto: "ตามเวลาจริง",
  space: "อวกาศและดาวตก",
  rain: "ฝน",
  snow: "หนาว",
  bloom: "ดอกคูน",
  summer: "หน้าร้อน",
  leaves: "ใบไม้ร่วง",
  off: "ปิด",
} as Record<AmbienceChoice, string>;
export const ICON = {
  ...Object.fromEntries(FESTIVALS.map((id) => [id, PartyPopper])),
  auto: Sparkles,
  space: Orbit,
  rain: CloudRain,
  snow: Snowflake,
  bloom: Flower2,
  summer: Sun,
  leaves: Leaf,
  halloween: Ghost,
  loykrathong: Flame,
  christmas: TreePine,
  songkran: Droplets,
  off: X,
} as Record<AmbienceChoice, LucideIcon>;

/** Round button showing the current sky; opens the picker sheet. */
export function AmbienceButton({
  cookieDomain,
  className,
}: {
  cookieDomain?: string;
  className?: string;
}) {
  const saved = useSyncExternalStore(subscribeTheme, currentAmbience, () => "auto" as const);
  const [open, setOpen] = useState(false);
  const Icon = ICON[saved];
  useEffect(() => void rememberPlace(cookieDomain), [cookieDomain]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`พื้นหลัง: ${LABEL[saved]}`}
        aria-label={`เลือกพื้นหลัง (ตอนนี้: ${LABEL[saved]})`}
        aria-haspopup="dialog"
        className={cn(
          "inline-grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background text-foreground transition-transform active:scale-90",
          className,
        )}
      >
        <Icon aria-hidden className="size-[18px]" />
      </button>
      {open && (
        <Suspense fallback={null}>
          <AmbiencePicker cookieDomain={cookieDomain} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
