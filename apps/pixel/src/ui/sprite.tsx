import { memo, useMemo } from "react";
import { paintFoe, paintHero, runs, H, W, type Grid } from "@/art/paint";
import { foeById, heroById, type Chapter, type Element, ELEMENT_INFO } from "@/game/data";
import { must } from "@/game/must";
import { SPRITES } from "@/game/mod";

const cache = new Map<string, Grid>();

/** sprite key of a hero wearing skin n: skin 0 is the hero id itself */
export const skinRef = (id: string, skin: number) => (skin ? `${id}~${skin}` : id);

/** the painted grid of a hero or foe id (or a skinRef), painted once per page */
export function gridOf(ref: string): Grid {
  let g = cache.get(ref);
  if (!g) {
    const [id = ref, skin] = ref.split("~");
    const hero = heroById(id);
    const foe = hero ? undefined : foeById(id);
    // skin 1: the outfit and its trim swap colours, same hero underneath
    const look =
      hero && skin ? { ...hero.look, outfit: hero.look.trim, trim: hero.look.outfit } : hero?.look;
    g = SPRITES[ref] ?? (look ? paintHero(look) : foe ? paintFoe(foe) : []);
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
/** Stepped pixel roof: rows 2px tall, each row 2px narrower per side. */
function Roof({ x, y, w, fill }: { x: number; y: number; w: number; fill: string }) {
  const rows = Math.ceil(w / 4);
  return (
    <g fill={fill}>
      {Array.from({ length: rows }, (_, i) => (
        <rect key={i} x={x + i * 2} y={y - (i + 1) * 2} width={w - i * 4} height="2" />
      ))}
      <rect x={x - 2} y={y - 2} width={w + 4} height="2" fill="var(--em-ink-975)" opacity="0.35" />
    </g>
  );
}

/** A town house: dark wall, red roof, warm windows that flicker. */
function House({ x, w, h }: { x: number; w: number; h: number }) {
  const top = 104 - h;
  const cols = Math.max(1, Math.floor((w - 4) / 8));
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill="var(--em-ink-900)" />
      <rect x={x} y={top} width="2" height={h} fill="var(--em-ink-850)" />
      <Roof x={x - 2} y={top} w={w + 4} fill="var(--em-coral-500)" />
      <Roof x={x + 2} y={top - 2} w={w - 4} fill="var(--em-coral-400)" />
      <g className="px-flicker vt-live" fill="var(--em-gold-500)">
        {Array.from({ length: cols }, (_, i) => (
          <rect key={i} x={x + 4 + i * 8} y={top + 6} width="3" height="4" />
        ))}
      </g>
      <rect x={x + Math.floor(w / 2) - 2} y={98} width="5" height="6" fill="var(--em-ink-975)" />
    </g>
  );
}

// cobble rows of the plaza, closer rows get taller (simple perspective)
const COBBLE_ROWS = [104, 107, 111, 116, 122, 129, 137, 146, 156, 167, 180];
// town houses either side of the castle: x, width, wall height
const HOUSES_L: [number, number, number][] = [
  [-6, 26, 22],
  [22, 30, 30],
  [56, 24, 20],
];
const HOUSES_R: [number, number, number][] = [
  [238, 26, 22],
  [268, 30, 30],
  [302, 26, 20],
];

/** Raid stage: a dark keep with a skull gate, a red-roofed town either side and a cobbled plaza where everyone stands. */
export const BossBackdrop = memo(function BossBackdrop({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      {/* night sky in bands, a fire glow along the horizon */}
      <rect width="320" height="180" fill="var(--em-ink-975)" />
      <rect y="24" width="320" height="80" fill="var(--em-violet-950)" />
      <rect y="62" width="320" height="42" fill="var(--em-violet-900)" />
      {Array.from({ length: 160 }, (_, i) => (
        <g key={i} fill="var(--em-violet-950)">
          <rect x={i * 2 + (i % 2)} y="23" width="1" height="1" />
          <rect x={i * 2 + ((i + 1) % 2)} y="62" width="1" height="1" />
        </g>
      ))}
      <rect y="80" width="320" height="24" fill="var(--em-coral-500)" opacity="0.16" />
      <rect y="92" width="320" height="12" fill="var(--em-coral-500)" opacity="0.18" />
      {/* one light, top right (house rule): a pale moon */}
      <g fill="var(--em-violet-100)">
        <rect x="276" y="10" width="14" height="18" />
        <rect x="272" y="14" width="22" height="10" />
      </g>
      <rect x="280" y="14" width="5" height="5" fill="var(--em-violet-300)" />
      <rect x="286" y="21" width="3" height="3" fill="var(--em-violet-300)" />
      <g className="px-drift vt-live" fill="var(--em-violet-900)">
        <rect x="14" y="16" width="56" height="6" />
        <rect x="26" y="11" width="30" height="5" />
        <rect x="150" y="30" width="62" height="6" />
        <rect x="164" y="25" width="34" height="5" />
        <rect x="236" y="40" width="44" height="5" />
      </g>
      {/* lightning now and then */}
      <g className="px-bolt vt-live" fill="var(--em-violet-100)">
        <g transform="scale(2)">
          {BOLT_A.map(([x, y]) => (
            <rect key={`a${y}`} x={x} y={y} width="1" height="4" />
          ))}
          {BOLT_B.map(([x, y]) => (
            <rect key={`b${y}`} x={x} y={y} width="1" height="4" />
          ))}
        </g>
        <rect width="320" height="180" fill="var(--em-violet-300)" opacity="0.1" />
      </g>
      {/* rocks the storm keeps in the air */}
      <g className="px-drift vt-live" fill="var(--em-ink-800)">
        <rect x="70" y="44" width="6" height="4" />
        <rect x="72" y="42" width="3" height="2" />
        <rect x="244" y="58" width="5" height="4" />
        <rect x="118" y="22" width="4" height="3" />
        <rect x="210" y="16" width="5" height="3" />
      </g>

      {/* the keep: curtain wall, two towers with red caps, a tall centre spire */}
      <g fill="var(--em-ink-950)">
        <rect x="92" y="62" width="136" height="42" />
        {Array.from({ length: 34 }, (_, i) => (
          <rect key={`w${i}`} x={92 + i * 4} y="59" width="2" height="3" />
        ))}
        <rect x="86" y="34" width="26" height="70" />
        <rect x="208" y="34" width="26" height="70" />
        <rect x="144" y="18" width="32" height="86" />
        <rect x="158" y="4" width="4" height="14" />
      </g>
      <rect x="86" y="34" width="3" height="70" fill="var(--em-ink-900)" />
      <rect x="231" y="34" width="3" height="70" fill="var(--em-ink-900)" />
      <Roof x={84} y={34} w={30} fill="var(--em-coral-500)" />
      <Roof x={206} y={34} w={30} fill="var(--em-coral-500)" />
      <Roof x={142} y={18} w={36} fill="var(--em-coral-500)" />
      <Roof x={88} y={32} w={10} fill="var(--em-coral-400)" />
      <Roof x={210} y={32} w={10} fill="var(--em-coral-400)" />
      <rect x="159" y="2" width="2" height="2" fill="var(--em-gold-300)" />
      <g className="px-flicker vt-live" fill="var(--em-gold-500)">
        <rect x="96" y="46" width="3" height="5" />
        <rect x="100" y="66" width="3" height="5" />
        <rect x="218" y="48" width="3" height="5" />
        <rect x="222" y="68" width="3" height="5" />
        <rect x="158" y="26" width="4" height="5" />
        <rect x="124" y="70" width="2" height="3" />
        <rect x="194" y="70" width="2" height="3" />
      </g>

      {/* skull gatehouse */}
      <rect x="134" y="52" width="52" height="52" fill="var(--em-ink-900)" />
      <rect x="134" y="52" width="52" height="2" fill="var(--em-ink-800)" />
      <g fill="var(--em-ink-200)">
        <rect x="144" y="58" width="32" height="22" />
        <rect x="148" y="55" width="24" height="3" />
        <rect x="150" y="80" width="20" height="6" />
      </g>
      <rect x="144" y="76" width="32" height="4" fill="var(--em-ink-300)" />
      <g fill="var(--em-ink-975)">
        <rect x="149" y="64" width="8" height="7" />
        <rect x="163" y="64" width="8" height="7" />
        <rect x="158" y="72" width="4" height="4" />
        {[152, 156, 160, 164].map((x) => (
          <rect key={`th${x}`} x={x + 1} y="81" width="1" height="5" />
        ))}
      </g>
      <g className="px-flicker vt-live" fill="var(--em-coral-500)">
        <rect x="151" y="66" width="4" height="3" />
        <rect x="165" y="66" width="4" height="3" />
      </g>
      <rect x="146" y="88" width="28" height="16" fill="var(--em-ink-975)" />
      <rect x="150" y="87" width="20" height="1" fill="var(--em-ink-975)" />
      {[149, 154, 159, 164, 169].map((x) => (
        <rect key={`p${x}`} x={x} y="88" width="1" height="16" fill="var(--em-ink-700)" />
      ))}
      <rect x="146" y="94" width="28" height="1" fill="var(--em-ink-700)" />
      {[138, 181].map((x) => (
        <g key={`to${x}`}>
          <rect x={x} y="90" width="2" height="10" fill="var(--em-ink-600)" />
          <g className="px-flicker vt-live">
            <rect x={x - 1} y="84" width="4" height="6" fill="var(--em-coral-500)" />
            <rect x={x} y="86" width="2" height="3" fill="var(--em-gold-300)" />
          </g>
        </g>
      ))}

      {/* the town either side */}
      {[...HOUSES_L, ...HOUSES_R].map(([x, w, h]) => (
        <House key={`h${x}`} x={x} w={w} h={h} />
      ))}

      {/* cobbled plaza */}
      <rect y="104" width="320" height="76" fill="var(--em-ink-900)" />
      <rect y="104" width="320" height="1" fill="var(--em-ink-700)" />
      {COBBLE_ROWS.slice(0, -1).map((y, r) => {
        const h = must(COBBLE_ROWS[r + 1]) - y;
        const w = 8 + r * 3;
        return (
          <g key={`r${y}`}>
            <rect y={y + h - 1} width="320" height="1" fill="var(--em-ink-950)" />
            {Array.from({ length: Math.ceil(320 / w) + 1 }, (_, i) => (
              <g key={i}>
                <rect
                  x={i * w - (r % 2) * Math.floor(w / 2)}
                  y={y}
                  width="1"
                  height={h - 1}
                  fill="var(--em-ink-950)"
                />
                <rect
                  x={i * w - (r % 2) * Math.floor(w / 2) + 1}
                  y={y}
                  width={w - 2}
                  height="1"
                  fill="var(--em-ink-850)"
                />
              </g>
            ))}
          </g>
        );
      })}
      {/* fire light pooled on the stones in front of the gate */}
      <rect x="120" y="104" width="80" height="10" fill="var(--em-coral-500)" opacity="0.1" />
      <g className="px-flicker vt-live" fill="var(--em-coral-500)" opacity="0.8">
        <rect x="40" y="140" width="14" height="1" />
        <rect x="53" y="141" width="1" height="4" />
        <rect x="236" y="150" width="18" height="1" />
        <rect x="253" y="151" width="1" height="3" />
        <rect x="120" y="170" width="10" height="1" />
      </g>
      {/* braziers at the plaza edge */}
      {[14, 306].map((x) => (
        <g key={`f${x}`}>
          <rect x={x - 4} y="118" width="10" height="3" fill="var(--em-ink-700)" />
          <rect x={x} y="121" width="2" height="10" fill="var(--em-ink-700)" />
          <g className="px-flicker vt-live">
            <rect x={x - 3} y="111" width="8" height="7" fill="var(--em-coral-500)" />
            <rect x={x - 1} y="107" width="4" height="5" fill="var(--em-coral-400)" />
            <rect x={x} y="112" width="2" height="5" fill="var(--em-gold-300)" />
          </g>
        </g>
      ))}
      {Array.from({ length: 22 }, (_, i) => (
        <rect
          key={`e${i}`}
          x={(i * 47 + 11) % 320}
          y={96 + ((i * 13) % 60)}
          width="2"
          height="2"
          fill={i % 3 ? "var(--em-coral-400)" : "var(--em-gold-300)"}
          className="px-ember vt-live"
          style={{ animationDelay: `${((i * 0.37) % 3.4).toFixed(2)}s` }}
        />
      ))}
    </svg>
  );
});
