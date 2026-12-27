"use client";

import {
  AppLauncher,
  NimbusNavbar,
  useSectionSpy,
  useTokenColors,
  type NimbusFx,
} from "@empire/ui";
import { DoorOpen, Fish, LampDesk, Store, Waves } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHAPTERS, type ChapterId } from "@/lib/chapters";
import { ROOMS } from "@/lib/house";

// each link plays its own little scene when tapped
const MARKS: Record<ChapterId, { icon: React.ReactNode; fx: NimbusFx }> = {
  desk: { icon: <LampDesk aria-hidden />, fx: "spin" },
  shop: { icon: <Store aria-hidden />, fx: "pop" },
  canal: { icon: <Waves aria-hidden />, fx: "glow" },
  deep: { icon: <Fish aria-hidden />, fx: "drop" },
};
const NAV = [
  { href: "#room-hall", label: "เดินดูบ้าน", icon: <DoorOpen aria-hidden />, fx: "wave" as const },
  ...CHAPTERS.map(({ id, short }) => ({ href: `#${id}`, label: short, ...MARKS[id] })),
];
// what lights which link: nothing in front of the house, the first one in every room of it
const SPOTS = new Map<string, number>([
  ["top", -1],
  ...ROOMS.map((r): [string, number] => [`room-${r.slug}`, 0]),
  ["house-out", 0],
  ...CHAPTERS.map((c, i): [string, number] => [c.id, i + 1]),
]);
const SPY_IDS = [...SPOTS.keys()];

/**
 * The header's water pill: the drop follows the section on screen (or the link you tap), its
 * water tone follows the theme, and the nine-dot app launcher sits at the end of the pill.
 */
export function SiteNav({
  launcher,
  initialTheme,
  className,
}: {
  launcher: React.ComponentProps<typeof AppLauncher>;
  /** The theme the server read from the cookie, used until the page colours can be read. */
  initialTheme?: "light" | "dark";
  className?: string;
}) {
  const [active, setActive] = useState(-1);
  // after a tap the page glides past the sections in between; hold the spy until it lands,
  // or the drop would chase every section it passes and stutter
  const lockedUntil = useRef(0);
  const bg = useTokenColors(["--background"])?.[0];
  const dark = bg ? parseInt(bg.slice(1, 3), 16) < 128 : initialTheme === "dark";

  // scroll spy: the section crossing the band 35–45% down the screen is the current one
  const onEnter = useCallback((id: string) => {
    if (performance.now() < lockedUntil.current) return;
    setActive(SPOTS.get(id) ?? -1);
  }, []);
  useSectionSpy(SPY_IDS, "-35% 0px -55% 0px", onEnter);
  // the glide has landed: let the spy follow the page again
  useEffect(() => {
    const release = () => {
      lockedUntil.current = 0;
    };
    window.addEventListener("scrollend", release);
    return () => {
      window.removeEventListener("scrollend", release);
    };
  }, []);

  return (
    <NimbusNavbar
      label="ส่วนต่าง ๆ ของหน้า"
      items={NAV}
      active={active}
      onChange={(i) => {
        // long glides on long pages; scrollend releases it sooner (and in browsers without it, this does)
        lockedUntil.current = performance.now() + 2500;
        setActive(i);
      }}
      tone={dark ? "dark" : "light"}
      trailing={<AppLauncher {...launcher} />}
      className={className}
    />
  );
}
