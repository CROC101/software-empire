/** Lines drawn by hand: on a page with the pen, or in a cell to record a letter. */
import { builtInGlyph, INKS, isMark, LETTERS, MARKERS, PAGE, type Glyph, type Hand } from "./ink";
import { nib, strokesOf } from "./nib";

export type Point = [x: number, y: number];
/** A felt-pen colour in `ink` makes the line a highlighter; `w` is the nib width in page units. */
export type Stroke = {
  page: number;
  ink: keyof typeof INKS | keyof typeof MARKERS;
  d: string;
  press?: number[];
  w?: number;
};

export const PEN = 2.4;
export const PEN_SIZES = { fine: 1.4, medium: PEN, bold: 4.5 } as const;
/** a highlighter is this many times wider than the pen of the same size */
export const FELT = 7;
const ERASER = 9;

const isMarker = (ink: Stroke["ink"]): ink is keyof typeof MARKERS => Object.hasOwn(MARKERS, ink);

/** One pen line as SVG. */
export function strokeSvg({ ink, d, press, w = PEN }: Stroke): string {
  return isMarker(ink)
    ? `<path d="${d}" fill="none" stroke="${MARKERS[ink]}" stroke-width="${w * FELT}" stroke-opacity="0.45" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${nib(d, w, 0, press)}" fill="${INKS[ink]}"/>`;
}

/** The lines left after the eraser was drawn along `d`: a line it touches goes whole. */
export function erase(strokes: Stroke[], page: number, d: string): Stroke[] {
  const rubbed = strokesOf(d, ERASER / 2).flat();
  return strokes.filter((stroke) => {
    if (stroke.page !== page) return true;
    const reach = ERASER + ((stroke.w ?? PEN) * (isMarker(stroke.ink) ? FELT : 1)) / 2;
    return !strokesOf(stroke.d, ERASER / 2)
      .flat()
      .some(([x, y]) => rubbed.some(([a, b]) => Math.hypot(x - a, y - b) <= reach));
  });
}
/** The cell a letter is recorded in, in glyph units: left, top, width, height */
export const CELL = [-180, -1040, 1120, 1500] as const;
/** Marks are recorded over this letter and stored from its right edge. */
export const UNDER_MARK = "อ";
export const MAX_SAMPLES = 4;
/** pen width of a recorded letter */
export const LINE = 52;
const SIDE = 45;

const PATH = /^M[\d\s.MLQ-]{1,20000}$/;
const round = (n: number) => Math.round(n * 10) / 10;

/** Joins the points with curves; points closer than `step` are hand shake and are dropped. */
export function smooth(points: Point[], step: number): string {
  const kept: Point[] = [];
  points.forEach((point, i) => {
    const last = kept.at(-1);
    const far = !last || Math.hypot(point[0] - last[0], point[1] - last[1]) >= step;
    if (far || (i === points.length - 1 && kept.length > 1)) kept.push(point);
  });
  const [first, ...rest] = kept;
  if (!first) return "";
  const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  let d = `M${at(first)}`;
  rest.slice(0, -1).forEach((point, i) => {
    const next = rest[i + 1] ?? point;
    d += `Q${at(point)} ${at([(point[0] + next[0]) / 2, (point[1] + next[1]) / 2])}`;
  });
  // a dot is a line to itself: the round end draws it
  return `${d}L${at(rest.at(-1) ?? first)}`;
}

/** how many pressure readings are kept for one letter or one page line */
const READINGS = 48;

/** Thins pressure readings to `count`, so a long line does not store thousands. */
export function sample(press: number[], count = READINGS): number[] {
  if (!press.length) return [];
  return Array.from({ length: count }, (_, i) => {
    const n = press[Math.round((i / Math.max(1, count - 1)) * (press.length - 1))] ?? 0.5;
    return Math.round(n * 100) / 100;
  });
}

const isPress = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.length <= READINGS * 2 &&
  value.every((n) => typeof n === "number" && n >= 0 && n <= 1);

/** Readings of several lines as one list, each line taking room by its length. */
function joined(lines: string[], press: number[][]): number[] {
  if (!press.some((p) => p.length)) return [];
  const long = lines.map((d) =>
    (strokesOf(d)[0] ?? []).reduce((sum, p, i, all) => {
      const before = all[i - 1] ?? p;
      return sum + Math.hypot(p[0] - before[0], p[1] - before[1]);
    }, 1),
  );
  const total = long.reduce((a, b) => a + b, 0);
  return lines.flatMap((_, i) => {
    const own = press[i]?.length ? press[i] : [0.5];
    return sample(own, Math.max(1, Math.round(((long[i] ?? 0) / total) * READINGS)));
  });
}

/** Turns what was drawn in the cell into a letter the engine can write with. */
/** `baseY` is where the baseline was drawn in the recording cell. */
export function toGlyph(
  char: string,
  lines: string[],
  baseY = 0,
  press: number[][] = [],
): Glyph | null {
  let isY = true;
  const d = lines.join("").replace(/-?[\d.]+/g, (n) => {
    isY = !isY;
    return isY ? String(Math.round((Number(n) - baseY) * 10) / 10) : n;
  });
  const numbers = (d.match(/-?[\d.]+/g) ?? []).map(Number);
  if (numbers.length < 2) return null;
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  const half = LINE / 2;
  const [left, right] = [Math.min(...xs) - half, Math.max(...xs) + half];
  const mark = isMark(char);
  const shift = mark ? -(builtInGlyph(UNDER_MARK)?.w ?? 0) : SIDE - left;
  let isX = false;
  const moved = d.replace(/-?[\d.]+/g, (n) => {
    isX = !isX;
    return isX ? String(round(Number(n) + shift)) : n;
  });
  const up = builtInGlyph(char)?.up;
  const readings = joined(lines, press);
  return {
    ...(readings.length ? { press: readings } : {}),
    d: moved,
    w: mark ? 0 : Math.round(right - left + SIDE * 2),
    box: [left + shift, Math.min(...ys) - half, right + shift, Math.max(...ys) + half].map(
      Math.round,
    ),
    line: LINE,
    ...(up === undefined ? {} : { up }),
  };
}

const isNumber = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && Math.abs(n) < 10_000;

/** Letters from a file or from storage. They end up in SVG markup, so only plain paths pass. */
export function toHand(value: unknown): Hand {
  const hand: Hand = {};
  if (typeof value !== "object" || !value) return hand;
  for (const [char, samples] of Object.entries(value)) {
    if (!LETTERS.includes(char) || !Array.isArray(samples)) continue;
    const good = (samples as (Partial<Glyph> | null)[]).flatMap((raw): Glyph[] => {
      const { d, w, box, up, line, press } = raw ?? {};
      if (typeof d !== "string" || !PATH.test(d) || !isNumber(w)) return [];
      // without a pen width `d` is a filled outline, as in an imported font
      if (line !== undefined && !isNumber(line)) return [];
      if (!Array.isArray(box) || box.length !== 4 || !box.every(isNumber)) return [];
      const own = { ...(isNumber(up) ? { up } : {}), ...(isPress(press) ? { press } : {}) };
      return [{ d, w, box, ...(line === undefined ? {} : { line }), ...own }];
    });
    if (good.length) hand[char] = good.slice(0, MAX_SAMPLES);
  }
  return hand;
}

export function toStrokes(value: unknown): Stroke[] {
  if (!Array.isArray(value)) return [];
  return (value as (Partial<Stroke> | null)[]).flatMap((raw) => {
    const { page, ink, d, press, w } = raw ?? {};
    const known = ink && (Object.hasOwn(INKS, ink) || isMarker(ink));
    const ok = Number.isInteger(page) && known && d && PATH.test(d);
    const wide = typeof w === "number" && w > 0 && w <= 20 ? { w } : {};
    return ok ? [{ page, ink, d, ...wide, ...(isPress(press) ? { press } : {}) } as Stroke] : [];
  });
}

/** The page with the pen lines on it, as one SVG file. */
export function withStrokes(svg: string, strokes: Stroke[]): string {
  const lines = strokes.map(strokeSvg).join("");
  return svg.replace(/<\/svg>$/, `<g>${lines}</g></svg>`);
}

export async function toImage(
  svg: string,
  { width, height }: typeof PAGE,
  type: string,
): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [width * 2, height * 2];
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("canvas is empty"));
        },
        type,
        0.92,
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const toPng = (svg: string, size = PAGE) => toImage(svg, size, "image/png");

/** Pages of one size in one PDF. */
export async function toPdf(svgs: string | string[], size = PAGE): Promise<Blob> {
  const jpegs: Uint8Array<ArrayBuffer>[] = [];
  // one after another: a canvas per page at once is too much memory for a phone
  for (const svg of [svgs].flat()) {
    jpegs.push(new Uint8Array(await (await toImage(svg, size, "image/jpeg")).arrayBuffer()));
  }
  return pdfOf(jpegs, size);
}

/** Each JPEG was drawn at twice `size`; a page is `size` in CSS pixels at 96 dpi. */
export function pdfOf(jpegs: Uint8Array<ArrayBuffer>[], { width, height }: typeof PAGE): Blob {
  const [w, h] = [width * 0.75, height * 0.75];
  const draw = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
  const kids = jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  // objects 1 and 2 are the catalog and the page list, then three for every page
  const objects: (string | Uint8Array<ArrayBuffer>)[][] = [
    ["<</Type/Catalog/Pages 2 0 R>>"],
    [`<</Type/Pages/Kids[${kids}]/Count ${jpegs.length}>>`],
    ...jpegs.flatMap((jpeg, i) => [
      [
        `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${4 + i * 3} 0 R>>>>/Contents ${5 + i * 3} 0 R>>`,
      ],
      [
        `<</Type/XObject/Subtype/Image/Width ${width * 2}/Height ${height * 2}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`,
        jpeg,
        "\nendstream",
      ],
      [`<</Length ${draw.length}>>stream\n${draw}\nendstream`],
    ]),
  ];
  const parts: (string | Uint8Array<ArrayBuffer>)[] = ["%PDF-1.4\n"];
  // every string here is ASCII, so its length is its size in bytes
  const size = () => parts.reduce((sum, part) => sum + part.length, 0);
  const offsets = objects.map((body, i) => {
    const at = size();
    parts.push(`${i + 1} 0 obj\n`, ...body, "\nendobj\n");
    return at;
  });
  const xref = size();
  const count = objects.length + 1;
  parts.push(
    `xref\n0 ${count}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")}`,
    `trailer\n<</Size ${count}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`,
  );
  return new Blob(parts, { type: "application/pdf" });
}

export function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 10_000);
}
