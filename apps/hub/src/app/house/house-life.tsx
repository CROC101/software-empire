"use client";

import { useAmbience } from "@empire/ui/components/ambience";
import type { CanalMood } from "@empire/ui/components/living-canal";
import { lazy, Suspense, useSyncExternalStore } from "react";
import { useIdle } from "@/lib/use-idle";

const Canal = lazy(() =>
  import("@empire/ui/components/living-canal").then((m) => ({ default: m.LivingCanal })),
);

/** The sky over the house, as <html> has it (public/intro-boot.js). None while the film runs. */
const sky = () => {
  const { classList, dataset } = document.documentElement;
  return classList.contains("em-intro") ? null : ((dataset.house ?? "day") as CanalMood);
};
const watch = (run: () => void) => {
  const observer = new MutationObserver(run);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-house"],
  });
  return () => {
    observer.disconnect();
  };
};

/** Motion and downloads are extras: somebody who asked for less gets the still picture. */
const wanted = () => {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !connection?.saveData && !matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/**
 * The living layer over the still picture: moving water, lamp light, fireflies. Its code comes when
 * the page is idle and somebody stands in front of the house.
 */
export function HouseLife({ awake }: { awake: boolean }) {
  const mood = useSyncExternalStore(watch, sky, () => null);
  // "ปิดพื้นหลัง" in the header switches off everything that moves behind the page
  const { choice } = useAmbience();
  const idle = useIdle({ wait: !awake || !mood });

  if (!idle || !mood || choice === "off" || !wanted()) return null;
  // the file that house.css has picked for this sky and screen, so it is fetched once
  const picture = /url\("?([^")]+)/.exec(
    getComputedStyle(document.documentElement).getPropertyValue("--house-on"),
  )?.[1];
  return (
    picture && (
      <Suspense>
        <Canal
          key={mood}
          className="house-life"
          picture={picture}
          water="/house-water.webp"
          mood={mood}
          awake={awake}
        />
      </Suspense>
    )
  );
}
