import { occasion } from "@/lib/card";

const BULBS = ["#d9534a", "#f6b73c", "#4e7a5a", "#5b7fc4"];

/** A hand-drawn string of Christmas lights; decoration only, up to Christmas Day. */
export function Lights() {
  if (occasion() !== "christmas") return null;
  return (
    <svg
      className="gn-lights"
      viewBox="0 0 960 44"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
    >
      <path
        d="M0 6Q60 26 120 8T240 8T360 8T480 8T600 8T720 8T840 8T960 8"
        fill="none"
        stroke="#4b3527"
        strokeWidth="2"
      />
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`translate(${30 + i * 60} ${i % 2 ? 12 : 16})`}>
          <path d="M-3 0h6v5h-6z" fill="#4b3527" />
          <ellipse cy="14" rx="7" ry="10" fill={BULBS[i % BULBS.length]} />
        </g>
      ))}
    </svg>
  );
}
