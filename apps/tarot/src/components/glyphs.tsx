import type { SVGProps } from "react";
import type { Element } from "@/lib/deck";

/** The twelve signs in one pen's width, so they sit together with the app's other icons. */
const SIGN_LINES: Record<string, string> = {
  aries:
    "M12 21V9.5C12 5.8 10 3.5 7.6 3.5A3.4 3.4 0 0 0 4.2 7c0 2 1.3 3.2 2.8 3.2M12 9.5C12 5.8 14 3.5 16.4 3.5A3.4 3.4 0 0 1 19.8 7c0 2-1.3 3.2-2.8 3.2",
  taurus:
    "M4.5 3.5c1.6 0 2.7 1 3.5 2.9.9 2.3 2.2 3.9 4 3.9s3.1-1.6 4-3.9c.8-1.9 1.9-2.9 3.5-2.9M12 10.3a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4",
  gemini: "M5 3.6c4.4 2.2 9.6 2.2 14 0M5 20.4c4.4-2.2 9.6-2.2 14 0M9 5v14M15 5v14",
  cancer:
    "M4.8 8.6a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0C5.4 5.2 9 3.8 12.4 3.8c3.2 0 6 .9 7.8 2.4M19.2 15.4a2.7 2.7 0 1 0-5.4 0 2.7 2.7 0 1 0 5.4 0c-.6 3.4-4.2 4.8-7.6 4.8-3.2 0-6-.9-7.8-2.4",
  leo: "M4.5 13.8a2.7 2.7 0 1 0 5.4 0 2.7 2.7 0 1 0-5.4 0M9.4 12.3C8 10.2 6.8 8.6 6.8 6.9 6.8 4.9 8.6 3.4 11 3.4c2.6 0 4.4 1.7 4.4 4.2 0 3.6-3 6.9-3 10.2 0 1.8 1 2.9 2.5 2.9 1.4 0 2.6-.9 3-2.3",
  virgo:
    "M3.5 5c1.3.3 2 1.2 2 2.6V18M5.5 8c.5-1.9 1.5-3 2.7-3s1.8.9 1.8 2.6V18M10 8c.5-1.9 1.5-3 2.7-3s1.8.9 1.8 2.6v7.6c0 2.6 1.6 4.6 4.5 5.3M14.5 9.6c.8-1.3 1.8-2 2.9-2 1.5 0 2.4 1.1 2.4 2.8 0 3.4-3.6 6.7-7.6 8.9",
  libra:
    "M3.5 20.5h17M3.5 16.2h5.3c-1.5-1.2-2.4-3-2.4-5A5.6 5.6 0 0 1 12 5.6a5.6 5.6 0 0 1 5.6 5.6c0 2-.9 3.8-2.4 5h5.3",
  scorpio:
    "M3.5 5c1.3.3 2 1.2 2 2.6V18M5.5 8c.5-1.9 1.5-3 2.7-3s1.8.9 1.8 2.6V18M10 8c.5-1.9 1.5-3 2.7-3s1.8.9 1.8 2.6v8.2c0 2 1 3.2 2.6 3.2h3.4M18 16.2l2.6 2.8L18 21.8",
  sagittarius: "M4.5 19.5 19 5M11 4.6h8.4V13M6.6 10.6l6.8 6.8",
  capricorn:
    "M3.5 5c1.5.3 2.4 1.5 2.4 3.4V16M5.9 8.6C6.6 6.3 7.9 5 9.5 5s2.5 1.2 2.5 3.4v8.2c0 2.6-1.2 4.2-3.4 4.4M12 14.6c.5-2 1.8-3.2 3.6-3.2a3.6 3.6 0 0 1 3.7 3.7 3.6 3.6 0 0 1-3.7 3.7c-2 0-3.6-1.6-3.6-4.2",
  aquarius:
    "m3.2 10.6 3.4-3.4 3 3.4 3.4-3.4 3 3.4 3.4-3.4 1.6 1.8M3.2 17l3.4-3.4 3 3.4 3.4-3.4 3 3.4 3.4-3.4 1.6 1.8",
  pisces: "M5.6 3.5c4 4.8 4 12.2 0 17M18.4 3.5c-4 4.8-4 12.2 0 17M4.6 12h14.8",
};

/** The four elements as the alchemists drew them. */
const ELEMENT_LINES: Record<Element, string> = {
  fire: "M5 19 12 6l7 13z",
  air: "M5 19 12 6l7 13zM8 14.5h8",
  water: "M5 6l7 13 7-13z",
  earth: "M5 6l7 13 7-13zM8 10.5h8",
};

const pen = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} satisfies SVGProps<SVGSVGElement>;

export const SignGlyph = ({ id, ...props }: { id: string } & SVGProps<SVGSVGElement>) => (
  <svg {...pen} {...props}>
    <path d={SIGN_LINES[id]} />
  </svg>
);

export const ElementMark = ({
  element,
  ...props
}: { element: Element } & SVGProps<SVGSVGElement>) => (
  <svg {...pen} {...props}>
    <path d={ELEMENT_LINES[element]} />
  </svg>
);
