import { useReducedMotionAfterMount } from "@empire/ui";
import { useEffect, useId, useRef, type CSSProperties } from "react";

/*
 * The reader: a collared scops owl, the small one that calls from Thai gardens. Drawn from the
 * bird: ear tufts, a pale X between dark-rimmed discs, a buff collar, breast feathers with a dark
 * shaft and faint bars, a row of pale spots along the folded wing. Colours are in styles.css.
 */

// half of the owl's outline seen from the front: [out from the middle, up], in owl heights
export const OWL_OUTLINE = [
  [0.12, 0],
  [0.24, 0.06],
  [0.31, 0.2],
  [0.31, 0.4],
  [0.25, 0.56],
  [0.27, 0.66],
  [0.27, 0.8],
  [0.25, 0.9],
  [0.27, 1.08],
  [0.17, 0.95],
  [0.06, 0.93],
] as const;

// the plumage is fixed: a tiny seeded generator, so it is the same bird every time
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const n = (v: number) => v.toFixed(1);

function plumage() {
  const rand = seeded(29);
  let edges = "";
  let shafts = "";
  let bars = "";
  let down = "";
  for (let row = 0; row < 15; row++) {
    const y = 108 + row * 9.6;
    for (let col = -8; col <= 8; col++) {
      const x = 100 + (col + (row % 2) / 2) * 10.4 + (rand() - 0.5) * 2.4;
      const jy = y + (rand() - 0.5) * 2.6;
      edges += `M${n(x - 5.4)} ${n(jy)}q1.6 7.6 5.4 8.4q3.8-.8 5.4-8.4`;
      const chance = rand();
      // the breast is streaked down the middle, quieter to the sides
      if (chance < 0.74 - Math.abs(col) * 0.035) {
        const len = 5 + rand() * 5.5;
        shafts += `M${n(x - 0.5)} ${n(jy - 2)}l-.7 ${n(len)}l1.2 1.6l1.2-1.6l-.7-${n(len)}z`;
      }
      if (chance > 0.35) bars += `M${n(x - 3.4)} ${n(jy + 3)}q3.4 1.6 6.8 0`;
      if (chance > 0.8) down += `M${n(x - 2)} ${n(jy + 1)}q2 3.6 4 0`;
    }
  }
  return { edges, shafts, bars, down };
}
const P = plumage();

/** Bristles that fan out from the eye across its disc. */
function bristles(cx: number, cy: number, from: number, to: number, seed: number) {
  const rand = seeded(seed);
  let d = "";
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + rand() * 0.06;
    const r0 = from + rand() * 3;
    const r1 = to - rand() * 6;
    d += `M${n(cx + Math.cos(a) * r0)} ${n(cy + Math.sin(a) * r0)}L${n(cx + Math.cos(a + 0.12) * r1)} ${n(cy + Math.sin(a + 0.12) * r1)}`;
  }
  return d;
}
const BRISTLES = bristles(73, 72, 18, 34, 5) + bristles(127, 72, 18, 34, 11);

const BODY =
  "M100 84C136 84 163 108 168 148C172 186 160 228 134 246C124 253 76 253 66 246C40 228 28 186 32 148C37 108 64 84 100 84Z";
const HEAD =
  "M100 25C112 25 122 26 131 25C139 18 148 9 158 3C160 16 158 29 153 40C160 50 163 62 161 75C158 101 134 117 100 117C66 117 42 101 39 75C37 62 40 50 47 40C42 29 40 16 42 3C52 9 61 18 69 25C78 26 88 25 100 25Z";
const WING =
  "M38 126C27 146 23 180 31 212C36 232 46 248 57 254C61 238 62 222 61 206C62 178 58 146 49 130C46 124 41 121 38 126Z";

/** `asleep` closes the eyes; otherwise they follow the pointer and blink now and then. */
export function Owl({
  asleep = false,
  label,
  className,
  style,
}: {
  asleep?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const id = useId().replaceAll(":", "");
  const svg = useRef<SVGSVGElement>(null);
  const head = useRef<SVGGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const reduced = useReducedMotionAfterMount();

  // the head turns after the pointer and stops: no frame is asked for once it has arrived
  useEffect(() => {
    const root = svg.current;
    if (!root || asleep || reduced) return;
    let frame = 0;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    const step = () => {
      at.x += (to.x - at.x) * 0.14;
      at.y += (to.y - at.y) * 0.14;
      const { x, y } = at;
      eyes.current?.setAttribute("transform", `translate(${n(x * 4.2)} ${n(y * 3.2)})`);
      head.current?.setAttribute(
        "transform",
        `translate(${n(x * 4)} ${n(y * 2.5)}) rotate(${n(x * 5)} 100 100)`,
      );
      frame = Math.hypot(to.x - x, to.y - y) > 0.004 ? requestAnimationFrame(step) : 0;
    };
    const look = (event: PointerEvent) => {
      const box = root.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height * 0.27);
      const far = Math.max(1, Math.hypot(dx, dy) / 260);
      to.x = dx / 260 / far;
      to.y = dy / 260 / far;
      frame ||= requestAnimationFrame(step);
    };
    addEventListener("pointermove", look, { passive: true });
    return () => {
      removeEventListener("pointermove", look);
      cancelAnimationFrame(frame);
    };
  }, [asleep, reduced]);

  useEffect(() => {
    if (asleep || reduced) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(
        () => {
          if (!document.hidden)
            for (const lid of svg.current?.querySelectorAll(".tt-lid") ?? [])
              lid.animate([{ scale: "1 0" }, { scale: "1 1", offset: 0.4 }, { scale: "1 0" }], 190);
          wait();
        },
        3200 + Math.random() * 5200,
      );
    };
    wait();
    return () => {
      clearTimeout(timer);
    };
  }, [asleep, reduced]);

  return (
    <svg
      ref={svg}
      viewBox="14 0 172 268"
      className={className}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <clipPath id={`${id}b`}>
          <path d={BODY} />
        </clipPath>
        <clipPath id={`${id}h`}>
          <path d={HEAD} />
        </clipPath>
        <clipPath id={`${id}w`}>
          <path d={WING} />
        </clipPath>
        <clipPath id={`${id}l`}>
          <circle cx="73" cy="72" r="17.5" />
        </clipPath>
        <clipPath id={`${id}r`}>
          <circle cx="127" cy="72" r="17.5" />
        </clipPath>
        <linearGradient id={`${id}s`} x1="0" x2="1" y1="0.2" y2="0">
          <stop stopColor="var(--tt-owl-dark)" stopOpacity="0.72" />
          <stop offset="0.45" stopColor="var(--tt-owl-dark)" stopOpacity="0.1" />
          <stop offset="1" stopColor="var(--tt-owl-dark)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* tail, then the feet the breast feathers hang over */}
      <path d="M80 234L120 234L113 264L87 264Z" fill="var(--tt-owl-dark)" />
      {[80, 120].map((x) => (
        <g key={x} fill="var(--tt-owl-foot)">
          {[-9, 0, 9].map((toe) => (
            <path
              key={toe}
              d={`M${n(x + toe * 0.5 - 3.4)} 248q3.4-3 6.8 0l${n(toe * 0.36)} 9q-3.4 4.4-6.8 0z`}
            />
          ))}
          {[-9, 0, 9].map((toe) => (
            <path
              key={toe}
              d={`M${n(x + toe * 0.86 - 1.6)} 258.4q1.6-1.4 3.2 0q.2 4.4-1.6 6.6q-1.8-2.2-1.6-6.6z`}
              fill="var(--tt-owl-dark)"
            />
          ))}
        </g>
      ))}

      <path d={BODY} fill="var(--tt-owl-breast)" />
      <g clipPath={`url(#${id}b)`} fill="none">
        <path d={P.down} stroke="var(--tt-owl-pale)" strokeWidth="2.6" opacity="0.6" />
        <path d={P.edges} stroke="var(--tt-owl-back)" strokeWidth="0.9" opacity="0.55" />
        <path d={P.bars} stroke="var(--tt-owl-back)" strokeWidth="1" opacity="0.7" />
        <path d={P.shafts} fill="var(--tt-owl-dark)" opacity="0.86" />
      </g>

      {[false, true].map((right) => (
        <g key={String(right)} transform={right ? "matrix(-1 0 0 1 200 0)" : undefined}>
          <path d={WING} fill="var(--tt-owl-back)" />
          <g clipPath={`url(#${id}w)`} fill="none">
            {/* flight feathers, lying one over the next */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path
                key={i}
                d={`M${n(26 + i * 5)} ${n(168 + i * 3)}q4 34 ${n(24 - i)} ${n(82 - i * 3)}`}
                stroke="var(--tt-owl-dark)"
                strokeWidth="1.5"
                opacity="0.75"
              />
            ))}
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M22 ${n(180 + i * 16)}q18 6 40-2`}
                stroke="var(--tt-owl-breast)"
                strokeWidth="2.4"
                strokeDasharray="4 3.4"
                opacity="0.55"
              />
            ))}
            <path
              d={P.edges}
              stroke="var(--tt-owl-dark)"
              strokeWidth="1.1"
              opacity="0.6"
              transform="translate(-46 -4)"
            />
          </g>
          {/* the pale spots down the shoulder */}
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M${n(49 + i * 2.2)} ${n(134 + i * 13)}q5.4 1 6.4 8.4q-6.2-.4-6.4-8.4z`}
              fill="var(--tt-owl-pale)"
              opacity={0.95 - i * 0.12}
            />
          ))}
        </g>
      ))}
      <path d={BODY} fill={`url(#${id}s)`} />
      <path
        d="M150 116C166 134 171 160 168 184"
        fill="none"
        stroke="var(--tt-rim)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <g ref={head}>
        {/* the collar that gives the bird its name, and its shade on the breast */}
        <path
          d="M50 98C62 122 138 122 150 98C152 112 132 131 100 131C68 131 48 112 50 98Z"
          fill="var(--tt-owl-dark)"
          opacity="0.5"
        />
        <path d={HEAD} fill="var(--tt-owl-back)" />
        <g clipPath={`url(#${id}h)`} fill="none">
          <path
            d={P.edges}
            stroke="var(--tt-owl-dark)"
            strokeWidth="1.2"
            opacity="0.5"
            transform="translate(0 -104)"
          />
          <path
            d={P.shafts}
            fill="var(--tt-owl-dark)"
            opacity="0.8"
            transform="translate(0 -106)"
          />
          <path
            d="M44 5C50 16 56 24 66 31M156 5C150 16 144 24 134 31"
            stroke="var(--tt-owl-dark)"
            strokeWidth="5"
            opacity="0.55"
          />
          {/* facial discs with their dark rims */}
          <ellipse cx="72" cy="73" rx="33" ry="35" fill="var(--tt-owl-breast)" />
          <ellipse cx="128" cy="73" rx="33" ry="35" fill="var(--tt-owl-breast)" />
          <path d={BRISTLES} stroke="var(--tt-owl-pale)" strokeWidth="0.9" opacity="0.8" />
          <path
            d="M50 46C36 58 36 90 54 103M150 46C164 58 164 90 146 103"
            stroke="var(--tt-owl-dark)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M56 108Q78 120 100 118Q122 120 144 108"
            stroke="var(--tt-owl-pale)"
            strokeWidth="6"
            strokeDasharray="5.5 1.4"
            opacity="0.9"
          />
        </g>
        {/* the pale X: brows up, bristles down either side of the bill */}
        <path
          d="M100 77C94 60 76 44 50 37C72 34 92 44 100 57C108 44 128 34 150 37C124 44 106 60 100 77Z"
          fill="var(--tt-owl-pale)"
        />
        <path
          d="M100 74C94 84 84 94 72 99C86 102 96 96 100 88C104 96 114 102 128 99C116 94 106 84 100 74Z"
          fill="var(--tt-owl-pale)"
          opacity="0.9"
        />
        <path d={HEAD} fill={`url(#${id}s)`} opacity="0.7" />

        {([73, 127] as const).map((cx, i) => (
          <g key={cx} clipPath={`url(#${id}${i ? "r" : "l"})`}>
            <circle cx={cx} cy="72" r="17.5" fill="var(--tt-owl-dark)" />
            {!asleep && <circle cx={cx} cy="72" r="15.6" fill="var(--tt-owl-eye)" />}
          </g>
        ))}
        {!asleep && (
          <g ref={eyes}>
            {([73, 127] as const).map((cx, i) => (
              <g key={cx} clipPath={`url(#${id}${i ? "r" : "l"})`}>
                <circle cx={cx} cy="72" r="9.4" fill="var(--tt-owl-dark)" />
              </g>
            ))}
            <circle cx="77.6" cy="66.4" r="2.7" fill="var(--em-ink-0)" />
            <circle cx="131.6" cy="66.4" r="2.7" fill="var(--em-ink-0)" />
          </g>
        )}
        {/* upper lids: always a little down, so the look stays calm; they close to blink */}
        {([73, 127] as const).map((cx, i) => (
          <g key={cx} clipPath={`url(#${id}${i ? "r" : "l"})`}>
            <path
              d={`M${String(cx - 20)} 50H${String(cx + 20)}V${asleep ? "76" : "59"}Q${String(cx)} ${asleep ? "84" : "55"} ${String(cx - 20)} ${asleep ? "76" : "59"}Z`}
              fill="var(--tt-owl-back)"
            />
            <path
              className="tt-lid"
              d={`M${String(cx - 20)} 54H${String(cx + 20)}V88H${String(cx - 20)}Z`}
              fill="var(--tt-owl-back)"
            />
          </g>
        ))}
        <path
          d="M100 73C106 74 108.4 80 106.6 87C105 92.6 102.4 97 100 100C97.6 97 95 92.6 93.4 87C91.6 80 94 74 100 73Z"
          fill="var(--tt-owl-bill)"
        />
        <path
          d="M100 74.5C102.6 78 103 86 100.6 95"
          fill="none"
          stroke="var(--tt-owl-pale)"
          strokeWidth="1.3"
          opacity="0.6"
        />
        <path
          d="M158 4C160 16 158 29 153 40C160 50 163 62 161 75C160 85 156 93 150 100"
          fill="none"
          stroke="var(--tt-rim)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
