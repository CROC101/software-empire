"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

// tiny pixel sprites: one letter = one palette colour, "." = empty
const HERO = [
  "...kkkk...",
  "..kbbbbk..",
  ".kbbbbbbk.",
  ".kbsssssk.",
  ".kseseesk.",
  "..ksssskk.",
  "..kkrrkk..",
  ".kwwrrwwk.",
  ".kwwwwwwk.",
  "..kwwwwk..",
  "..kk..kk..",
];
const SLIME = [
  "..........",
  "....kk....",
  "...kggk...",
  "..kggggk..",
  ".kgglgggk.",
  ".kgeggegk.",
  "kggggggggk",
  "kgggddgggk",
  ".kggggggk.",
  "..kkkkkk..",
  "..........",
];
const INK: Record<string, string> = {
  k: "var(--em-ink-950)",
  b: "var(--em-blue-600)",
  s: "#f3c9a4",
  e: "var(--em-ink-950)",
  r: "var(--em-coral-500)",
  w: "var(--em-ink-100)",
  g: "var(--em-croc-400)",
  l: "var(--em-croc-200)",
  d: "var(--em-croc-800)",
};

// the game's gold double frame: gold rim, dark line, faint inner gold line
const FRAME =
  "border-2 border-(--em-gold-500) bg-(--em-ink-950) shadow-[inset_0_0_0_2px_var(--em-ink-975),inset_0_0_0_3px_color-mix(in_oklab,var(--em-gold-300)_50%,transparent),0_3px_0_rgb(0_0_0/0.55)]";

function Pixels({ rows, flip }: { rows: string[]; flip?: boolean }) {
  return (
    <svg
      viewBox={`0 0 10 ${rows.length}`}
      shapeRendering="crispEdges"
      className="h-28 w-24"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden
    >
      {rows.flatMap((row, y) =>
        Array.from(row, (ch, x) =>
          ch === "." ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={INK[ch]} />
          ),
        ),
      )}
    </svg>
  );
}

/** A turn-based pixel duel in a gold-framed raid HUD: hits fill a gauge, a full gauge unlocks an ultimate with a cut-in. */
export default function PixelBattle() {
  const still = useReducedMotion();
  const [hp, setHp] = useState(100);
  const [gauge, setGauge] = useState(0);
  const [hit, setHit] = useState<{ id: number; dmg: number; big: boolean; crit: boolean } | null>(
    null,
  );
  const [cutin, setCutin] = useState(false);

  const strike = (big: boolean) => {
    const dmg = big ? 38 : 9 + Math.floor(Math.random() * 6);
    const crit = !big && Math.random() < 0.2;
    setHp((h) => Math.max(0, h - dmg));
    setGauge((g) => (big ? 0 : Math.min(100, g + 34)));
    setHit({ id: Date.now(), dmg, big, crit });
    if (big) {
      setCutin(true);
      setTimeout(() => setCutin(false), 900);
    }
  };
  const reset = () => {
    setHp(100);
    setGauge(0);
    setHit(null);
  };
  const ready = gauge >= 100 && hp > 0;

  return (
    <div className="relative grid size-full min-h-72 overflow-hidden bg-(--em-ink-975) text-(--em-ink-100)">
      <div className="flex items-end justify-center gap-16 px-6 pt-10">
        <motion.div
          key={hit?.id ?? 0}
          animate={still || !hit ? {} : { x: [0, 22, 0] }}
          transition={{ duration: 0.35 }}
        >
          <Pixels rows={HERO} />
        </motion.div>
        <div className="relative">
          <motion.div
            key={`f${hit?.id ?? 0}`}
            animate={still || !hit ? {} : { x: [0, 5, -4, 0], opacity: hp > 0 ? [1, 0.5, 1] : 0.3 }}
            transition={{ duration: 0.3 }}
          >
            <Pixels rows={SLIME} flip />
          </motion.div>
          <AnimatePresence>
            {hit && (
              <motion.span
                key={hit.id}
                initial={{ y: 0, opacity: 1, scale: 1.3 }}
                animate={{ y: still ? 0 : -30, opacity: 0, scale: 1 }}
                transition={{ duration: 0.9 }}
                className={`absolute left-1/2 top-0 -translate-x-1/2 text-center font-black text-(--em-gold-300) [text-shadow:0_2px_0_var(--em-ink-975)] ${hit.big || hit.crit ? "text-4xl" : "text-2xl"}`}
              >
                {hit.crit && (
                  <small className="block text-xs text-(--em-coral-400)">คริติคอล</small>
                )}
                {hit.dmg.toLocaleString("en")}
              </motion.span>
            )}
          </AnimatePresence>
          <div className={`relative mx-auto mt-1 h-5 w-24 p-0.5 ${FRAME}`}>
            <div
              className="h-full origin-left bg-(--em-coral-500) transition-transform"
              style={{ transform: `scaleX(${hp / 100})` }}
            />
            <span className="absolute inset-0 grid place-items-center text-[11px] tabular-nums">
              {hp}/100
            </span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {cutin && (
          <motion.div
            initial={{ x: still ? 0 : "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: still ? 0 : "100%", opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-x-0 top-1/3 flex h-20 -skew-y-3 items-center gap-3 bg-(--em-blue-600) px-6"
            aria-live="polite"
          >
            <Pixels rows={HERO} />
            <p className="text-2xl font-black">ดาบฟ้าผ่า</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`m-3 flex flex-wrap items-center justify-center gap-3 self-end p-3 ${FRAME}`}>
        <div className="h-1.5 w-24 bg-black/60" aria-label={`พลัง ${gauge} จาก 100`} role="img">
          <div
            className="h-full origin-left bg-(--em-violet-500) transition-transform"
            style={{ transform: `scaleX(${gauge / 100})` }}
          />
        </div>
        {hp > 0 ? (
          <>
            <button
              type="button"
              onClick={() => strike(false)}
              className="min-h-11 rounded-md bg-(--em-ink-800) px-4 text-sm"
            >
              โจมตี
            </button>
            <button
              type="button"
              onClick={() => strike(true)}
              disabled={!ready}
              className="min-h-11 rounded-md bg-(--em-blue-600) px-4 text-sm font-semibold disabled:opacity-40"
            >
              ท่าไม้ตาย
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-md bg-(--em-blue-600) px-4 text-sm font-semibold"
          >
            ชนะแล้ว เล่นอีกครั้ง
          </button>
        )}
      </div>
    </div>
  );
}
