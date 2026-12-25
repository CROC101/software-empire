/** The hand-drawn parts of the theme, inked by the same nib as the handwriting. */
import { builtInGlyph } from "./ink";
import { nib } from "./nib";

/** A word in the built-in hand: one path per letter, `x` is where the letter starts. */
export function lettering(text: string) {
  let width = 0;
  const letters = Array.from(text).flatMap((char, i) => {
    const glyph = builtInGlyph(char);
    if (!glyph) return [];
    const x = width;
    width += glyph.w;
    return [{ x, d: glyph.line ? nib(glyph.d, glyph.line * 1.3, i) : glyph.d }];
  });
  return { letters, width };
}

const url = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const open = 'xmlns="http://www.w3.org/2000/svg"';
const stroke = (w: number, h: number, d: string, width: number) =>
  url(
    `<svg ${open} viewBox="0 0 ${String(w)} ${String(h)}" preserveAspectRatio="none"><path d="${nib(d, width)}"/></svg>`,
  );

/** A dashed square, cut into nine by `border-image` so the dashes repeat along any side. */
function frame() {
  const dashes = [14, 38, 62, 86].flatMap((at) => [
    `M${String(at)} 3Q${String(at + 8)} 1.6 ${String(at + 17)} 3.2`,
    `M${String(at)} 117Q${String(at + 9)} 118.6 ${String(at + 17)} 116.8`,
    `M3 ${String(at)}Q1.6 ${String(at + 9)} 3.2 ${String(at + 17)}`,
    `M117 ${String(at)}Q118.6 ${String(at + 8)} 116.8 ${String(at + 17)}`,
  ]);
  const corners = [
    "M3 10Q2 3 10 3",
    "M110 3Q118 2 117 10",
    "M117 110Q118 118 110 117",
    "M10 117Q2 118 3 110",
  ];
  const ink = [...dashes, ...corners].map((d) => nib(d, 2)).join("");
  // border-image cannot take currentColor: a mid grey reads on both themes
  return url(
    `<svg ${open} width="120" height="120" viewBox="0 0 120 120"><path fill="#8c8c8c" d="${ink}"/></svg>`,
  );
}

export const doodles = () => ({
  "--gn-underline": stroke(100, 10, "M4 6Q30 3 55 5Q78 7 96 4", 2.6),
  "--gn-ring": stroke(
    100,
    40,
    "M64 5Q30 1 11 10Q-3 21 14 31Q42 40 76 34Q101 27 94 15Q84 3 46 6",
    2.2,
  ),
  "--gn-stroke": stroke(100, 10, "M3 6Q34 3 60 5Q84 7 97 4", 7),
  "--gn-frame": frame(),
});
