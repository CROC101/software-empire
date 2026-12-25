import { useReducedMotionAfterMount } from "@empire/ui";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { memo, useEffect, useMemo, useRef, type PointerEvent } from "react";
import { moonPath } from "@/lib/moon";
import { farOf, NORTH_FIGURES, onWheel, ZODIAC_FIGURES, type Figure } from "@/lib/stars";
import { datesOf, degreeOf, SIGNS, type Sign } from "@/lib/zodiac";
import { SignGlyph } from "./glyphs";

/*
 * A planisphere on a wooden stand. The print is one sheet that turns: the year round the rim, the
 * twelve signs, and the real sky with its middle at the pole of the sun's path. The light, the pin
 * and the brass tongue stay where they are.
 */

const EASE = [0.22, 1, 0.36, 1] as const;
const n = (v: number) => v.toFixed(2);
const at = (deg: number, r: number) => onWheel(deg, r).map(n).join(" ");
/** the turn that brings a degree of the year to the top */
const turned = (deg: number) => `rotate(${n(15 - deg)})`;

const DAYS = Array.from({ length: 365 }, (_, i) => {
  const date = new Date(Date.UTC(2001, 0, 1 + i));
  return { deg: degreeOf(date.toISOString().slice(0, 10)), day: date.getUTCDate() };
});
const monthName = new Intl.DateTimeFormat("th-TH", { month: "short", timeZone: "UTC" });
const MONTHS = Array.from({ length: 12 }, (_, m) => ({
  deg: degreeOf(`2001-${String(m + 1).padStart(2, "0")}-16`),
  name: monthName.format(Date.UTC(2001, m, 16)),
}));

/** The rim with the dates, the ring with the signs, and the sky inside them. */
function rings(r: number) {
  const dates = r - Math.min(28, Math.max(19, r * 0.095));
  return { r, dates, sky: dates - Math.min(70, Math.max(45, r * 0.24)) };
}

const dot = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;

/** Stars as dots, larger when brighter, and lines that stop short of them as in a star atlas. */
function engrave({ stars, lines }: Figure, sky: number) {
  const k = Math.sqrt(sky / 170);
  const points = stars.map(([x, y, mag]) => ({
    x: x * sky,
    y: y * sky,
    r: Math.max(0.6, 2.7 - mag * 0.46) * k,
  }));
  let links = "";
  for (const chain of lines)
    for (let i = 1; i < chain.length; i++) {
      const a = points[chain[i - 1] ?? -1];
      const b = points[chain[i] ?? -1];
      if (!a || !b) continue;
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const [from, to] = [a.r + 1.6, length - b.r - 1.6];
      if (to <= from) continue;
      const along = (d: number) =>
        `${n(a.x + ((b.x - a.x) * d) / length)} ${n(a.y + ((b.y - a.y) * d) / length)}`;
      links += `M${along(from)}L${along(to)}`;
    }
  return { dots: points.map((p) => dot(p.x, p.y, p.r)).join(""), links };
}

/** What does not change while the wheel turns: paper, dates, the sky, the sun and the moon. */
const Print = memo(function Print({ r, sun, phase }: { r: number; sun: number; phase: number }) {
  const { dates, sky } = rings(r);
  const path = farOf(0) * sky;
  const north = NORTH_FIGURES.map((figure) => engrave(figure, sky));
  const ticks = DAYS.map(({ deg, day }) => {
    const inner = day === 1 ? dates : r - (day % 5 ? 3.5 : 5.5);
    return `M${at(deg, r - 0.5)}L${at(deg, inner)}`;
  }).join("");
  const borders = (from: number, to: number) =>
    SIGNS.map((_, i) => `M${at(30 * i, from)}L${at(30 * i, to)}`).join("");
  return (
    <>
      <circle r={r} fill="var(--tt-paper)" />
      <g fill="none" stroke="var(--tt-paper-ink)" strokeWidth="0.7">
        <path d={ticks} opacity="0.55" />
        <circle r={dates} opacity="0.5" />
        <path d={borders(sky, dates)} opacity="0.35" />
      </g>
      {MONTHS.map(({ deg, name }) => (
        <text
          key={name}
          transform={turned(deg)}
          y={-dates - 4}
          textAnchor="middle"
          fontSize="12"
          fill="var(--tt-paper-ink)"
        >
          {name}
        </text>
      ))}

      <circle r={sky} fill="var(--tt-back-bg)" />
      <g fill="none" stroke="var(--tt-back-ink)">
        <path d={borders(path, sky)} strokeWidth="0.6" opacity="0.2" />
        <circle r={path} strokeWidth="0.8" opacity="0.5" />
        <circle r={sky - 2.5} strokeWidth="0.6" opacity="0.35" />
        <path d={north.map((f) => f.links).join("")} strokeWidth="0.6" opacity="0.34" />
      </g>
      <path d={north.map((f) => f.dots).join("")} fill="var(--tt-back-ink)" opacity="0.5" />

      {/* today: the sun on its path, a line from it to the date, and the moon where it stands */}
      <g transform={turned(sun)}>
        <path d={`M0 ${n(-path - 9)}V${n(-sky)}`} stroke="var(--tt-coin)" strokeWidth="1" />
        <path d={`M-3.6 ${n(-dates)}h7.2L0 ${n(-dates - 5)}z`} fill="var(--tt-coin-dark)" />
        <circle cy={-path} r="7.6" fill="var(--tt-back-bg)" />
        <circle cy={-path} r="5.4" fill="var(--tt-coin-lit)" />
      </g>
      <g transform={`${turned(sun + phase * 360)} translate(0 ${n(-path)})`}>
        <circle r="7.6" fill="var(--tt-back-bg)" />
        <circle r="5.4" fill="none" stroke="var(--tt-back-ink)" strokeWidth="0.6" opacity="0.6" />
        <path d={moonPath(phase, 5.4)} fill="var(--em-ink-0)" />
      </g>
    </>
  );
});

/** The twelve signs: the one under the tongue is printed in reverse and its stars come forward. */
const Signs = memo(function Signs({ r, sign, own }: { r: number; sign: Sign; own: Sign | null }) {
  const { dates, sky } = rings(r);
  const figures = useMemo(
    () => SIGNS.map(({ id }) => engrave(ZODIAC_FIGURES[id] ?? { stars: [], lines: [] }, sky)),
    [sky],
  );
  const band = dates - sky;
  const glyph = band * 0.4;
  const plate = `M${at(0, sky - 0.5)}L${at(0, dates)}A${n(dates)} ${n(dates)} 0 0 0 ${at(30, dates)}L${at(30, sky - 0.5)}A${n(sky)} ${n(sky)} 0 0 1 ${at(0, sky - 0.5)}z`;
  const slice = `M${at(0, farOf(28) * sky)}L${at(0, sky)}A${n(sky)} ${n(sky)} 0 0 0 ${at(30, sky)}L${at(30, farOf(28) * sky)}z`;
  return SIGNS.map((s, i) => {
    const on = s === sign;
    const { dots, links } = figures[i] ?? { dots: "", links: "" };
    return (
      <g key={s.id}>
        <g
          className="transition-opacity duration-[220ms]"
          opacity={on ? 1 : 0.62}
          fill="var(--tt-back-ink)"
        >
          <path d={links} fill="none" stroke="var(--tt-back-ink)" strokeWidth={on ? 1 : 0.7} />
          <path d={dots} />
        </g>
        <g transform={`rotate(${String(-30 * i)})`}>
          {on && (
            <>
              <path d={slice} fill="var(--tt-back-ink)" opacity="0.08" />
              <path d={plate} fill="var(--tt-back-bg)" />
            </>
          )}
          <g color={on ? "var(--tt-back-ink)" : "var(--tt-paper-ink)"}>
            <SignGlyph
              id={s.id}
              x={-glyph / 2}
              y={-dates + band * 0.13}
              width={glyph}
              height={glyph}
            />
            <text
              y={-dates + band * 0.86}
              textAnchor="middle"
              fontSize={Math.max(13, Math.min(17, band * 0.26))}
              fontWeight="600"
              fill="currentColor"
            >
              {s.th}
            </text>
          </g>
          {s === own && (
            <>
              <circle cx="-0.8" cy={-sky + 9} r="4.2" fill="var(--tt-coin-dark)" />
              <circle cy={-sky + 8} r="3.6" fill="var(--tt-coin)" />
              <circle cx="1" cy={-sky + 7} r="1.2" fill="var(--tt-coin-lit)" />
            </>
          )}
        </g>
      </g>
    );
  });
});

/** Post, perch and foot, in hundredths of the wheel's radius, with its middle at 0. */
export const WHEEL = { perch: 121, foot: 129 };

function Woodwork() {
  return (
    <>
      <path d="M-6.5-116h13v226h-13z" fill="var(--tt-wood)" />
      <path d="M3.4-116h3.1v226H3.4z" fill="var(--tt-wood-lit)" />
      <path d="M-6.5-116h2.4v226h-2.4z" fill="var(--tt-wood-dark)" />
      <path d="M-33-121h66a3.4 3.4 0 0 1 0 6.8h-66a3.4 3.4 0 0 1 0-6.8z" fill="var(--tt-wood)" />
      <path d="M-33-120.4h66" stroke="var(--tt-wood-lit)" strokeWidth="1.4" />
      <path d="M-33-114.8h66" stroke="var(--tt-wood-dark)" strokeWidth="1.1" />
      <path d="M-57 106H57l6 8H-63z" fill="var(--tt-wood-lit)" />
      <path d="M-9 106H9l1.6 4h-21.2z" fill="var(--tt-wood-dark)" />
      <path
        d="M-63 114H63v13.6a1.4 1.4 0 0 1-1.4 1.4H-61.6a1.4 1.4 0 0 1-1.4-1.4z"
        fill="var(--tt-wood)"
      />
      <path d="M-63 114.3H63" stroke="var(--tt-rim)" strokeWidth="0.5" opacity="0.55" />
      <g
        fill="none"
        stroke="var(--tt-wood-dark)"
        strokeLinecap="round"
        strokeWidth="0.4"
        opacity="0.5"
      >
        <path d="M-63 117c18-1 34 .6 52 0s40-1 58 0 12 .4 16 .2M-63 125.6c22 .4 40-1 60-.4s38 1 66-.2" />
        <path d="M-63 121c10 0 14-1.4 22-1.4s9 2.8 2 3-14-.2-24 .2M63 120.6c-8 0-12 1-18 1" />
      </g>
    </>
  );
}

/** The brass tongue that every stud on the rim pushes aside. */
function Tongue() {
  return (
    <>
      <path d="M-3.4-112h6.8L.9-93.4a.9.9 0 0 1-1.8 0z" fill="var(--tt-coin)" />
      <path d="M0-112h3.4L.9-93.4a.9.9 0 0 1-.9.8z" fill="var(--tt-coin-lit)" />
      <circle cy="-112.4" r="4" fill="var(--tt-coin-dark)" />
      <circle cx=".4" cy="-112.8" r="3.3" fill="var(--tt-coin)" />
      <path d="M-1.8-111l4.4-3.6" stroke="var(--tt-coin-dark)" strokeWidth=".9" />
    </>
  );
}

/**
 * The wheel itself, `r` px large, in the middle of a parent that is placed on the page. Turn it by
 * hand, tap a sign, or use the arrow keys: `onPick` is told every sign that comes to the top.
 */
export function StarWheel({
  r,
  sign,
  own,
  sun,
  phase,
  onPick,
}: {
  r: number;
  sign: Sign;
  own: Sign | null;
  /** where the sun stands today, in degrees from the start of เมษ */
  sun: number;
  phase: number;
  onPick: (sign: Sign) => void;
}) {
  const reduce = useReducedMotionAfterMount();
  const index = SIGNS.indexOf(sign);
  // it swings into place when the page opens, which shows that it turns
  const turn = useMotionValue(index * 30 - 70);
  const disc = useRef<HTMLDivElement>(null);
  const print = useRef<HTMLDivElement>(null);
  const run = useRef<ReturnType<typeof animate> | null>(null);
  const goal = useRef<number | null>(null); // the sign it rests at or is on its way to
  const swinging = useRef(false); // the hand's own turn, or its momentum: signs count as they pass
  const hand = useRef<{ angle: number; x: number; y: number; moved: boolean } | null>(null);

  const swing = (to: number, seconds: number) => {
    goal.current = ((Math.round(to / 30) % 12) + 12) % 12;
    run.current?.stop();
    // its own layer only while it moves: at rest the print is drawn sharp at its final angle
    if (print.current) print.current.style.willChange = "transform";
    run.current = animate(turn, to, {
      duration: reduce ? 0 : seconds,
      ease: EASE,
      onComplete: () => {
        swinging.current = false;
        if (print.current) print.current.style.willChange = "auto";
      },
    });
  };
  /** the short way round to a sign */
  const swingTo = (i: number, seconds = 0.8) => {
    const now = turn.get();
    swing(now + ((((i * 30 - now) % 360) + 540) % 360) - 180, seconds);
  };

  // the profile has arrived, or a key or a tap chose a sign
  useEffect(() => {
    if (swinging.current || goal.current === index) return;
    swingTo(index, goal.current === null ? 1.1 : 0.8);
  });
  useEffect(
    () => () => {
      run.current?.stop();
      goal.current = null;
    },
    [],
  );
  useEffect(() =>
    turn.on("change", (v) => {
      const passing = SIGNS[((Math.round(v / 30) % 12) + 12) % 12];
      if (swinging.current && passing && passing !== sign) onPick(passing);
    }),
  );

  const angleAt = (event: PointerEvent) => {
    const box = disc.current?.getBoundingClientRect();
    if (!box) return 0;
    const [x, y] = [event.clientX - box.left - r, event.clientY - box.top - r];
    return (Math.atan2(x, -y) * 180) / Math.PI;
  };
  const release = (event: PointerEvent) => {
    const held = hand.current;
    hand.current = null;
    if (!held) return;
    const now = turn.get();
    if (held.moved) {
      // it runs on as far as it was thrown, and rests where a sign is under the tongue
      const speed = turn.getVelocity();
      const to = Math.round((now + speed * 0.24) / 30) * 30;
      const seconds = speed ? (4.5 * Math.abs(to - now)) / Math.abs(speed) : 0;
      swing(to, Math.min(1.5, Math.max(0.36, seconds)));
    } else if (event.type === "pointerup") {
      const i = ((Math.round((now - angleAt(event)) / 30) % 12) + 12) % 12;
      swinging.current = false;
      swingTo(i);
      const tapped = SIGNS[i];
      if (tapped) onPick(tapped);
    } else swingTo(index);
  };

  // a stud meets the tongue just before the top, bends it, and lets it snap back
  const flick = useTransform(turn, (v) => {
    const way = v >= (turn.getPrevious() ?? v) ? 1 : -1;
    const past = ((((v + 15) % 30) + 45) % 30) - 15;
    const push = past * way + 1.7;
    return push > 0 && push < 3.8 ? -way * push * 7 : 0;
  });

  const { sky } = rings(r);
  const studs = SIGNS.map((_, i) => dot(...onWheel(30 * i, r - 3.6), 2.3)).join("");
  return (
    <fieldset className="contents">
      <legend className="sr-only">เลือกราศี</legend>
      <svg
        aria-hidden
        className="pointer-events-none absolute overflow-visible"
        style={{ left: 0, top: 0, width: 1, height: 1 }}
      >
        <g transform={`scale(${String(r / 100)})`}>
          <Woodwork />
        </g>
      </svg>
      <div
        ref={disc}
        className="absolute cursor-grab touch-pan-y rounded-full outline-offset-4 outline-ring select-none active:cursor-grabbing has-[:focus-visible]:outline-2"
        style={{ left: -r, top: -r, width: 2 * r, height: 2 * r }}
        onPointerDown={(event) => {
          if (event.button !== 0 || hand.current) return;
          const spinning = turn.isAnimating();
          run.current?.stop();
          event.currentTarget.setPointerCapture(event.pointerId);
          hand.current = {
            angle: angleAt(event),
            x: event.clientX,
            y: event.clientY,
            moved: spinning, // a hand on the running wheel stops it, it does not choose a sign
          };
        }}
        onPointerMove={(event) => {
          const held = hand.current;
          if (!held) return;
          held.moved ||= Math.hypot(event.clientX - held.x, event.clientY - held.y) > 6;
          if (!held.moved) return;
          const angle = angleAt(event);
          swinging.current = true;
          if (print.current) print.current.style.willChange = "transform";
          turn.set(turn.get() + ((((angle - held.angle) % 360) + 540) % 360) - 180);
          held.angle = angle;
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {SIGNS.map((s) => (
          <label key={s.id} className="sr-only">
            <input
              type="radio"
              name="sign"
              checked={s === sign}
              onChange={() => {
                swinging.current = false;
                onPick(s);
              }}
            />
            ราศี{s.th} {datesOf(s)}
            {s === own && " ราศีของคุณ"}
          </label>
        ))}
        {/* the back edge of the board, seen from where you sit */}
        <span aria-hidden className="tt-board absolute inset-0 rounded-full" />
        <motion.div ref={print} aria-hidden className="absolute inset-0" style={{ rotate: turn }}>
          <svg viewBox={`${n(-r)} ${n(-r)} ${n(2 * r)} ${n(2 * r)}`} className="size-full">
            <Print r={r} sun={sun} phase={phase} />
            <Signs r={r} sign={sign} own={own} />
            <path d={studs} fill="var(--tt-coin)" stroke="var(--tt-coin-dark)" strokeWidth="0.7" />
          </svg>
        </motion.div>
        <span aria-hidden className="tt-varnish absolute rounded-full" style={{ inset: r - sky }} />
        <span aria-hidden className="tt-rim-light absolute inset-0 rounded-full" />
      </div>
      <svg
        aria-hidden
        viewBox="-8 -8 16 16"
        className="pointer-events-none absolute -top-2 -left-2 size-4"
      >
        <circle cx="-0.8" cy="1" r="6.4" fill="var(--tt-coin-dark)" />
        <circle r="5.6" fill="var(--tt-coin)" />
        <circle cx="1.6" cy="-1.6" r="2" fill="var(--tt-coin-lit)" />
      </svg>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          left: -0.06 * r,
          top: -1.18 * r,
          width: 0.12 * r,
          height: 0.28 * r,
          rotate: flick,
          transformOrigin: "50% 20%", // the screw
        }}
      >
        <svg viewBox="-6 -118 12 28" className="size-full overflow-visible">
          <Tongue />
        </svg>
      </motion.div>
    </fieldset>
  );
}
