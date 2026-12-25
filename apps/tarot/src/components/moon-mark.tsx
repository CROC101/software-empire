import { cn } from "@empire/ui";
import { moonLean, moonPath } from "@/lib/moon";

const R = 7.5;

// the dark seas at their true places (latitude, longitude, size in degrees), north up: near the
// edge of the ball a round sea looks like a narrow one
const SEAS = (
  [
    [33, -16, 17],
    [27, 18, 10],
    [9, 30, 13],
    [17, 58, 7],
    [-6, 50, 9],
    [-15, 35, 5],
    [-20, -15, 9],
    [-24, -38, 6],
    [5, -48, 14],
    [26, -58, 11],
  ] as const
)
  .map((sea) => {
    const [lat, lon, size] = sea.map((deg) => (deg * Math.PI) / 180) as [number, number, number];
    const across = R * Math.sin(size);
    const facing = Math.cos(lat) * Math.cos(lon);
    const way = Math.atan2(-Math.sin(lat), Math.cos(lat) * Math.sin(lon));
    const [u, v] = [Math.cos(way), Math.sin(way)];
    const deep = across * facing;
    const from = R * Math.sqrt(1 - facing ** 2) * Math.cos(size) - deep;
    const half = (d: number) =>
      `a${[deep, across, (way * 180) / Math.PI].map((n) => n.toFixed(2)).join(" ")} 1 0 ${(d * u).toFixed(2)} ${(d * v).toFixed(2)}`;
    return `M${(from * u).toFixed(2)} ${(from * v).toFixed(2)}${half(2 * deep)}${half(-2 * deep)}`;
  })
  .join("");

/** The moon of one evening, small, lit from the side it was lit from. */
export function MoonMark({ phase, className }: { phase: number; className?: string }) {
  return (
    <svg viewBox="-9 -9 18 18" aria-hidden className={cn("size-[18px] shrink-0", className)}>
      <g transform={`rotate(${moonLean(phase).toFixed(1)})`}>
        <circle r={R} className="fill-[var(--em-ink-700)] dark:fill-[var(--em-ink-800)]" />
        <path
          d={moonPath(phase, R)}
          className="fill-[var(--em-ink-0)] dark:fill-[var(--em-moon)]"
        />
        <path d={SEAS} className="fill-[var(--em-ink-700)] opacity-25" />
      </g>
      <circle
        r={R}
        fill="none"
        className="stroke-[var(--em-ink-500)] dark:stroke-[var(--em-ink-600)]"
      />
    </svg>
  );
}
