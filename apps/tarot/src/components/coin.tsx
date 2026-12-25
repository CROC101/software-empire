import { cn } from "@empire/ui";
import { useId } from "react";
import { moonPath } from "@/lib/moon";

/** The coin of this table: a moon struck in gold. A week of check-ins fills it to a full one. */
export function Coin({ phase = 0.36, className }: { phase?: number; className?: string }) {
  const id = useId().replaceAll(":", "");
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-5 shrink-0", className)}>
      <defs>
        <linearGradient id={id} x1="0.85" x2="0.2" y1="0" y2="1">
          <stop stopColor="var(--tt-coin-lit)" />
          <stop offset="0.6" stopColor="var(--tt-coin)" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="21" r="18.4" fill="var(--tt-coin-dark)" />
      <circle cx="20" cy="19.4" r="18.4" fill={`url(#${id})`} />
      <circle
        cx="20"
        cy="19.4"
        r="15.4"
        fill="none"
        stroke="var(--tt-coin-dark)"
        strokeWidth="1.5"
        opacity="0.55"
      />
      <circle cx="20" cy="19.4" r="9.6" fill="var(--tt-coin-dark)" opacity="0.42" />
      <path d={moonPath(phase, 9.6)} transform="translate(20 19.4)" fill="var(--tt-coin-lit)" />
    </svg>
  );
}
