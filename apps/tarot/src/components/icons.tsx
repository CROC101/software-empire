import type { SVGProps } from "react";

/** The three things of this table that an icon set does not have, on lucide's 24 grid. */
const icon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} satisfies SVGProps<SVGSVGElement>;

export const CardIcon = ({ className }: { className?: string }) => (
  <svg {...icon} className={className}>
    <rect x="6" y="2.75" width="12" height="18.5" rx="1.75" />
    <path d="M13.6 8.6a3.6 3.6 0 1 0 0 6.8 4.4 4.4 0 0 1 0-6.8Z" />
  </svg>
);

export const FanIcon = ({ className }: { className?: string }) => (
  <svg {...icon} className={className}>
    <rect x="8.25" y="4" width="7.5" height="12" rx="1.25" />
    <path d="m5.6 6.4-1.9.7a1.2 1.2 0 0 0-.7 1.5l3.5 9.5a1.2 1.2 0 0 0 1.5.7l2.4-.9M18.4 6.4l1.9.7a1.2 1.2 0 0 1 .7 1.5l-3.5 9.5a1.2 1.2 0 0 1-1.5.7l-2.4-.9" />
  </svg>
);

export const WheelIcon = ({ className }: { className?: string }) => (
  <svg {...icon} className={className}>
    <circle cx="12" cy="12" r="9.25" />
    <circle cx="12" cy="12" r="4.25" />
    <path d="M12 2.75v5M12 16.25v5M4 7.4l4.3 2.5M15.7 14.1l4.3 2.5M4 16.6l4.3-2.5M15.7 9.9 20 7.4" />
  </svg>
);
