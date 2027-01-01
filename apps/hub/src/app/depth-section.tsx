"use client";

import { ParallaxLayers, ScrollFloat } from "@empire/ui";
import { subsystems } from "@/lib/subsystems";

const STARS = Array.from({ length: 60 }, (_, i) => ({
  // deterministic scatter so server and client render the same sky, without rows
  left: ((i * 0.754877) % 1) * 100,
  top: ((i * 0.56984) % 1) * 70,
  size: (i % 3) + 1,
}));

/** "One-person enterprise" depth header: sky, title, then the apps as a skyline. */
export function DepthSection() {
  return (
    <ParallaxLayers
      className="bg-[var(--em-ink-975)] text-[var(--em-ink-0)]"
      layers={[
        {
          depth: 70,
          node: (
            <div aria-hidden className="size-full">
              {STARS.map((s, i) => (
                <span
                  key={i}
                  className="absolute rounded-full bg-[var(--em-ink-0)]/70"
                  style={{
                    left: `${s.left.toFixed(2)}%`,
                    top: `${s.top.toFixed(2)}%`,
                    width: s.size,
                    height: s.size,
                  }}
                />
              ))}
            </div>
          ),
        },
        {
          // no deeper than the towers, or they cut the last line while it is still being read
          depth: 10,
          className: "flex flex-col items-center justify-center gap-3 px-4 text-center",
          node: (
            <>
              <p className="text-sm font-medium text-[var(--em-ink-400)]">crocwork.studio</p>
              <h2 className="text-5xl font-black leading-none tracking-tight sm:text-8xl">
                <ScrollFloat>
                  One-person
                  <br />
                  Enterprise
                </ScrollFloat>
              </h2>
              <p className="max-w-2xl text-sm text-[var(--em-ink-300)]">
                <span className="block text-balance">
                  PM · Tech Lead · AI Engineer · Designer · DBA · DevOps · QA
                </span>{" "}
                <span className="block text-balance">
                  <span className="inline-block">ตำแหน่งพวกนี้ในบริษัทใหญ่คือเจ็ดคน</span>{" "}
                  <span className="inline-block">
                    ที่นี่คือผมคนเดียว ทำมาแล้ว {subsystems.length} ระบบ
                  </span>
                </span>
              </p>
            </>
          ),
        },
        {
          depth: 10,
          className: "flex items-end",
          node: (
            // the apps as a city skyline: one tower per subsystem, tinted with its accent
            <div
              aria-hidden
              className="flex h-[30%] w-full items-end justify-center gap-[1.5%] px-[4%]"
            >
              {subsystems.map((app, i) => (
                <div
                  key={app.slug}
                  className="flex-1 rounded-t-lg"
                  style={{
                    height: `${String(45 + ((i * 29) % 55))}%`,
                    background: `linear-gradient(to top, var(--em-ink-950), color-mix(in oklch, ${app.accent} 55%, var(--em-ink-950)))`,
                  }}
                />
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}
