import { useEffect, useRef, type ReactNode, type SVGProps } from "react";
import { moonPath } from "@/lib/moon";
import { CardBack } from "./card-back";
import { FlipCard } from "./flip-card";

/** The stand's drawing is 340 wide; the card's foot stands in the slot, this far above its base. */
export const STAND = { width: 340, height: 78, card: 268, slot: 56 };

const svg = {
  viewBox: `0 0 ${String(STAND.width)} ${String(STAND.height)}`,
  "aria-hidden": true,
} satisfies SVGProps<SVGSVGElement>;

/** The wooden stand behind the card: its lit top with the slot. */
function StandBack({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <path d="M17 6h306l16 32H1z" fill="var(--tt-wood-lit)" />
      <path
        d="M40 11c60 2 96-1 150 1s80 0 118-1M28 30c70-2 130 1 190-1s70 1 96 0"
        fill="none"
        stroke="var(--tt-wood)"
        strokeWidth="0.8"
      />
      <path d="M27 17h286l2.4 6H24.6z" fill="var(--tt-wood-dark)" />
    </svg>
  );
}

/** The part in front of the card's foot, with the month cut into it: tonight's moon is inlaid. */
function StandFront({ phase, className }: { phase: number; className?: string }) {
  const tonight = Math.round(phase * 8);
  return (
    <svg {...svg} className={className}>
      <path d="M24.6 23h290.8L323 38H17z" fill="var(--tt-wood-lit)" />
      <path d="M1 38h338v35.5a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3z" fill="var(--tt-wood)" />
      <g fill="none" stroke="var(--tt-wood-dark)" strokeLinecap="round" opacity="0.5">
        <path d="M1 45c40-2 74 1 118 0s96-3 142-1 54 2 78 1" strokeWidth="0.8" />
        <path d="M1 69c52 1 84-2 132-1s72 3 116 1 62-1 90 0" strokeWidth="0.8" />
        <path
          d="M1 57c22 0 30-3 48-3s22 6 6 7-34 0-54 1M339 55c-14 0-24 2-36 2"
          strokeWidth="0.7"
        />
      </g>
      <path d="M1 38.7h338" stroke="var(--tt-rim)" strokeWidth="1.2" opacity="0.55" />
      {Array.from({ length: 7 }, (_, i) => {
        const d = moonPath((i + 1) / 8, 6.4);
        const lit = i + 1 === tonight;
        return (
          <g key={i} transform={`translate(${String(86 + i * 28)} 57.5)`}>
            <path d={d} transform="translate(-0.7 0.9)" fill="var(--tt-wood-lit)" />
            <path d={d} fill={lit ? "var(--tt-coin-lit)" : "var(--tt-wood-dark)"} />
          </g>
        );
      })}
    </svg>
  );
}

/** How wide the stand of a card is, for whatever has to keep clear of it. */
export const standWidth = (cardWidth: number) => (cardWidth * STAND.width) / STAND.card;

type Place = {
  x: number;
  y: number;
  /** the width of its card, px */
  w: number;
  /** tonight's moon, inlaid in the wood */
  phase: number;
};

/** The stand with its foot at (x, y), and whatever stands in its slot. */
export function Stand({ x, y, w, phase, children }: Place & { children?: ReactNode }) {
  const width = standWidth(w);
  const height = (width * STAND.height) / STAND.width;
  return (
    <div className="absolute" style={{ left: x - width / 2, top: y - height, width, height }}>
      <StandBack className="absolute inset-0 size-full" />
      {children}
      <StandFront phase={phase} className="pointer-events-none absolute inset-0 size-full" />
    </div>
  );
}

/** One card in its stand, to be turned over by hand. */
export function StandingCard({
  face,
  open,
  onTurn,
  disabled,
  label,
  ...place
}: Place & {
  face: ReactNode;
  open: boolean;
  onTurn: (open: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  const lifter = useRef<HTMLDivElement>(null);
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // out of the slot, round, and back into it
    lifter.current?.animate(
      [
        { transform: "none" },
        { transform: "translateY(-9%)", offset: 0.35 },
        { transform: "none" },
      ],
      { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [open]);

  const { w } = place;
  return (
    <Stand {...place}>
      <div
        ref={lifter}
        className="absolute left-1/2"
        style={{ bottom: (w * STAND.slot) / STAND.card, width: w, marginLeft: -w / 2 }}
      >
        <FlipCard
          front={<CardBack />}
          back={face}
          flipped={open}
          onFlipChange={onTurn}
          disabled={disabled}
          hoverScale={1}
          stiffness={90}
          damping={16}
          radius={w * 0.045}
          perspective={w * 5}
          ariaLabel={label}
          className="aspect-[420/731] w-full"
        />
      </div>
    </Stand>
  );
}
