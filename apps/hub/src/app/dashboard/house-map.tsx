"use client";

import { SubsystemLogo, useSuggestMemory } from "@empire/ui";
import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { at, FLOORS, ROOMS } from "@/lib/house";
import { HouseEyes } from "../house/house-eyes";
import { WindowMark } from "../house/window-mark";
import { NextUp } from "./next-up";
import "../house/house.css";
import "./house-map.css";

export type App = { slug: string; name: string; summary: string; accent: string; open: boolean };

const ago = new Intl.RelativeTimeFormat("th", { numeric: "auto", style: "short" });
/** "เมื่อวาน", "2 ชม. ที่ผ่านมา" */
function since(time: number) {
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60_000));
  if (minutes < 1) return "เมื่อครู่";
  if (minutes < 60) return ago.format(-minutes, "minute");
  if (minutes < 24 * 60) return ago.format(-Math.round(minutes / 60), "hour");
  return ago.format(-Math.round(minutes / 60 / 24), "day");
}

/**
 * The house as the map of everything, and the same rooms as a list, floor by floor from the attic
 * down. Whatever is pointed at or focused on one side also shows on the other.
 */
export function HouseMap({ apps, children }: { apps: App[]; children: ReactNode }) {
  const [memory, remember] = useSuggestMemory();
  const [here, setHere] = useState<string>();

  // Any /go/ link on this page teaches the guesses, middle clicks and keyboard too
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('[data-learn] a[href^="/go/"]');
      if (a) remember(a.getAttribute("href") ?? "", "");
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
    };
  }, [remember]);

  const point = (e: SyntheticEvent) => {
    setHere((e.target as Element).closest<HTMLElement>("[data-room]")?.dataset.room);
  };
  const leave = () => {
    setHere(undefined);
  };
  const rooms = ROOMS.flatMap((room) => {
    const app = apps.find((a) => a.slug === room.slug);
    return app ? [{ ...room, ...app }] : [];
  });

  return (
    <main
      data-learn
      className="map-page"
      onPointerOver={point}
      onPointerLeave={leave}
      onFocus={point}
      onBlur={leave}
    >
      <div className="map-sky">
        {children}
        <nav aria-label="แผนที่บ้าน" className="house-cam">
          <span className="house-lit" />
          <HouseEyes awake />
          {rooms.map(({ slug, name, place, open, opening, floor }) => {
            const [left, top, width, height] = opening;
            const tag = (
              <span className="map-tag" aria-hidden>
                {name}
                <span>{open ? place : "เร็ว ๆ นี้"}</span>
              </span>
            );
            const box = {
              className: "map-room",
              style: at(opening),
              "data-room": slug,
              "data-here": here === slug || undefined,
              "data-attic": floor === 3 || undefined,
            };
            return open ? (
              <a key={slug} href={`/go/${slug}`} aria-label={`${name} ${place}`} {...box}>
                {tag}
              </a>
            ) : (
              <span key={slug} {...box}>
                <span
                  className="map-dark"
                  style={{
                    // the whole picture without lamps, seen through this one room
                    backgroundSize: `${String(1e4 / width)}% ${String(1e4 / height)}%`,
                    backgroundPosition: `${String((left / (100 - width)) * 100)}% ${String((top / (100 - height)) * 100)}%`,
                  }}
                />
                {tag}
              </span>
            );
          })}
        </nav>
        <span className="house-water" />
      </div>

      <div className="map-list">
        <NextUp apps={apps} memory={memory} />
        <section aria-labelledby="all-apps">
          <h2 id="all-apps" className="font-heading text-lg font-semibold">
            ทุกระบบ
          </h2>
          {[...FLOORS.keys()].reverse().map((floor) => (
            <div key={floor} className="map-floor">
              <h3>{FLOORS[floor]}</h3>
              <ul>
                {rooms
                  .filter((room) => room.floor === floor)
                  .map(({ slug, name, place, summary, accent, open }) => {
                    const last = memory.picks[`/go/${slug}`]?.t;
                    return (
                      <li key={slug} data-room={slug} data-here={here === slug || undefined}>
                        <span
                          aria-hidden
                          style={{ "--tile": accent } as CSSProperties}
                          className="grid size-9 place-items-center overflow-hidden rounded-lg bg-[var(--tile)]"
                        >
                          <SubsystemLogo base={`/logos/${slug}`} className="size-full" />
                        </span>
                        <p className="map-name">
                          {open ? <a href={`/go/${slug}`}>{name}</a> : name}
                          <span>{place}</span>
                        </p>
                        <p className="map-state">
                          <WindowMark lit={open} />
                          {!open ? "เร็ว ๆ นี้" : last ? `เปิดล่าสุด ${since(last)}` : "เปิดใช้งาน"}
                        </p>
                        <p className="map-what">{summary}</p>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
