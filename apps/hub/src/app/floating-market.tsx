"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { SubsystemLogo, useReducedMotionAfterMount } from "@empire/ui";

import { SLOTS, WORLD, aim, dock, facing, moored, sail, type Point } from "@/lib/floating-market";

export type Shop = { slug: string; name: string; summary: string; accent: string; live: boolean };

const KEYS: Partial<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
/** Below this scale the signs are too small to read, so the picture pans with the raft instead. */
const MIN_SCALE = 0.56;
const START: Point = { x: 800, y: 460 };

const PADS = [
  [250, 545, 44],
  [318, 572, 26],
  [1130, 500, 38],
  [1192, 530, 24],
  [1500, 620, 46],
  [1430, 650, 28],
  [90, 890, 40],
  [545, 925, 34],
  [1060, 905, 42],
  [1130, 930, 24],
] as const;

/** The river, its bank and the lotus pads; one flat drawing that never re-renders. */
function River() {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${String(WORLD.w)} ${String(WORLD.h)}`}
      className="absolute inset-0 size-full"
    >
      <defs>
        <pattern id="fm-ripples" width="200" height="96" patternUnits="userSpaceOnUse">
          <path
            d="M12 22q14 -9 28 0t28 0M118 48q12 -8 24 0t24 0M40 78q10 -7 20 0t20 0"
            fill="none"
            stroke="var(--fm-ripple)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <rect width="1600" height="1000" fill="var(--fm-water)" />
      <rect width="1600" height="1000" fill="url(#fm-ripples)" />
      <path
        d="M0 0H1600V96q-110 26 -230 8t-250 10t-260 -8t-270 10t-250 -10t-340 6Z"
        fill="var(--fm-bank)"
        stroke="var(--fm-line)"
        strokeWidth="4"
      />
      {PADS.map(([x, y, r]) => (
        <g key={`${String(x)}-${String(y)}`} transform={`translate(${String(x)} ${String(y)})`}>
          <path
            d={`M0 0L${String(r)} ${String(-r * 0.2)}A${String(r)} ${String(r * 0.5)} 0 1 1 ${String(r * 0.8)} ${String(-r * 0.3)}Z`}
            fill="var(--em-croc-400)"
            stroke="var(--fm-line)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {r > 36 ? (
            <path
              d="M-10 -4q-16 -10 -8 -24q12 4 12 14q0 -16 10 -24q10 8 8 24q4 -10 14 -12q6 14 -10 22Z"
              fill="var(--em-coral-400)"
              stroke="var(--fm-line)"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          ) : null}
        </g>
      ))}
    </svg>
  );
}

/** A market boat with a striped awning in the app's own colour. Closed shops keep the awning down. */
function Boat({ live }: { live: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 230 236" className="absolute inset-0 size-full">
      <g stroke="var(--fm-line)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="115" cy="212" rx="106" ry="18" fill="var(--fm-shade)" stroke="none" />
        <path d="M44 64V178M186 64V178" stroke="var(--fm-wood-dark)" strokeWidth="9" />
        <rect x="48" y="66" width="134" height="106" fill="var(--fm-inside)" />
        <path
          d="M4 158q18 10 40 10H186q22 0 40 -10q-8 44 -44 52H48q-36 -8 -44 -52Z"
          fill="var(--fm-wood)"
        />
        <path d="M18 184q12 6 34 6H178q22 0 34 -6" fill="none" strokeWidth="3" />
        <path
          d="M34 20H196L220 68q-9 14 -18 14t-17 -14q-9 14 -18 14t-17 -14q-9 14 -18 14t-17 -14q-9 14 -18 14t-17 -14q-9 14 -18 14t-17 -14q-9 14 -18 14t-15 -14Z"
          fill="var(--em-ink-25)"
        />
        <path
          d="M34 20H61L45 68q-9 14 -18 14t-17 -14ZM88 20H115V68q-9 14 -18 14t-17 -14ZM142 20H169L185 68q-9 14 -18 14t-17 -14Z"
          fill="var(--shop)"
        />
        {live ? (
          <>
            <path d="M206 84V98" strokeWidth="3" />
            <ellipse cx="206" cy="112" rx="11" ry="14" fill="var(--em-gold-300)" />
            <path d="M24 84V98" strokeWidth="3" />
            <ellipse cx="24" cy="112" rx="11" ry="14" fill="var(--em-gold-300)" />
          </>
        ) : null}
      </g>
    </svg>
  );
}

/** Every app as a stall on the water; the studio crocodile sails to the one you pick. */
export function FloatingMarket({ shops }: { shops: Shop[] }) {
  const still = useReducedMotionAfterMount();
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const raft = useRef<HTMLDivElement>(null);
  const at = useRef<Point>(START);
  const goal = useRef<Point>(START);
  const held = useRef(new Set<string>());
  const frame = useRef(0);
  const scale = useRef(1);
  const [view, setView] = useState(0);
  const [near, setNear] = useState<number | null>(null);
  const [moving, setMoving] = useState(false);
  const stalls = SLOTS.slice(0, shops.length);
  const shop = near === null ? undefined : shops[near];

  const place = useCallback(() => {
    const { current: b } = box;
    if (!b || !world.current || !raft.current) return;
    const k = scale.current;
    const pan = (p: number, size: number, seen: number) =>
      Math.min(0, Math.max(seen - size * k, seen / 2 - p * k));
    const { x, y } = at.current;
    world.current.style.transform = `translate(${String(pan(x, WORLD.w, b.clientWidth))}px, ${String(pan(y, WORLD.h, b.clientHeight))}px) scale(${String(k)})`;
    raft.current.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
    raft.current.style.zIndex = String(Math.round(y));
  }, []);

  useEffect(() => {
    const { current: b } = box;
    if (!b) return;
    const fit = new ResizeObserver(() => {
      scale.current = Math.max(MIN_SCALE, b.clientWidth / WORLD.w);
      place();
    });
    fit.observe(b);
    return () => {
      fit.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [place]);

  const stop = () => {
    frame.current = 0;
    setMoving(false);
    setView(0);
    setNear(moored(at.current, stalls));
  };

  const run = () => {
    if (frame.current) return;
    setMoving(true);
    let then = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const from = at.current;
      if (held.current.size) {
        let dx = 0;
        let dy = 0;
        for (const key of held.current) {
          dx += KEYS[key]?.[0] ?? 0;
          dy += KEYS[key]?.[1] ?? 0;
        }
        goal.current = { x: from.x + dx * 60, y: from.y + dy * 60 };
      }
      at.current = sail(from, goal.current, dt, stalls);
      place();
      const left = { x: goal.current.x - from.x, y: goal.current.y - from.y };
      if (left.x || left.y) setView(facing(left.x, left.y));
      if (!held.current.size && at.current === goal.current) stop();
      else frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const go = (to: Point) => {
    goal.current = to;
    if (still) {
      at.current = to;
      place();
      setNear(moored(to, stalls));
    } else run();
  };

  const letGo = (key?: string) => {
    if (!held.current.size) return;
    if (key) held.current.delete(key);
    else held.current.clear();
    if (!held.current.size) goal.current = at.current;
  };

  return (
    <section
      data-tide
      id="market"
      className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6"
      aria-labelledby="market-title"
    >
      <h2 id="market-title" className="text-4xl font-black tracking-tight sm:text-6xl">
        ตลาดน้ำ<span className="cw-blue">ของผม</span>
      </h2>
      <p className="mt-4 max-w-md text-muted-foreground">
        มี {shops.length} ร้าน ร้านละหนึ่งระบบ กดร้านไหนจระเข้ก็ลอยไปจอดให้
      </p>
      <div
        ref={box}
        role="group"
        aria-label="แผนที่ตลาดน้ำ กดที่ร้าน หรือใช้ปุ่มลูกศรพาจระเข้ไป"
        tabIndex={0}
        onClick={(e: MouseEvent<HTMLDivElement>) => {
          const seen = world.current?.getBoundingClientRect();
          if (!seen) return;
          const k = scale.current;
          go(aim({ x: (e.clientX - seen.left) / k, y: (e.clientY - seen.top) / k }, stalls));
        }}
        onKeyDown={(e: KeyboardEvent) => {
          if (!KEYS[e.key]) return;
          e.preventDefault();
          held.current.add(e.key);
          run();
        }}
        onKeyUp={(e: KeyboardEvent) => {
          letGo(e.key);
        }}
        onBlur={() => {
          letGo();
        }}
        className="cw-market relative mt-12 h-[27.5rem] cursor-pointer touch-manipulation select-none overflow-hidden rounded-xl border border-border outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--em-blue-500)] sm:aspect-[16/10] sm:h-auto"
      >
        <div
          ref={world}
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: WORLD.w, height: WORLD.h }}
        >
          <River />
          {shops.map((s, i) => {
            const p = SLOTS[i];
            if (!p) return null;
            return (
              <button
                key={s.slug}
                type="button"
                aria-label={`ไปที่ร้าน ${s.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  go(dock(p));
                }}
                className="absolute h-[236px] w-[230px] cursor-pointer rounded-xl outline-offset-4 focus-visible:outline-4 focus-visible:outline-[var(--em-blue-500)]"
                style={
                  {
                    left: p.x - 115,
                    top: p.y - 196,
                    zIndex: Math.round(p.y),
                    "--shop": s.accent,
                  } as CSSProperties
                }
              >
                <Boat live={s.live} />
                <span
                  className={`absolute left-1/2 top-[84px] size-[84px] -translate-x-1/2 overflow-hidden rounded-xl ${s.live ? "" : "opacity-50"}`}
                >
                  <SubsystemLogo base={`/logos/${s.slug}`} className="size-full" />
                </span>
                <span
                  className={`absolute left-1/2 top-[178px] -translate-x-1/2 whitespace-nowrap rounded-lg border-[3px] border-[var(--fm-line)] px-3 text-[23px] font-semibold leading-9 transition-colors ${near === i ? "bg-[var(--em-blue-600)] text-[var(--em-ink-0)]" : "bg-[var(--em-ink-25)] text-[var(--em-ink-900)]"}`}
                >
                  {s.name}
                </span>
              </button>
            );
          })}
          <div ref={raft} className="pointer-events-none absolute left-0 top-0">
            <span
              aria-hidden
              className={`absolute -left-[110px] -top-[34px] h-[76px] w-[220px] rounded-[50%] border-4 border-[var(--fm-ripple)] ${moving ? "cw-wake" : "opacity-0"}`}
            />
            <div className="cw-float">
              <svg
                aria-hidden
                viewBox="0 0 200 84"
                className="absolute -left-[100px] -top-[42px] h-[84px] w-[200px]"
                stroke="var(--fm-line)"
                strokeWidth="4"
              >
                <path
                  d="M4 34V48a96 32 0 0 0 192 0V34Z"
                  fill="var(--em-croc-600)"
                  strokeLinejoin="round"
                />
                <ellipse cx="100" cy="34" rx="96" ry="30" fill="var(--em-croc-400)" />
                <path
                  d="M100 34L22 22M100 34L10 40M100 34L52 58M100 34L148 58M100 34L190 40M100 34L178 22"
                  strokeWidth="2.5"
                  opacity="0.45"
                />
              </svg>
              {Array.from({ length: 8 }, (_, i) => (
                <Image
                  key={i}
                  src={`/mascot/turn/${String(i)}.webp`}
                  alt=""
                  width={480}
                  height={410}
                  sizes="12rem"
                  draggable={false}
                  className={`absolute -left-[82px] -top-[136px] h-[140px] w-[164px] max-w-none ${i === view ? "" : "invisible"}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div aria-live="polite" className="mt-4 flex min-h-28 items-center gap-4 sm:min-h-20">
        {shop ? (
          <>
            <span className="size-14 shrink-0 overflow-hidden rounded-xl">
              <SubsystemLogo base={`/logos/${shop.slug}`} className="size-full" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg font-semibold">{shop.name}</p>
              <p className="text-sm text-muted-foreground">{shop.summary}</p>
            </div>
            {shop.live ? (
              <a
                href={`/go/${shop.slug}`}
                className="cw-btn-blue inline-flex min-h-11 shrink-0 items-center rounded-lg px-4 font-medium transition-colors"
              >
                เข้าร้าน
              </a>
            ) : (
              <span className="shrink-0 text-sm text-muted-foreground">ยังไม่เปิดร้าน</span>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            กดที่ร้านหรือกดผืนน้ำ
            <span className="pointer-coarse:hidden"> ใช้ปุ่มลูกศรบนคีย์บอร์ดก็ได้</span>
          </p>
        )}
      </div>
    </section>
  );
}
