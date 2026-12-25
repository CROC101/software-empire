"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Festival } from "@empire/core/festivals";
import { cn } from "../lib/cn";

/**
 * One drawing per festival, used three ways: drifting over the page (Festive), hung on a string
 * under the navigation (Garland) and on the picker's cards. Every motif is drawn on a 24 x 24
 * grid with three inks (`a`, `b`, `c`), so a festival is one row of the table below.
 */
const ring = (n: number, draw: (deg: number, i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => draw((360 / n) * i, i));
const petal = (d: string, fill: string, n: number, from = 0) =>
  ring(n, (deg) => (
    <path
      key={`${fill}${String(deg)}`}
      d={d}
      fill={fill}
      transform={`rotate(${String(deg + from)} 12 12)`}
    />
  ));
const A = "var(--m-a)";
const B = "var(--m-b)";
const C = "var(--m-c)";
const flame = (x: number, y: number) => (
  <g transform={`translate(${String(x)} ${String(y)})`}>
    <path d="M0 0C-2.6-1.6-2-4 0-7 2-4 2.6-1.6 0 0Z" fill={B} />
    <path d="M0-.6C-1.2-1.5-.9-2.7 0-4.2.9-2.7 1.2-1.5 0-.6Z" fill={C} />
  </g>
);
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

const MOTIF = {
  heart: (
    <>
      <path
        d="M12 21C5 16 2.4 12.4 2.4 8.7 2.4 5.8 4.6 3.6 7.3 3.6c2 0 3.8 1.2 4.7 3 .9-1.8 2.7-3 4.7-3 2.7 0 4.9 2.2 4.9 5.1C21.6 12.4 19 16 12 21Z"
        fill={A}
      />
      <path d="M5.2 8.8c.1-1.5 1-2.4 2.3-2.6" stroke={C} strokeWidth="1.3" {...line} />
    </>
  ),
  lantern: (
    <>
      <path
        d="M12 1v3M12 17.5V23M10.4 19.5v2.4M13.6 19.5v2.4"
        stroke={B}
        strokeWidth="1"
        {...line}
      />
      <ellipse cx="12" cy="11" rx="8.6" ry="6.6" fill={A} />
      <path
        d="M12 4.4v13.2M8.2 5c-2.4 3.6-2.4 8.4 0 12M15.8 5c2.4 3.6 2.4 8.4 0 12"
        stroke={C}
        strokeWidth=".8"
        opacity=".7"
        {...line}
      />
      <path d="M8.6 3.8h6.8v1.7H8.6zM8.6 16.5h6.8v1.7H8.6z" fill={B} />
    </>
  ),
  lotus: (
    <>
      <path
        d="M12 19C5.5 19 2.5 15.5 1.5 11.5 5.5 11 9 13 12 19ZM12 19c6.5 0 9.5-3.5 10.5-7.5C18.5 11 15 13 12 19Z"
        fill={B}
      />
      <path
        d="M12 19C7 16.5 5.2 11.5 6 6.5 9.7 8.5 12 12.5 12 19ZM12 19c5-2.5 6.8-7.5 6-12.5C14.3 8.5 12 12.5 12 19Z"
        fill={A}
      />
      <path d="M12 19c-3.4-4.2-3.4-10.5 0-15 3.4 4.5 3.4 10.8 0 15Z" fill={C} />
      <path d="M5 21.4c4.5 1.2 9.5 1.2 14 0" stroke={B} strokeWidth="1.1" {...line} />
    </>
  ),
  envelope: (
    <>
      <rect x="5" y="2" width="14" height="20" rx="1.8" fill={A} />
      <path
        d="M5 3.8C5 2.8 5.8 2 6.8 2h10.4c1 0 1.800.8 1.8 1.8V6c-4.4 4-9.6 4-14 0Z"
        fill={C}
        opacity=".35"
      />
      <circle cx="12" cy="9" r="2.9" fill={B} />
      <path d="M10.9 7.9h2.2v2.2h-2.2z" fill={A} />
      <path d="M8.5 15.5h7M8.5 18h7" stroke={B} strokeWidth="1" {...line} />
    </>
  ),
  balloon: (
    <>
      <path
        d="M12 16.2c-4.3-1.4-6.8-4.4-6.8-8.2C5.2 4.2 8.2 1.2 12 1.2S18.8 4.2 18.8 8c0 3.8-2.5 6.8-6.8 8.2Z"
        fill={A}
      />
      <path d="m10.6 17.9 1.4-2 1.4 2Z" fill={B} />
      <path d="M12 18c-2 1.6 2 2.8 0 5" stroke={B} strokeWidth=".9" {...line} />
      <path d="M8 7.2c.2-1.7 1.2-2.9 2.7-3.2" stroke={C} strokeWidth="1.4" {...line} />
    </>
  ),
  jasmine: (
    <>
      {petal("M12 12C9.2 9 9.4 4.5 12 1.8 14.6 4.5 14.8 9 12 12Z", A, 6)}
      {petal("M12 12c-1.5-1.9-1.4-4.4 0-6 1.4 1.6 1.5 4.1 0 6Z", C, 6, 30)}
      <circle cx="12" cy="12" r="1.7" fill={B} />
    </>
  ),
  canna: (
    <>
      <path d="M12 23c-.4-3-.3-6 0-9" stroke={C} strokeWidth="1.5" {...line} />
      <path
        d="M12 15C6 15.5 3 11.8 3 7.5 7 7 11 9.5 12 15ZM12 15c6 .5 9-3.2 9-7.5C17 7 13 9.5 12 15Z"
        fill={A}
      />
      <path d="M12 15C8 11.5 8.3 5 12 1.5 15.7 5 16 11.5 12 15Z" fill={B} />
      <path d="M12 13V7" stroke={C} strokeWidth=".9" {...line} />
    </>
  ),
  willow: (
    <>
      <path d="M12 1c-.6 7 .8 14 0 22" stroke={B} strokeWidth="1" {...line} />
      {[4, 8.5, 13, 17.5].map((y) => (
        <path
          key={y}
          d={`M12 ${String(y)}c-4 .4-6.5 2.4-7.5 5.4 3.800.1 6.6-1.8 7.5-5.4Zm0 1.6c4 .4 6.5 2.4 7.5 5.4-3.800.1-6.6-1.8-7.5-5.4Z`}
          fill={A}
        />
      ))}
    </>
  ),
  zongzi: (
    <>
      <path
        d="M12 2.2c1 0 1.700.5 2.3 1.5l7 12.6c1.2 2.200.1 4.2-2.3 4.2H5c-2.4 0-3.5-2-2.3-4.2l7-12.6c.6-1 1.3-1.5 2.3-1.5Z"
        fill={A}
      />
      <path d="M12 2.2 8.5 20.5M12 2.2l5 18.3" stroke={C} strokeWidth=".8" opacity=".6" {...line} />
      <path
        d="M5.2 13.2c4.5 1.8 9.1 1.8 13.6 0M12 14.5l-2.6 3.4M12 14.5l2.6 3.4"
        stroke={B}
        strokeWidth="1.3"
        {...line}
      />
    </>
  ),
  candle: (
    <>
      <path d="M8.5 11h7v10.5c0 .8-.7 1.5-1.5 1.5h-4c-.8 0-1.5-.7-1.5-1.5Z" fill={A} />
      <path
        d="M8.5 11h7v2.2c0 2-2.2 1-2.2 3 0 1.3-1.8 1.3-1.8 0 0-2.4-3-1-3-3.2Z"
        fill={C}
        opacity=".55"
      />
      {flame(12, 10.5)}
    </>
  ),
  flag: (
    <>
      <path d="M4.5 1.5v21.5" stroke={C} strokeWidth="1.5" {...line} />
      <path d="M5.3 3c5 2 9.700.2 16.2 4.2C15.5 8.5 11 13.5 5.3 13.5Z" fill={A} />
      <path d="M8.2 8.2h5.2M10.8 5.9v4.8" stroke={B} strokeWidth="1.3" {...line} />
    </>
  ),
  tanzaku: (
    <>
      <path d="M12 0v4" stroke={C} strokeWidth=".9" {...line} />
      <path d="M8 4h8v18.5H8z" fill={A} />
      <path
        d="M12 6.3l1 2.1 2.200.3-1.6 1.500.4 2.2-2-1.1-2 1.100.4-2.2-1.6-1.5 2.2-.3Z"
        fill={B}
      />
      <path d="M12 14.5v5.5" stroke={C} strokeWidth="1" strokeDasharray="1.3 1.2" {...line} />
    </>
  ),
  powder: (
    <>
      <path
        d="M12 3c2.5-1.5 4.200.6 4 2.7 2.4-.8 4.700.8 3.9 3.2 2.300.8 2.6 3.900.4 4.900.9 2.5-1.2 4.4-3.5 3.6-.3 2.6-3.2 3.6-4.9 1.7-1.9 1.9-4.900.8-5-1.8-2.500.6-4.3-1.6-3.2-3.9-2.2-1.2-1.8-4.200.6-4.9C3.7 6 5.8 4.5 8 5.5 8 3.2 10.2 1.7 12 3Z"
        fill={A}
      />
      <path
        d="M12.5 7.5c2-.8 3.900.7 3.5 2.7 1.5 1 1 3.4-.9 3.7-.6 1.9-3.2 2.2-4.200.5-2 .3-3.2-1.9-2-3.5-.6-2 1.7-3.8 3.6-3.4Z"
        fill={B}
      />
      <circle cx="3" cy="19.5" r="1.3" fill={C} />
      <circle cx="20.5" cy="20.5" r="1.7" fill={B} />
    </>
  ),
  diya: (
    <>
      <path d="M1.5 13.5c3 1.5 17 1.5 21 0C22 18.5 18 21.5 12 21.5S2 18.5 1.5 13.5Z" fill={A} />
      <ellipse cx="12" cy="13.6" rx="10.5" ry="1.9" fill={C} opacity=".5" />
      <path
        d="M5 17.3c4.5 1.6 9.5 1.6 14 0"
        stroke={B}
        strokeWidth="1.1"
        strokeDasharray=".2 2.3"
        {...line}
      />
      {flame(12, 13)}
    </>
  ),
  egg: (
    <>
      <path
        d="M12 1.8c4.3 0 7.8 6.2 7.8 11.6 0 5.2-3.4 8.8-7.8 8.8s-7.8-3.6-7.8-8.8C4.2 8 7.7 1.8 12 1.8Z"
        fill={A}
      />
      <path
        d="m5 10.5 2.3 2 2.3-2 2.4 2 2.4-2 2.3 2 2.3-2"
        stroke={B}
        strokeWidth="1.5"
        {...line}
      />
      <path d="M4.9 16.5h14.2" stroke={C} strokeWidth="1.7" strokeDasharray=".1 2.8" {...line} />
    </>
  ),
  maple: (
    <>
      <path
        d="m12 1.5 2 4.3 2.6-1.3-.7 5.2 3-2.800.8 2 3-.6-1.2 3 1.7 1-5.3 4.300.7 2.2-5.8-.9h-1.6l-5.800.9.7-2.2L.8 12.3l1.7-1-1.2-3 3 .6.8-2 3 2.8-.7-5.2L10 5.8Z"
        fill={A}
      />
      <path d="M12 23V8M12 14.5 7.5 10.8M12 14.5l4.5-3.7" stroke={B} strokeWidth="1" {...line} />
    </>
  ),
  marigold: (
    <>
      {petal(
        "M12 12C8.8 9.8 9 3.6 10.2 1.9 11 2.7 11.4 2.7 12 1.6c.6 1.1 1 1.1 1.800.3C15 3.6 15.2 9.8 12 12Z",
        A,
        9,
      )}
      {petal(
        "M12 12c-2.1-1.6-1.9-5.2-.9-6.600.4.500.6.500.9-.1.3.6.5.6.9.1 1 1.4 1.2 5-.9 6.6Z",
        B,
        8,
        20,
      )}
      <circle cx="12" cy="12" r="2" fill={C} />
    </>
  ),
  crescent: (
    <>
      <path d="M15.5 2.5A9.8 9.8 0 1 0 21.5 15 7.8 7.8 0 1 1 15.5 2.5Z" fill={A} />
      <path
        d="m17.8 6.300.9 2 2.200.2-1.7 1.500.5 2.2-1.9-1.2-1.9 1.200.5-2.2-1.7-1.5 2.2-.2Z"
        fill={B}
      />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21V10" stroke={B} strokeWidth="1.6" {...line} />
      <path d="M12 13C5.5 13.5 2.5 9.5 2.5 4.5 8 4 12 7 12 13Z" fill={A} />
      <path d="M12 10.5c0-5 3.5-8 9.5-8 0 5-3.5 8.5-9.5 8Z" fill={C} />
      <path d="M5.5 21c4.3-1.3 8.7-1.3 13 0" stroke={B} strokeWidth="1.6" {...line} />
    </>
  ),
  shamrock: (
    <>
      <path d="M12 12c.3 4-.6 7.5-3 10.5" stroke={B} strokeWidth="1.5" {...line} />
      {petal(
        "M12 12.5C8.5 10.5 6.8 8 6.8 5.5 6.8 2.5 10.7 1.7 12 4.5c1.3-2.8 5.2-2 5.2 1 0 2.5-1.7 5-5.2 7Z",
        A,
        3,
      )}
      {petal("M12 11.5V7", C, 3)}
    </>
  ),
  mimosa: (
    <>
      <path
        d="M4 22C8 17 12 10 17 3M9 15.5c3-.2 6 .3 8.5 1.8M11.5 11c-2.5-1.3-5-1.6-7-1.3"
        stroke={B}
        strokeWidth="1.1"
        {...line}
      />
      {[
        [17.5, 3.5, 2.6],
        [13.3, 7.5, 2.3],
        [19, 8.7, 2.2],
        [5, 9.5, 2.4],
        [9, 5.5, 2.1],
        [18.5, 17.5, 2.5],
        [14.5, 13.3, 2.2],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={i % 3 === 1 ? C : A} />
      ))}
    </>
  ),
  leaf: (
    <>
      <path d="M3 21C2 9 9 2 21.5 2.5 22 15 15 22 3 21Z" fill={A} />
      <path
        d="M3 21 15.5 8.5M8 16V11M8 16h5M12 12V8M12 12h4"
        stroke={C}
        strokeWidth="1.1"
        {...line}
      />
    </>
  ),
  dreidel: (
    <>
      <path d="M11 1h2v5h-2z" fill={B} />
      <path d="M5 6h14v9.5L12 23 5 15.5Z" fill={A} />
      <path d="M9 9.5v4.5M12 9.5v4.5M15 9.5v4.5M9 14h6" stroke={C} strokeWidth="1.3" {...line} />
    </>
  ),
  rainbow: (
    <g {...line} strokeWidth="2.3">
      <path d="M1.8 18.5C1.8 11.5 6 6 12 6s10.2 5.5 10.2 12.5" stroke={A} />
      <path d="M4.9 18.5c0-5.5 2.9-9.4 7.1-9.4s7.1 3.9 7.1 9.4" stroke={B} />
      <path d="M8 18.5c0-3.7 1.6-6.3 4-6.3s4 2.6 4 6.3" stroke={C} />
    </g>
  ),
  pumpkin: (
    <>
      <path d="M12 6c.2-2 1-3.5 3-4.5" stroke={C} strokeWidth="1.8" {...line} />
      <path
        d="M7.5 6.5C4 6.5 1.5 9.7 1.5 14s2.5 7.5 6 7.5c1.600.7 7.400.7 9 0 3.5 0 6-3.2 6-7.5s-2.5-7.5-6-7.5c-1.6-.8-7.4-.8-9 0Z"
        fill={A}
      />
      <path
        d="m6 13 2.2-3 2.2 3ZM13.6 13l2.2-3 2.2 3ZM5.5 15.5l2.3 1 1.4-.8 1.4 1.3 1.4-1 1.4 1 1.4-1.3 1.400.8 2.3-1c-1 3-3.5 4.5-6.5 4.5S6.5 18.5 5.5 15.5Z"
        fill={B}
      />
    </>
  ),
  krathong: (
    <>
      <path
        d="M12 20C5 20 1.5 17 1 12.5c3 .2 5 1 6.5 2.5C7 12.5 7.5 10.5 9 8.8c1.5 1 2.5 2.5 3 4.200.5-1.7 1.5-3.2 3-4.2 1.5 1.7 2 3.7 1.5 6.2 1.5-1.5 3.5-2.3 6.5-2.5C22.5 17 19 20 12 20Z"
        fill={A}
      />
      <path d="M11.2 8h1.6v6h-1.6z" fill={C} />
      {flame(12, 8)}
      <path
        d="M2 22.5c3-1.3 5 1.2 8 0s5 1.2 8 0 3-.6 4 0"
        stroke={B}
        strokeWidth="1"
        opacity=".7"
        {...line}
      />
    </>
  ),
  bauble: (
    <>
      <path d="M12 0v4" stroke={B} strokeWidth="1" {...line} />
      <rect x="9.8" y="3.5" width="4.4" height="3" rx=".7" fill={B} />
      <circle cx="12" cy="14" r="8" fill={A} />
      <path
        d="M4.3 12c5 2.6 10.4 2.6 15.4 0M4.3 16c5 2.6 10.4 2.6 15.4 0"
        stroke={C}
        strokeWidth="1.2"
        {...line}
      />
    </>
  ),
  burst: (
    <>
      {ring(12, (deg, i) => (
        <path
          key={deg}
          d={i % 2 ? "M12 7.5V2.8" : "M12 7V.8"}
          stroke={[A, B, C][i % 3]}
          strokeWidth="1.7"
          transform={`rotate(${String(deg)} 12 12)`}
          {...line}
        />
      ))}
      <circle cx="12" cy="12" r="1.5" fill={B} />
    </>
  ),
  plumeria: (
    <>
      {petal("M12 12.5C7.8 10.8 7 5 10 1.5c4.500.7 6 6.2 2 11Z", A, 5)}
      {petal("M12 12.5c-1.8-1-2.3-3.2-1.3-5 2 .6 2.7 2.9 1.3 5Z", B, 5)}
    </>
  ),
} satisfies Record<string, ReactNode>;

export type MotifName = keyof typeof MOTIF;
type Move = "fall" | "rise" | "drift" | "float";
type Look = {
  motif: MotifName;
  move: Move;
  inks: readonly [string, string, string];
  count: number;
};

const v = (name: string) => `var(--em-${name})`;
const RED = "oklch(0.58 0.21 27)";
const ROSE = "oklch(0.68 0.19 8)";
const PINK = "oklch(0.8 0.11 355)";
const LEAF = "oklch(0.62 0.15 145)";
const FERN = "oklch(0.45 0.11 150)";
const LIME = "oklch(0.79 0.17 130)";
const AMBER = "oklch(0.75 0.17 60)";
const RUST = "oklch(0.55 0.16 40)";
const SUN = "oklch(0.86 0.16 92)";
const CREAM = "oklch(0.97 0.03 95)";
const GOLD = v("gold-500");
const PALE = v("gold-300");
const BLUE = v("blue-600");
const SKY = v("sky-400");
const TEAL = v("teal-400");
const PLUM = v("fuchsia-500");
const VIOLET = v("violet-500");
const NIGHT = v("ink-900");

/** What each festival drops, lifts or floats over the page. */
export const FESTIVE: Record<Festival, Look> = {
  christmas: { motif: "bauble", move: "fall", inks: [RED, GOLD, CREAM], count: 14 },
  newyear: { motif: "burst", move: "float", inks: [GOLD, PLUM, SKY], count: 14 },
  songkran: { motif: "plumeria", move: "fall", inks: [CREAM, SUN, AMBER], count: 14 },
  loykrathong: { motif: "krathong", move: "float", inks: [LEAF, AMBER, PALE], count: 12 },
  chinesenewyear: { motif: "envelope", move: "fall", inks: [RED, GOLD, PALE], count: 18 },
  valentine: { motif: "heart", move: "rise", inks: [ROSE, RED, CREAM], count: 20 },
  makha: { motif: "candle", move: "rise", inks: [SUN, AMBER, CREAM], count: 14 },
  visakha: { motif: "lotus", move: "rise", inks: [PINK, ROSE, CREAM], count: 16 },
  asanha: { motif: "lotus", move: "rise", inks: [CREAM, PALE, SUN], count: 16 },
  midautumn: { motif: "lantern", move: "rise", inks: [AMBER, RED, CREAM], count: 14 },
  okphansa: { motif: "lantern", move: "rise", inks: [SUN, RUST, CREAM], count: 14 },
  childrensday: { motif: "balloon", move: "rise", inks: [SKY, BLUE, CREAM], count: 18 },
  mothersday: { motif: "jasmine", move: "fall", inks: [CREAM, LIME, "white"], count: 20 },
  fathersday: { motif: "canna", move: "fall", inks: [SUN, AMBER, FERN], count: 16 },
  lantern: { motif: "lantern", move: "rise", inks: [RED, GOLD, PALE], count: 14 },
  qingming: { motif: "willow", move: "fall", inks: [LEAF, FERN, LIME], count: 14 },
  dragonboat: { motif: "zongzi", move: "fall", inks: [LEAF, CREAM, FERN], count: 14 },
  ghostmonth: { motif: "lotus", move: "rise", inks: [AMBER, RUST, PALE], count: 14 },
  vegetarian: { motif: "flag", move: "drift", inks: [SUN, RED, RUST], count: 14 },
  tanabata: { motif: "tanzaku", move: "drift", inks: [VIOLET, PALE, CREAM], count: 16 },
  holi: { motif: "powder", move: "float", inks: [PLUM, SUN, TEAL], count: 18 },
  diwali: { motif: "diya", move: "float", inks: [RUST, AMBER, PALE], count: 14 },
  easter: { motif: "egg", move: "fall", inks: [SKY, SUN, ROSE], count: 16 },
  thanksgiving: { motif: "maple", move: "fall", inks: [AMBER, RUST, SUN], count: 18 },
  dayofdead: { motif: "marigold", move: "fall", inks: [AMBER, SUN, RUST], count: 18 },
  eidfitr: { motif: "crescent", move: "float", inks: [GOLD, PALE, TEAL], count: 14 },
  eidadha: { motif: "crescent", move: "float", inks: [TEAL, GOLD, PALE], count: 14 },
  nowruz: { motif: "sprout", move: "rise", inks: [LEAF, FERN, LIME], count: 16 },
  stpatrick: { motif: "shamrock", move: "fall", inks: [LEAF, FERN, LIME], count: 20 },
  womensday: { motif: "mimosa", move: "fall", inks: [SUN, LEAF, GOLD], count: 14 },
  earthday: { motif: "leaf", move: "drift", inks: [LEAF, FERN, CREAM], count: 18 },
  hanukkah: { motif: "dreidel", move: "fall", inks: [BLUE, SKY, CREAM], count: 14 },
  pride: { motif: "rainbow", move: "rise", inks: [RED, SUN, BLUE], count: 16 },
  halloween: { motif: "pumpkin", move: "float", inks: [AMBER, NIGHT, FERN], count: 10 },
  ramadan: { motif: "crescent", move: "float", inks: [PALE, GOLD, TEAL], count: 12 },
};

const inks = ([a, b, c]: Look["inks"]) => ({ "--m-a": a, "--m-b": b, "--m-c": c });

export function Motif({ festival, className }: { festival: Festival; className?: string }) {
  const look = FESTIVE[festival];
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={className}
      style={inks(look.inks) as CSSProperties}
    >
      {MOTIF[look.motif]}
    </svg>
  );
}

// deterministic scatter, as in ambience.tsx
const at = (i: number, a: number, b: number) => (i * a) % b;

/** The festival's motif drifting over the page: one drawing, stamped with <use>. */
export function Festive({ festival }: { festival: Festival }) {
  const look = FESTIVE[festival];
  return (
    <div
      aria-hidden
      className={cn("em-ambience", `em-festive--${look.move}`)}
      style={inks(look.inks) as CSSProperties}
    >
      <svg width="0" height="0" className="absolute">
        <symbol id="em-motif" viewBox="0 0 24 24">
          {MOTIF[look.motif]}
        </symbol>
      </svg>
      {Array.from({ length: look.count }, (_, i) => (
        <span
          key={i}
          style={
            {
              "--x": `${String(2 + at(i, 37, 96))}%`,
              "--y": `${String(6 + at(i, 29, 84))}%`,
              "--d": `${String(-at(i, 53, 170) / 10)}s`,
              "--t": `${String(11 + at(i, 7, 9))}s`,
              "--s": String(0.6 + at(i, 13, 10) / 14),
            } as CSSProperties
          }
        >
          <i>
            <svg>
              <use href="#em-motif" />
            </svg>
          </i>
        </span>
      ))}
    </div>
  );
}

/** The motif on a string along the top edge; `rich` hangs it across the whole page. */
export function Garland({ festival, rich }: { festival: Festival; rich: boolean }) {
  const n = rich ? 17 : 9;
  return (
    <div aria-hidden className="em-garland" data-rich={rich || undefined}>
      <svg className="em-garland-string" viewBox="0 0 100 10" preserveAspectRatio="none">
        <path
          d="M0 1Q12.5 9 25 1Q37.5 9 50 1Q62.5 9 75 1Q87.5 9 100 1"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const x = (i + 0.5) / n;
        return (
          <span
            key={i}
            style={
              {
                left: `${String(x * 100)}%`,
                "--drop": String(Math.abs(Math.sin(x * Math.PI * 4))),
                "--d": `${String(-at(i, 7, 5))}s`,
              } as CSSProperties
            }
          >
            <Motif festival={festival} />
          </span>
        );
      })}
    </div>
  );
}
