import { cn } from "@empire/ui";
import type { CSSProperties } from "react";
import { boundsOf, CARD_RATIO, LAYOUT } from "@/lib/layout";
import type { SpreadId } from "@/lib/reading";

const W = 100;
const H = W * CARD_RATIO;

/** A spread as it lies on the table, small: `unit` px per card width. */
export function SpreadMini({
  id,
  unit,
  className,
}: {
  id: SpreadId;
  unit: number;
  className?: string;
}) {
  const b = boundsOf(id);
  const pad = 0.12;
  const [w, h] = [b.w + pad * 2, b.h + pad * 2];
  return (
    <svg
      viewBox={[(b.x - pad) * W, (b.y - pad) * W, w * W, h * W].join(" ")}
      width={w * unit}
      height={h * unit}
      aria-hidden
      className={cn("shrink-0 overflow-visible", className)}
    >
      {LAYOUT[id].map(({ x, y, crossed }, i) => (
        <g
          key={i}
          transform={`translate(${String(x * W)} ${String(y * W)})${crossed ? " rotate(90)" : ""}`}
        >
          <g className="tt-mini" style={{ "--i": i } as CSSProperties}>
            <rect
              x={-W / 2 - 5}
              y={-H / 2 + 7}
              width={W}
              height={H}
              rx="8"
              fill="var(--tt-shade)"
            />
            <rect x={-W / 2} y={-H / 2} width={W} height={H} rx="8" fill="var(--tt-card-edge)" />
            <rect
              x={-W / 2 + 6}
              y={-H / 2 + 6}
              width={W - 12}
              height={H - 12}
              rx="4"
              fill="var(--tt-back-bg)"
            />
            <rect
              x={-W / 2 + 14}
              y={-H / 2 + 14}
              width={W - 28}
              height={H - 28}
              rx="2"
              fill="none"
              stroke="var(--tt-back-ink)"
              strokeWidth="2.5"
              opacity="0.7"
            />
            <path
              d="M9 -17a19 19 0 1 0 0 34a23 23 0 0 1 0-34z"
              fill="var(--tt-back-ink)"
              opacity="0.9"
            />
          </g>
        </g>
      ))}
    </svg>
  );
}
