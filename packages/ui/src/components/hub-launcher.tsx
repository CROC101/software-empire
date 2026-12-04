"use client";

import { subsystems } from "@empire/core/subsystems";
import { Compass } from "lucide-react";
import { AppLauncher, type LauncherLink } from "./app-launcher";
import { SubsystemLogo } from "./subsystem-logo";

/**
 * The hub-standard Ctrl K launcher for a subsystem: this app's own pages (`sections`), its create
 * shortcuts (`links`) and every other crocwork app through the hub's /go/<slug>. The search learns
 * what this visitor opens after typing what (on the device only), the same engine as the hub's.
 */
export function HubLauncher({
  hubUrl,
  current,
  sections,
  links,
  navigate,
  hotkey,
  className,
}: {
  hubUrl: string;
  /** slug of the app rendering this; left out of the "other apps" list */
  current: string;
  sections: readonly LauncherLink[];
  links?: readonly LauncherLink[];
  /** client-side router push for "/..." links; plain navigation without it */
  navigate?: (href: string) => void;
  /** false when the app owns Ctrl K already */
  hotkey?: boolean;
  className?: string;
}) {
  let hub: string | null = null;
  try {
    hub = new URL(hubUrl).origin;
  } catch {
    // no hub address configured (a bare local run): the launcher still lists this app's pages
  }

  return (
    <AppLauncher
      className={className}
      label="ทางลัด"
      soonLabel="เร็ว ๆ นี้"
      memoryKey={`em-suggest-${current}`}
      navigate={navigate}
      hotkey={hotkey}
      // a compass, not the nine dots: HubSwitcher sits next to it with those
      glyph={<Compass aria-hidden className="relative size-[18px]" strokeWidth={2.2} />}
      labels={{
        search: links?.length ? "ค้นหาหน้า ระบบ หรือสิ่งที่จะสร้าง…" : "ค้นหาหน้าหรือระบบ…",
        sections: "ไปที่",
        apps: "ระบบอื่นของ crocwork",
        links: "สร้างใหม่",
        empty: "ไม่เจอที่ค้นหา",
        often: "ใช้บ่อย",
      }}
      sections={sections}
      links={links}
      apps={
        hub
          ? subsystems
              .filter((s) => s.slug !== current)
              .map((s) => ({
                slug: s.slug,
                name: s.name,
                href: `${hub}/go/${s.slug}`,
                icon: <SubsystemLogo base={`${hub}/logos/${s.slug}`} />,
                accent: s.accent,
              }))
          : []
      }
    />
  );
}
