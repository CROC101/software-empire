import { moonPath } from "@/lib/moon";
import { risingFigure } from "@/lib/stars";
import type { Sign } from "@/lib/zodiac";
import { sparkle } from "./card-back";
import { SignGlyph } from "./glyphs";

// the frame, the picture in it, and the line where the sea begins
const [L, T, R, B] = [27, 27, 393, 704];
const TOP = 80;
const FOOT = 638;
const SEA = 536;
const CX = 210;

// the print is fixed: a seeded generator, so the card is the same every time
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const DUST = Array.from(
  { length: 64 },
  () => [L + 9 + rand() * (R - L - 18), TOP + 9 + rand() * 430, 0.7 + rand() * 1.1] as const,
);
const ROWS = Array.from({ length: 11 }, (_, i) => SEA + 6 + i * 5 + i * i * 0.42);

/** The cut of the waves: strokes that grow longer and further apart towards the reader. */
const WAVES = ROWS.flatMap((y, i) =>
  Array.from({ length: 7 - Math.floor(i / 3) }, () => {
    const long = 12 + i * 5 + rand() * 18;
    const x = L + 6 + rand() * (R - L - 12 - long);
    return `M${x.toFixed(1)} ${(y + rand() * 3).toFixed(1)}q${(long / 2).toFixed(1)} ${(-1.4 - i * 0.12).toFixed(1)} ${long.toFixed(1)} 0`;
  }),
).join("");

/** The light that something in the sky lays on the water below it. */
const GLINTS = ROWS.map((_, i) => [4 + rand() * 7 + i * 1.1, rand() * 6 - 3] as const);
const glint = (x: number, wide: number) =>
  ROWS.map((y, i) => {
    const [half = 0, off = 0] = GLINTS[i] ?? [];
    return `M${(x + off - half * wide).toFixed(1)} ${y.toFixed(1)}h${(2 * half * wide).toFixed(1)}`;
  }).join("");

function Rising({ id }: { id: string }) {
  const figure = risingFigure(id, 1.32);
  if (!figure) return null;
  const at = (i: number) => {
    const [x, y, mag] = figure.stars[i] ?? [0, 0, 5];
    return [CX + x * 288, 304 + y * 288, mag] as const;
  };
  const first = figure.stars.reduce((best, s, i) => (s[2] < at(best)[2] ? i : best), 0);
  return (
    <>
      <g clipPath="url(#tt-own-sky)">
        <g className="tt-rise">
          <path
            d={figure.lines
              .map((chain) => `M${chain.map((i) => at(i).slice(0, 2).join(" ")).join("L")}`)
              .join("")}
            fill="none"
            stroke="var(--tt-back-ink)"
            strokeWidth="1.7"
            opacity="0.7"
          />
          {/* the line stops short of a star, as on a chart */}
          <g
            fill="var(--tt-back-ink)"
            stroke="var(--tt-back-bg)"
            strokeWidth="6"
            paintOrder="stroke"
          >
            {figure.stars.map((_, i) => {
              const [x, y, mag] = at(i);
              const r = Math.max(2.4, 8.4 - mag * 1.45);
              return mag < 2.2 ? (
                <path key={i} d={sparkle(x, y, r * 2.7)} />
              ) : (
                <circle key={i} cx={x} cy={y} r={r} />
              );
            })}
          </g>
        </g>
      </g>
      <path d={glint(at(first)[0], 1)} stroke="var(--tt-back-ink)" strokeWidth="2" />
    </>
  );
}

/** Letters that take room: the marks above and below a Thai letter do not. */
const lettersOf = (name: string) => name.replace(/\p{M}/gu, "").length;

/**
 * The reader's own card, printed like the rest of the deck: their sign as it rises from the sea,
 * its mark on top and their name in the strip below. Before there is a birthday, tonight's moon.
 */
export function OwnCard({ name, sign, phase }: { name: string; sign?: Sign; phase: number }) {
  return (
    <svg
      viewBox="0 0 420 731"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
      className="block size-full"
      style={{ background: "var(--tt-card-edge)" }}
    >
      <clipPath id="tt-own-sky">
        <path d={`M${String(L)} ${String(TOP)}H${String(R)}V${String(SEA)}H${String(L)}z`} />
      </clipPath>
      <path
        d={`M${String(L)} ${String(TOP)}H${String(R)}V${String(FOOT)}H${String(L)}z`}
        fill="var(--tt-back-bg)"
      />
      <g fill="var(--tt-back-ink)" opacity="0.75">
        {DUST.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
      <g fill="none" stroke="var(--tt-back-ink)" strokeLinecap="round">
        <path d={`M${String(L)} ${String(SEA)}H${String(R)}`} strokeWidth="1.8" />
        <path d={WAVES} strokeWidth="1.2" opacity="0.6" />
        {sign ? (
          <Rising key={sign.id} id={sign.id} />
        ) : (
          <>
            <g strokeWidth="1.1" opacity="0.4">
              <circle cx={CX} cy="292" r="112" />
              <circle cx={CX} cy="292" r="150" />
            </g>
            <circle cx={CX} cy="292" r="82" fill="var(--tt-back-bg)" strokeWidth="1.4" />
            <path
              d={moonPath(phase, 78)}
              transform={`translate(${String(CX)} 292)`}
              fill="var(--tt-back-ink)"
              stroke="none"
            />
            <path d={glint(CX, 4)} strokeWidth="2" />
          </>
        )}
      </g>
      <g fill="none" stroke="var(--tt-paper-ink)" strokeWidth="2.6">
        <rect x={L} y={T} width={R - L} height={B - T} rx="3" />
        <path
          d={`M${String(L)} ${String(TOP)}H${String(R)}M${String(L)} ${String(FOOT)}H${String(R)}`}
        />
        {!name && (
          <path d="M112 684H308" strokeWidth="2" strokeDasharray="1 8" strokeLinecap="round" />
        )}
      </g>
      {sign ? (
        <SignGlyph
          id={sign.id}
          x={CX - 18}
          y={T + 9}
          width="36"
          height="36"
          color="var(--tt-paper-ink)"
        />
      ) : (
        <path d={sparkle(CX, (T + TOP) / 2, 15)} fill="var(--tt-paper-ink)" />
      )}
      <text
        x={CX}
        y={(FOOT + B) / 2}
        dominantBaseline="central"
        textAnchor="middle"
        fill="var(--tt-paper-ink)"
        fontWeight="600"
        fontSize={Math.max(18, Math.min(38, 540 / lettersOf(name)))}
      >
        {name}
      </text>
    </svg>
  );
}
