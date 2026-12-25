/**
 * Text in, handwriting out: SVG pages where no two neighbours of the same letter look alike.
 * Pure strings and numbers, so the page in the browser and the MCP tool in the Worker share it.
 */
import sriracha from "./hand.json";
import { nib } from "./nib";

/** 1000 units per em, y down, baseline 0. Marks are drawn left of 0, over the letter before. */
export type Glyph = {
  d: string;
  /** how far the pen moves on */
  w: number;
  /** left, top, right, bottom */
  box: number[];
  /** x offset of the marks above a letter with a tall tail */
  up?: number;
  /** pen width: `d` is the line the pen took. Without it `d` is a filled outline */
  line?: number;
  /** what a real pen reported along the line, 0..1 */
  press?: number[];
};
/** Recorded letters, one entry per sample. Letters without samples use the built-in hand. */
export type Hand = Record<string, Glyph[]>;

export const PAPERS = [
  "lines",
  "grid",
  "dots",
  "blank",
  "ruled",
  "cream",
  "cornell",
  "todo",
  "french",
  "graph",
  "iso",
  "practice",
  "music",
  "kraft",
  "pink",
  "sky",
  "photo",
] as const;
const TINTS: Partial<Record<(typeof PAPERS)[number], string>> = {
  cream: "#f8f0da",
  kraft: "#dcc199",
  pink: "#ffeef3",
  sky: "#eaf5ff",
};
/** The person's own picture behind a "photo" page. `photo` is a data URL from toPhoto. */
export const withPaper = (svg: string, photo: string, solid: number) =>
  photo
    ? svg.replace(
        "<defs>",
        `<image href="${photo}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" opacity="${solid / 100}"/><defs>`,
      )
    : svg;
export const INKS = {
  blue: "#213f99",
  black: "#23262d",
  red: "#b02a24",
  pencil: "#62646b",
} as const;
/** Felt pens for the words between == and == */
export const MARKERS = { yellow: "#ffe35c", green: "#b5eca0", pink: "#ffc2d6" } as const;
export const ALIGNS = ["left", "center", "right"] as const;
/** How much the hand wanders. Percent, except `slant`, which is degrees to the right. */
export const VARY = {
  shape: { min: 0, max: 100, usual: 45 },
  sizes: { min: 0, max: 50, usual: 10 },
  slant: { min: -25, max: 25, usual: 0 },
  gap: { min: 0, max: 50, usual: 12 },
  space: { min: 0, max: 100, usual: 40 },
  line: { min: 0, max: 100, usual: 45 },
  press: { min: 0, max: 100, usual: 35 },
} as const;
export type Vary = Record<keyof typeof VARY, number>;
export const VARY_KEYS = Object.keys(VARY) as (keyof Vary)[];
/** hands the crocodile makes up itself; "off" leaves the recorded or built-in letters */
export const CROC = [
  "off",
  "mixed",
  "neat",
  "quick",
  "round",
  "square",
  "bold",
  "light",
  "leaning",
] as const;

export type Look = Vary & {
  croc: (typeof CROC)[number];
  paper: (typeof PAPERS)[number];
  ink: keyof typeof INKS;
  /** letter size in px on an A4 page 794 px wide */
  size: number;
  seed: number;
  marker: keyof typeof MARKERS;
  align: (typeof ALIGNS)[number];
  /** from one line to the next, in percent of the letter size */
  leading: number;
  /** size of the English letters, in percent of the Thai ones */
  latin: number;
  /** shows the fibres of the paper and the broken edge of the ink */
  grain: boolean;
  /** the paper turned on its side */
  landscape: boolean;
  /** which paper size the pages are */
  stock: keyof typeof STOCKS;
  /** extra space between letters, in percent of their width */
  track?: number;
};
/** One number for every way the hand wanders. */
export const vary = (pick: (key: keyof Vary) => number) =>
  Object.fromEntries(VARY_KEYS.map((key) => [key, pick(key)])) as Vary;
export const LOOK: Look = {
  paper: "lines",
  ink: "black",
  size: 32,
  seed: 1,
  marker: "yellow",
  align: "left",
  leading: 150,
  latin: 100,
  grain: false,
  landscape: false,
  stock: "a4",
  croc: "off",
  ...vary((key) => VARY[key].usual),
};
export const SIZE = { min: 12, max: 160 };
export const LEADING = { min: 120, max: 220 };
export const LATIN = { min: 70, max: 130 };
/** Paper sizes, width by height in millimetres, standing up. */
export const STOCKS = {
  a4: [210, 297],
  a3: [297, 420],
  a5: [148, 210],
  a6: [105, 148],
  b5: [176, 250],
  letter: [215.9, 279.4],
  legal: [215.9, 355.6],
  square: [210, 210],
} as const;
type Paged = { landscape: boolean; stock: keyof typeof STOCKS };
export const millimetres = ({ landscape, stock }: Paged) => {
  const [width, height] = STOCKS[stock];
  return landscape ? { width: height, height: width } : { width, height };
};
/** A4 at 96 dpi */
export const PAGE = { width: 794, height: 1123 };
/** The same paper in CSS pixels, 96 to the inch. */
export const pageOf = (look: Paged) => {
  const { width, height } = millimetres(look);
  return { width: Math.round((width * 96) / 25.4), height: Math.round((height * 96) / 25.4) };
};

/** Something to write on. A bare sheet has no paper of its own, so it can lie on a picture. */
export type Sheet = {
  width: number;
  height: number;
  left: number;
  right: number;
  bottom: number;
  bare?: boolean;
  /** rows the first page takes, when what is written starts part way down it */
  first?: number;
};
/** Margins of an A4 page, narrowing on smaller paper. */
export const a4 = (look: Look): Sheet => {
  const { width, height } = pageOf(look);
  return {
    width,
    height,
    left: Math.min(96, Math.round(width * 0.121)),
    right: Math.min(48, Math.round(width * 0.0605)),
    bottom: Math.min(64, Math.round(height * 0.057)),
  };
};
const SPACE = 260;
/** Shapes per letter. Each use is also moved, turned and scaled, so a repeat does not show. */
const SHAPES = 12;
const builtIn: Record<string, Glyph> = sriracha;

const ABOVE = /[\u0E31\u0E34-\u0E37\u0E47\u0E4D\u0E4E]/;
const TONE = /[\u0E48-\u0E4C]/;
const BELOW = /[\u0E38-\u0E3A]/;
const ENGLISH = /[A-Za-z]/;
/** == turns into these two while the text is broken into words */
const [OPEN, CLOSE] = ["\uE000", "\uE001"];
const MARK = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;

/** Every letter the built-in hand can write, in recording order. */
export const LETTERS = Object.keys(builtIn).filter((key) => key.length === 1);
export const isMark = (char: string) => MARK.test(char);
export const builtInGlyph = (char: string) => builtIn[char];

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** mulberry32: small, fast and the same on every machine */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bends the whole outline a little, the way a hand never repeats a letter. */
function bend(d: string, seed: number, much: number) {
  const next = random(seed);
  const wave = () => ({
    size: (10 + next() * 12) * much,
    pace: 150 + next() * 130,
    start: next() * 6.3,
  });
  const [a, b] = [wave(), wave()];
  const lean = (next() - 0.5) * 0.14 * much;
  const wide = 1 + (next() - 0.5) * 0.13 * much;
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, sx: string, sy: string) => {
    const [x, y] = [Number(sx), Number(sy)];
    const bx = x * wide - y * lean + a.size * Math.sin(y / a.pace + a.start);
    const by = y + b.size * Math.sin(x / b.pace + b.start);
    return `${Math.round(bx)} ${Math.round(by)}`;
  });
}

/** where a typed line landed, in rows from the top of its page */
export type Spot = { page: number; source: number; row: number; rows: number };

type Line = {
  source: number;
  words: string[];
  indent: number;
  scale: number;
  rows: number;
  /** how far left of the text the list mark, the first word, is written */
  hang?: number;
};

const words = new Intl.Segmenter("th", { granularity: "word" });
const clusters = new Intl.Segmenter("th", { granularity: "grapheme" });
const pieces = (by: Intl.Segmenter, text: string) => Array.from(by.segment(text), (s) => s.segment);

/** Writes `text` and returns one SVG document per page, and how many rows the last page has. */
export function write(text: string, look: Look, own: Hand = {}, sheet: Sheet = a4(look)) {
  const missing = new Set<string>();
  const pitch = Math.round((look.size * look.leading) / 100);
  const wander = look.line / VARY.line.usual;
  const tilt = Math.tan((look.slant * Math.PI) / 180);
  const samples = (key: string) => own[key] ?? (builtIn[key] && [builtIn[key]]);
  const fit = (char: string) => (ENGLISH.test(char) ? look.latin / 100 : 1);
  const width = (word: string) => {
    let sum = 0;
    for (const char of word.replaceAll("\u0E33", "\u0E32")) {
      sum += /\s/.test(char) ? SPACE : (samples(char)?.[0]?.w ?? 0) * fit(char);
    }
    return (sum * look.size) / 1000;
  };

  // 1. break the text into lines
  const lines: Line[] = [];
  for (const [source, raw] of text
    .normalize("NFC")
    .replace(/[\uE000\uE001]/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .entries()) {
    const heading = /^#{1,6}\s+/.exec(raw);
    const bullet = /^\s*[-*]\s+/.exec(raw);
    const number = /^\s*(\d{1,3}\.)\s+/.exec(raw);
    const mark = bullet ? "•" : number?.[1];
    const body = raw
      .slice((heading ?? bullet ?? number)?.[0].length ?? 0)
      .replace(/\t/g, "    ")
      .replace(/==(?=\S)(.+?)==/g, `${OPEN}$1${CLOSE}`);
    const scale = heading ? 1.45 : 1;
    const hang = number?.[1] ? width(number[1]) + look.size * 0.3 : look.size * 0.7;
    const indent = mark ? Math.max(look.size * 0.8, hang + look.size * 0.1) : 0;
    const room = (sheet.width - sheet.left - sheet.right - indent) / scale;
    const start = (first: string[] = []): Line => ({
      source,
      words: first,
      indent,
      scale,
      rows: heading ? 2 : 1,
    });
    let line: Line = mark ? { ...start([mark]), hang } : start();
    let used = 0;
    const put = (word: string) => {
      const w = width(word);
      // a closing mark never starts a line
      if (used + w > room && used > 0 && !/^[)\]}”’"'.,!?:;ๆฯ…]+$/.test(word)) {
        lines.push(line);
        line = start();
        used = 0;
        if (/^\s+$/.test(word)) return;
      }
      line.words.push(word);
      used += w;
    };
    for (const word of pieces(words, body)) {
      if (width(word) > room) pieces(clusters, word).forEach(put);
      else put(word);
    }
    lines.push(line);
  }

  // 2. write the lines on pages
  const pages: string[] = [];
  const lastVariant = new Map<string, number>();
  const seen = new Map<string, number>();
  const rowsPerPage = Math.floor((sheet.height - sheet.bottom) / pitch) - 1;
  let row = 0;
  let shapes = new Map<string, string>();
  let marks: string[] = [];
  let felt: string[] = [];
  let marked = false;
  const spots: Spot[] = [];
  const turn = () => {
    pages.push(
      page(look, sheet, pitch, [...shapes.values()].join(""), felt.join(""), marks.join("")),
    );
    [row, shapes, marks, felt] = [0, new Map<string, string>(), [], []];
  };

  const shape = (key: string, next: () => number) => {
    const set = samples(key);
    if (!set) return;
    const count = Math.max(SHAPES, set.length * 2);
    const last = lastVariant.get(key);
    let variant = Math.floor(next() * (last === undefined ? count : count - 1));
    if (last !== undefined && variant >= last) variant++;
    lastVariant.set(key, variant);
    const glyph = set[variant % set.length];
    if (!glyph) return;
    const id = `h${Array.from(key, (c) => c.charCodeAt(0).toString(16)).join("")}v${variant}`;
    if (!shapes.has(id)) {
      const seed = hash(`${look.seed} ${key} ${variant}`);
      const bent = bend(glyph.d, seed, look.shape / VARY.shape.usual);
      const d = glyph.line ? nib(bent, glyph.line, seed, glyph.press) : bent;
      shapes.set(id, `<path id="${id}" d="${d}"/>`);
    }
    return { glyph, id };
  };

  for (const line of lines) {
    if (row + line.rows > (pages.length ? rowsPerPage : (sheet.first ?? rowsPerPage))) turn();
    if (line.words.join("").trim()) {
      const last = spots.at(-1);
      if (last?.source === line.source && last.page === pages.length) last.rows += line.rows;
      else spots.push({ page: pages.length, source: line.source, row, rows: line.rows });
    }
    row += line.rows;
    const drift = random(hash(`${look.seed} ${line.words.join("")}`));
    const slope = (drift() - 0.5) * 0.008 * wander;
    const unit = (look.size * line.scale) / 1000;
    const free =
      sheet.width -
      sheet.left -
      sheet.right -
      line.indent -
      width(
        line.words
          .slice(line.hang ? 1 : 0)
          .join("")
          .trimEnd(),
      ) *
        line.scale;
    const left =
      sheet.left +
      line.indent +
      drift() * 5 * wander +
      Math.max(0, free) * { left: 0, center: 0.5, right: 1 }[look.align];
    const baseline = (row + 1) * pitch - look.size * 0.06;
    let x = left;
    let from = left;
    const highlight = () => {
      if (x - from < 1) return;
      const y = (at: number) =>
        (baseline - look.size * line.scale * 0.24 + (at - left) * slope).toFixed(1);
      const middle = (from + x) / 2;
      felt.push(
        `<path d="M${from.toFixed(1)} ${y(from)}Q${middle.toFixed(1)} ${y(middle + 300)} ${x.toFixed(1)} ${y(x)}" stroke-width="${(look.size * line.scale * 0.86).toFixed(1)}"/>`,
      );
    };

    for (const [i, word] of line.words.entries()) {
      if (word === OPEN || word === CLOSE) {
        if (marked) highlight();
        marked = word === OPEN;
        from = x;
        continue;
      }
      const hung = i === 0 && line.hang !== undefined;
      if (hung) x = left - (line.hang ?? 0);
      // the same word keeps its look while the text around it changes
      const nth = (seen.get(word) ?? 0) + 1;
      seen.set(word, nth);
      const next = random(hash(`${look.seed} ${word} ${nth}`));
      const lift = (next() - 0.5) * 34 * wander;
      // the pen stays heavy or light for a whole word and changes a little inside it
      const heavy = next();
      let base: { glyph: Glyph; end: number; top: number } | undefined;

      // ำ is written as a circle above and า; the tone goes between them
      const chars = Array.from(word.replace(/([\u0E48-\u0E4B]?)\u0E33/g, "\u0E4D$1\u0E32"));
      chars.forEach((char, i) => {
        if (/\s/.test(char)) {
          x += SPACE * unit * (1 + ((next() - 0.5) * look.space) / 100);
          base = undefined;
          return;
        }
        // ญ and ฐ lose their foot when a vowel goes below
        const footless = BELOW.test(chars[i + 1] ?? "") && !own[char] && builtIn[`${char}-`];
        const drawn = shape(footless ? `${char}-` : char, next);
        if (!drawn) {
          if (!/[\u200B-\u200D\uFEFF]|\uFE0F/.test(char)) missing.add(char);
          return;
        }
        const { glyph, id } = drawn;
        const [, top = 0, , bottom = 0] = glyph.box;
        let [px, dy, scale] = [x, lift + (next() - 0.5) * 18 * wander, fit(char)];
        if (isMark(char)) {
          px = base?.end ?? x;
          dy = lift + (next() - 0.5) * 12 * wander;
          if (base && BELOW.test(char)) {
            dy += Math.max(0, (base.glyph.box[3] ?? 0) - top + 24);
          } else if (base) {
            px += (base.glyph.up ?? 0) * unit;
            if (TONE.test(char) && base.top < 0) {
              // a tone over a vowel is smaller and sits on top of it
              scale = 0.8;
              dy += base.top - bottom * scale - 12;
            }
            if (ABOVE.test(char)) base.top = top;
          }
          px += (next() - 0.5) * 18 * unit;
        } else {
          x +=
            glyph.w *
            unit *
            scale *
            (1 + (look.track ?? 0) / 100 + ((next() - 0.5) * look.gap) / 100);
          base = { glyph, end: x, top: 0 };
        }
        const y = baseline + dy * unit + (px - left) * slope;
        const turnBy = ((next() - 0.5) * (isMark(char) ? 5 : 3) * wander).toFixed(1);
        const s = (unit * scale * (1 + ((next() - 0.5) * look.sizes) / 100)).toFixed(4);
        // a mark drawn higher leans further over
        px -= dy * unit * tilt;
        const lean = look.slant ? ` skewX(${-look.slant})` : "";
        const press = (heavy * 0.7 + next() * 0.3) * look.press;
        marks.push(
          `<use href="#${id}" transform="translate(${px.toFixed(1)} ${y.toFixed(1)}) rotate(${turnBy}) scale(${s})${lean}" stroke-width="${(press * 0.25).toFixed(0)}"/>`,
        );
      });
      if (hung) x = left;
    }
    if (marked) highlight();
  }
  const rows = row;
  turn();
  // a line split over two pages cannot be lifted as one piece
  const whole = spots.filter((a) => spots.every((b) => a === b || a.source !== b.source));
  return { pages, missing: [...missing], rows, spots: whole };
}

/** Fine noise that bites small holes in the ink and lays fibres on the paper. */
const GRAIN =
  '<filter id="bite"><feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="2"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 0 0 0 3.95"/><feComposite in="SourceGraphic" operator="in"/></filter>' +
  '<filter id="fibre" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.3 0.55" numOctaves="3"/><feColorMatrix values="0 0 0 0 0.45 0 0 0 0 0.36 0 0 0 0 0.24 0.6 0 0 0 -0.23"/></filter>';

function page(look: Look, sheet: Sheet, pitch: number, defs: string, felt: string, marks: string) {
  const { width, height, left, bare } = sheet;
  const rows = Array.from({ length: Math.floor(height / pitch) - 1 }, (_, i) => (i + 2) * pitch);
  const half = pitch / 2;
  const across = (ys: number[], stroke: string, extra = "") =>
    `<path d="${ys.map((y) => `M0 ${y}H${width}`).join("")}" stroke="${stroke}"${extra}/>`;
  const tile = (id: string, w: number, h: number, inner: string, y = 0) =>
    `<pattern id="${id}${pitch}" y="${y}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern>` +
    `<rect width="${width}" height="${height}" fill="url(#${id}${pitch})"/>`;
  const margin = `<path d="M${left - 16} 0V${height}" stroke="#eba9a4"/>`;
  const minor = pitch / 4;
  const paper = {
    blank: "",
    photo: "",
    cornell:
      across(rows, "#c4d3e8") +
      margin +
      across([pitch, height - 4 * pitch], "#8aa4cc", ' stroke-width="2"'),
    todo:
      across(rows, "#c4d3e8") +
      rows
        .map(
          (y) =>
            `<rect x="${left - 40}" y="${y - 18}" width="14" height="14" rx="3" fill="none" stroke="#8aa4cc"/>`,
        )
        .join(""),
    french:
      tile(
        "french",
        pitch,
        pitch,
        `<path d="M0 ${minor}H${pitch}M0 ${minor * 2}H${pitch}M0 ${minor * 3}H${pitch}" stroke="#dbe3f4"/><path d="M0 0H${pitch}M0 0V${pitch}" stroke="#aabbe0" fill="none"/>`,
      ) + margin,
    graph:
      tile(
        "fine",
        pitch / 8,
        pitch / 8,
        `<path d="M0 0H${pitch / 8}M0 0V${pitch / 8}" stroke="#e3efe4" fill="none"/>`,
      ) +
      tile(
        "bold",
        pitch,
        pitch,
        `<path d="M0 0H${pitch}M0 0V${pitch}" stroke="#a9ccae" fill="none"/>`,
      ),
    iso: tile(
      "iso",
      half,
      half * 1.732,
      [
        [0, 0],
        [half, 0],
        [half / 2, half * 0.866],
        [0, half * 1.732],
        [half, half * 1.732],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#b3c0d1"/>`)
        .join(""),
    ),
    // the square with a cross that Chinese and Japanese children copy characters into
    practice: tile(
      "practice",
      pitch,
      pitch,
      `<rect width="${pitch}" height="${pitch}" fill="none" stroke="#e2938c"/>` +
        `<path d="M0 ${half}H${pitch}M${half} 0V${pitch}M0 0L${pitch} ${pitch}M${pitch} 0L0 ${pitch}" stroke="#f0c4c0" stroke-dasharray="4 4"/>`,
      Math.round(look.size * 0.2),
    ),
    music: across(
      rows.flatMap((y) => [0, 1, 2, 3, 4].map((n) => y - n * (pitch / 7))),
      "#9aa0ab",
    ),
    kraft: across(rows, "#b59a72"),
    pink: across(rows, "#f2c3d0"),
    sky: across(rows, "#bcdaf2"),
    lines:
      `<path d="${rows.map((y) => `M0 ${y}H${width}`).join("")}" stroke="#bccfe6"/>` +
      `<path d="M${left - 16} 0V${height}" stroke="#eba9a4"/>`,
    grid:
      `<pattern id="grid${pitch}" width="${half}" height="${half}" patternUnits="userSpaceOnUse"><path d="M0 0H${half}M0 0V${half}" stroke="#cbdaec" fill="none"/></pattern>` +
      `<rect width="${width}" height="${height}" fill="url(#grid${pitch})"/>`,
    dots:
      `<pattern id="dots${pitch}" width="${half}" height="${half}" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2" fill="#b3c0d1"/></pattern>` +
      `<rect width="${width}" height="${height}" fill="url(#dots${pitch})"/>`,
    // Thai handwriting guides: the writing line, and dashes at the head of a letter
    ruled:
      `<path d="${rows.map((y) => `M0 ${y}H${width}`).join("")}" stroke="#a9bfe0"/>` +
      `<path d="${rows.map((y) => `M0 ${y - Math.round(look.size * 0.55)}H${width}`).join("")}" stroke="#c9d6ea" stroke-dasharray="6 5"/>` +
      `<path d="M${left - 16} 0V${height}" stroke="#eba9a4"/>`,
    cream: `<path d="${rows.map((y) => `M0 ${y}H${width}`).join("")}" stroke="#d9cca8"/>`,
  }[look.paper];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    (bare
      ? ""
      : `<rect width="${width}" height="${height}" fill="${TINTS[look.paper] ?? "#fffefa"}"/>${paper}`) +
    `<defs>${look.grain ? GRAIN : ""}${defs}</defs>` +
    (look.grain && !bare
      ? `<rect width="${width}" height="${height}" filter="url(#fibre)"/>`
      : "") +
    (felt && `<g fill="none" stroke="${MARKERS[look.marker]}" stroke-opacity="0.8">${felt}</g>`) +
    `<g${look.grain ? ' filter="url(#bite)"' : ""} color="${INKS[look.ink]}" fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${marks}</g></svg>`
  );
}
