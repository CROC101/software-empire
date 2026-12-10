import { memo, useMemo } from "react";
import { paintFoe, paintHero, runs, H, W, type Grid } from "@/art/paint";
import { foeById, heroById, type Chapter, type Element, ELEMENT_INFO } from "@/game/data";

const cache = new Map<string, Grid>();

/** the painted grid of a hero or foe id, painted once per page */
export function gridOf(ref: string): Grid {
  let g = cache.get(ref);
  if (!g) {
    const hero = heroById(ref);
    const foe = hero ? undefined : foeById(ref);
    g = hero ? paintHero(hero.look) : foe ? paintFoe(foe) : [];
    cache.set(ref, g);
  }
  return g;
}

/** pixels as SVG rects (crisp at any size, no canvas); `silhouette` hides heroes not yet owned */
export const Sprite = memo(function Sprite({
  id,
  flip,
  silhouette,
  className,
}: {
  id: string;
  flip?: boolean;
  silhouette?: boolean;
  className?: string;
}) {
  const r = useMemo(() => runs(gridOf(id)), [id]);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden
    >
      {r.map((p) => (
        <rect
          key={`${p.x}-${p.y}`}
          x={p.x}
          y={p.y}
          width={p.w}
          height={1}
          fill={silhouette ? "#2a2438" : p.c}
        />
      ))}
    </svg>
  );
});

export function ElementTag({ element }: { element: Element }) {
  const info = ELEMENT_INFO[element];
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <span className="size-2" style={{ background: info.color }} aria-hidden />
      {info.th}
    </span>
  );
}

export const Stars = ({ n }: { n: number }) => (
  <span
    className="font-heading text-xs tracking-tight text-[var(--em-gold-500)]"
    aria-label={`${n} ดาว`}
  >
    {"★".repeat(n)}
  </span>
);

/** sum of sines, stepped to whole pixels: a ridge line for one hill layer */
function ridge(base: number, amp: number, seed: number) {
  return Array.from({ length: 80 }, (_, i) => {
    const x = i * 2;
    return Math.round(
      base -
        amp *
          (Math.sin(x / 17 + seed) * 0.6 +
            Math.sin(x / 7 + seed * 2) * 0.25 +
            Math.sin(x / 41) * 0.4),
    );
  });
}

/** the chapter's place, painted at 160x90 and scaled up with hard pixels */
export const Backdrop = memo(function Backdrop({
  chapter,
  className,
}: {
  chapter: Chapter;
  className?: string;
}) {
  const far = useMemo(() => ridge(52, 8, chapter.name.length), [chapter]);
  const near = useMemo(() => ridge(62, 5, chapter.name.length + 3), [chapter]);
  const [top, mid, low] = chapter.sky;
  const moon = chapter.light === "moon";
  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      <rect width="160" height="90" fill={top} />
      <rect y="18" width="160" height="72" fill={mid} />
      <rect y="34" width="160" height="56" fill={low} />
      {/* dithered seams between sky bands */}
      {Array.from({ length: 80 }, (_, i) => (
        <g key={i}>
          <rect x={i * 2 + (i % 2)} y="17" width="1" height="1" fill={top} />
          <rect x={i * 2 + ((i + 1) % 2)} y="33" width="1" height="1" fill={mid} />
        </g>
      ))}
      {moon &&
        [7, 23, 41, 58, 76, 97, 112, 131, 148, 18, 66, 120].map((x, i) => (
          <rect
            key={x}
            x={x}
            y={4 + ((i * 11) % 26)}
            width="1"
            height="1"
            fill="#fff6d8"
            className="px-twinkle vt-live"
            style={{ animationDelay: `${i * 0.37}s` }}
          />
        ))}
      {/* one light, top right (house rule) */}
      <g fill={moon ? "#fff6d8" : "#fff3b0"}>
        <rect x="128" y="8" width="10" height="12" />
        <rect x="126" y="10" width="14" height="8" />
      </g>
      {moon && <rect x="131" y="10" width="3" height="3" fill="#e8dcb0" />}
      <g className="px-drift vt-live" fill="#ffffff" opacity={moon ? 0.25 : 0.8}>
        <rect x="20" y="12" width="18" height="3" />
        <rect x="24" y="10" width="9" height="2" />
        <rect x="88" y="22" width="22" height="3" />
        <rect x="93" y="20" width="10" height="2" />
      </g>
      {far.map((y, i) => (
        <rect key={`f${i}`} x={i * 2} y={y} width="2" height={90 - y} fill={chapter.hills[0]} />
      ))}
      {near.map((y, i) => (
        <rect key={`n${i}`} x={i * 2} y={y} width="2" height={90 - y} fill={chapter.hills[1]} />
      ))}
      <rect y="68" width="160" height="22" fill={chapter.ground[0]} />
      {Array.from({ length: 20 }, (_, i) => (
        <rect
          key={`g${i}`}
          x={i * 8 + (i % 3)}
          y={70 + ((i * 5) % 16)}
          width="3"
          height="1"
          fill={chapter.ground[1]}
        />
      ))}
      <rect y="68" width="160" height="1" fill={chapter.ground[1]} />
    </svg>
  );
});

export const elementColor = (e: Element) => ELEMENT_INFO[e].color;

const BOLT_A = [
  [34, 0],
  [32, 4],
  [35, 8],
  [31, 12],
  [34, 16],
  [30, 20],
  [33, 24],
] as const;
const BOLT_B = [
  [116, 2],
  [118, 6],
  [115, 10],
  [119, 14],
  [116, 18],
  [120, 22],
] as const;

/** the boss stage, painted at 160x90: a night castle with a skull gate, a storm, torches and embers */
export const BossBackdrop = memo(function BossBackdrop({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 90"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      <rect width="160" height="90" fill="var(--em-ink-975)" />
      <rect y="16" width="160" height="74" fill="var(--em-violet-950)" />
      <rect y="38" width="160" height="30" fill="var(--em-violet-900)" />
      {Array.from({ length: 80 }, (_, i) => (
        <g key={i}>
          <rect x={i * 2 + (i % 2)} y="15" width="1" height="1" fill="var(--em-violet-950)" />
          <rect x={i * 2 + ((i + 1) % 2)} y="38" width="1" height="1" fill="var(--em-violet-950)" />
        </g>
      ))}
      {/* fire glow on the horizon */}
      <rect y="50" width="160" height="18" fill="var(--em-coral-500)" opacity="0.18" />
      <rect y="58" width="160" height="10" fill="var(--em-coral-500)" opacity="0.18" />
      {/* one light, top right (house rule): a pale moon */}
      <g fill="var(--em-violet-100)">
        <rect x="130" y="7" width="8" height="10" />
        <rect x="128" y="9" width="12" height="6" />
      </g>
      <rect x="132" y="9" width="3" height="3" fill="var(--em-violet-300)" />
      <g className="px-drift vt-live" fill="var(--em-violet-900)">
        <rect x="8" y="10" width="30" height="4" />
        <rect x="14" y="7" width="16" height="3" />
        <rect x="70" y="16" width="34" height="4" />
        <rect x="78" y="13" width="18" height="3" />
      </g>
      {/* lightning now and then */}
      <g className="px-bolt vt-live" fill="var(--em-violet-100)">
        {BOLT_A.map(([x, y]) => (
          <rect key={`a${y}`} x={x} y={y} width="2" height="4" />
        ))}
        {BOLT_B.map(([x, y]) => (
          <rect key={`b${y}`} x={x} y={y} width="2" height="4" />
        ))}
        <rect width="160" height="90" fill="var(--em-violet-300)" opacity="0.12" />
      </g>
      {/* the castle */}
      <g fill="var(--em-ink-950)">
        <rect x="0" y="46" width="160" height="22" />
        {Array.from({ length: 40 }, (_, i) => (
          <rect key={`w${i}`} x={i * 4} y="44" width="2" height="2" />
        ))}
        <rect x="38" y="20" width="16" height="48" />
        <rect x="106" y="20" width="16" height="48" />
        {[38, 42, 46, 50, 106, 110, 114, 118].map((x) => (
          <rect key={`t${x}`} x={x} y="17" width="2" height="3" />
        ))}
        <rect x="44" y="8" width="4" height="12" />
        <rect x="42" y="14" width="8" height="6" />
        <rect x="112" y="8" width="4" height="12" />
        <rect x="110" y="14" width="8" height="6" />
        <rect x="58" y="26" width="44" height="42" />
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={`k${i}`} x={58 + i * 4} y="23" width="2" height="3" />
        ))}
        <rect x="76" y="12" width="8" height="14" />
        <rect x="79" y="6" width="2" height="6" />
      </g>
      <g className="px-flicker vt-live" fill="var(--em-gold-500)">
        <rect x="44" y="28" width="2" height="3" />
        <rect x="46" y="40" width="2" height="3" />
        <rect x="112" y="30" width="2" height="3" />
        <rect x="114" y="42" width="2" height="3" />
        <rect x="79" y="16" width="2" height="3" />
        <rect x="62" y="30" width="2" height="2" />
        <rect x="96" y="30" width="2" height="2" />
      </g>
      {/* skull over the gate */}
      <g fill="var(--em-ink-200)">
        <rect x="71" y="30" width="18" height="14" />
        <rect x="73" y="28" width="14" height="2" />
        <rect x="74" y="44" width="12" height="4" />
      </g>
      <g fill="var(--em-ink-975)">
        <rect x="74" y="34" width="4" height="4" />
        <rect x="82" y="34" width="4" height="4" />
        <rect x="79" y="39" width="2" height="2" />
        {[75, 78, 81, 84].map((x) => (
          <rect key={`th${x}`} x={x} y="45" width="1" height="3" />
        ))}
      </g>
      <g className="px-flicker vt-live" fill="var(--em-coral-500)">
        <rect x="75" y="35" width="2" height="2" />
        <rect x="83" y="35" width="2" height="2" />
      </g>
      {/* the gate and its portcullis */}
      <rect x="72" y="50" width="16" height="18" fill="var(--em-ink-975)" />
      <rect x="74" y="49" width="12" height="1" fill="var(--em-ink-975)" />
      {[74, 77, 80, 83, 86].map((x) => (
        <rect key={`p${x}`} x={x} y="50" width="1" height="18" fill="var(--em-ink-700)" />
      ))}
      <rect x="72" y="56" width="16" height="1" fill="var(--em-ink-700)" />
      {[66, 93].map((x) => (
        <g key={`to${x}`}>
          <rect x={x} y="54" width="1" height="8" fill="var(--em-ink-600)" />
          <g className="px-flicker vt-live">
            <rect x={x - 1} y="50" width="3" height="4" fill="var(--em-coral-500)" />
            <rect x={x} y="51" width="1" height="2" fill="var(--em-gold-300)" />
          </g>
        </g>
      ))}
      {/* stone floor with glowing cracks */}
      <rect y="68" width="160" height="22" fill="var(--em-ink-900)" />
      <rect y="68" width="160" height="1" fill="var(--em-ink-700)" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect
          key={`s${i}`}
          x={i * 10 + (i % 2) * 5}
          y={72 + (i % 3) * 6}
          width="6"
          height="1"
          fill="var(--em-ink-850)"
        />
      ))}
      <g className="px-flicker vt-live" fill="var(--em-coral-500)" opacity="0.8">
        <rect x="20" y="76" width="8" height="1" />
        <rect x="27" y="77" width="1" height="3" />
        <rect x="118" y="80" width="10" height="1" />
        <rect x="127" y="81" width="1" height="2" />
        <rect x="60" y="86" width="6" height="1" />
      </g>
      {[6, 152].map((x) => (
        <g key={`f${x}`} className="px-flicker vt-live">
          <rect x={x - 3} y="62" width="8" height="6" fill="var(--em-coral-500)" />
          <rect x={x - 1} y="58" width="4" height="4" fill="var(--em-coral-400)" />
          <rect x={x} y="60" width="2" height="6" fill="var(--em-gold-300)" />
        </g>
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <rect
          key={`e${i}`}
          x={(i * 23 + 7) % 160}
          y={70 + ((i * 7) % 16)}
          width="1"
          height="1"
          fill={i % 3 ? "var(--em-coral-400)" : "var(--em-gold-300)"}
          className="px-ember vt-live"
          style={{ animationDelay: `${((i * 0.37) % 3.4).toFixed(2)}s` }}
        />
      ))}
    </svg>
  );
});
