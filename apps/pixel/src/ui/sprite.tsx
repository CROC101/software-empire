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
