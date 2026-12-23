/**
 * Text in, handwriting out: SVG pages where no two neighbours of the same letter look alike.
 * Pure strings and numbers, so the page in the browser and the MCP tool in the Worker share it.
 */
import sriracha from "./hand.json";

/** 1000 units per em, y down, baseline 0. Marks are drawn left of 0, over the letter before. */
export type Glyph = {
  d: string;
  /** how far the pen moves on */
  w: number;
  /** left, top, right, bottom */
  box: number[];
  /** x offset of the marks above a letter with a tall tail */
  up?: number;
  /** stroke width of a recorded letter; without it `d` is a filled outline */
  line?: number;
};
/** Recorded letters, one entry per sample. Letters without samples use the built-in hand. */
export type Hand = Record<string, Glyph[]>;

export const PAPERS = ["lines", "grid", "dots", "blank"] as const;
export const INKS = {
  blue: "#213f99",
  black: "#23262d",
  red: "#b02a24",
  pencil: "#62646b",
} as const;
export type Look = {
  paper: (typeof PAPERS)[number];
  ink: keyof typeof INKS;
  /** letter size in px on an A4 page 794 px wide */
  size: number;
  seed: number;
};
export const LOOK: Look = { paper: "lines", ink: "blue", size: 34, seed: 1 };
export const SIZE = { min: 24, max: 64 };
/** A4 at 96 dpi */
export const PAGE = { width: 794, height: 1123 };

const EDGE = { left: 96, right: 48, bottom: 64 };
const SPACE = 260;
const builtIn: Record<string, Glyph> = sriracha;

const ABOVE = /[\u0E31\u0E34-\u0E37\u0E47\u0E4D\u0E4E]/;
const TONE = /[\u0E48-\u0E4C]/;
const BELOW = /[\u0E38-\u0E3A]/;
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
function bend(d: string, seed: number) {
  const next = random(seed);
  const wave = () => ({ size: 7 + next() * 9, pace: 150 + next() * 130, start: next() * 6.3 });
  const [a, b] = [wave(), wave()];
  const lean = (next() - 0.5) * 0.09;
  const wide = 0.96 + next() * 0.08;
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, sx: string, sy: string) => {
    const [x, y] = [Number(sx), Number(sy)];
    const bx = x * wide - y * lean + a.size * Math.sin(y / a.pace + a.start);
    const by = y + b.size * Math.sin(x / b.pace + b.start);
    return `${Math.round(bx)} ${Math.round(by)}`;
  });
}

type Line = { words: string[]; indent: number; scale: number; rows: number };

const words = new Intl.Segmenter("th", { granularity: "word" });
const clusters = new Intl.Segmenter("th", { granularity: "grapheme" });
const pieces = (by: Intl.Segmenter, text: string) => Array.from(by.segment(text), (s) => s.segment);

/** Writes `text` and returns one SVG document per A4 page. */
export function write(text: string, look: Look, own: Hand = {}) {
  const missing = new Set<string>();
  const pitch = Math.round(look.size * 1.5);
  const samples = (key: string) => own[key] ?? (builtIn[key] && [builtIn[key]]);
  const width = (word: string) => {
    let sum = 0;
    for (const char of word) sum += /\s/.test(char) ? SPACE : (samples(char)?.[0]?.w ?? 0);
    return (sum * look.size) / 1000;
  };

  // 1. break the text into lines
  const lines: Line[] = [];
  for (const raw of text.normalize("NFC").replace(/\r\n?/g, "\n").split("\n")) {
    const heading = /^#{1,6}\s+/.exec(raw);
    const bullet = /^\s*[-*]\s+/.exec(raw);
    const body = (raw.slice((heading ?? bullet)?.[0].length ?? 0) || "").replace(/\t/g, "    ");
    const scale = heading ? 1.45 : 1;
    const indent = bullet ? look.size * 0.8 : 0;
    const room = (PAGE.width - EDGE.left - EDGE.right - indent) / scale;
    const start = (first: string[] = []): Line => ({
      words: first,
      indent,
      scale,
      rows: heading ? 2 : 1,
    });
    let line = start(bullet ? ["•"] : []);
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
  const rowsPerPage = Math.floor((PAGE.height - EDGE.bottom) / pitch) - 1;
  let row = 0;
  let shapes = new Map<string, string>();
  let marks: string[] = [];
  const turn = () => {
    pages.push(page(look, pitch, [...shapes.values()].join(""), marks.join("")));
    [row, shapes, marks] = [0, new Map<string, string>(), []];
  };

  const shape = (key: string, next: () => number) => {
    const set = samples(key);
    if (!set) return;
    const count = Math.max(4, set.length * 2);
    const last = lastVariant.get(key);
    let variant = Math.floor(next() * (last === undefined ? count : count - 1));
    if (last !== undefined && variant >= last) variant++;
    lastVariant.set(key, variant);
    const glyph = set[variant % set.length];
    if (!glyph) return;
    const id = `h${Array.from(key, (c) => c.charCodeAt(0).toString(16)).join("")}v${variant}`;
    if (!shapes.has(id)) {
      const d = bend(glyph.d, hash(`${look.seed} ${key} ${variant}`));
      const pen = glyph.line
        ? ` fill="none" stroke="currentColor" stroke-width="${glyph.line}"`
        : "";
      shapes.set(id, `<path id="${id}" d="${d}"${pen}/>`);
    }
    return { glyph, id };
  };

  for (const line of lines) {
    if (row + line.rows > rowsPerPage) turn();
    row += line.rows;
    const drift = random(hash(`${look.seed} ${line.words.join("")}`));
    const slope = (drift() - 0.5) * 0.008;
    const unit = (look.size * line.scale) / 1000;
    const left = EDGE.left + line.indent + drift() * 5;
    const baseline = (row + 1) * pitch - look.size * 0.06;
    let x = left;

    for (const word of line.words) {
      if (word === "•") x = left - look.size * 0.7;
      // the same word keeps its look while the text around it changes
      const nth = (seen.get(word) ?? 0) + 1;
      seen.set(word, nth);
      const next = random(hash(`${look.seed} ${word} ${nth}`));
      const lift = (next() - 0.5) * 26;
      let base: { glyph: Glyph; end: number; top: number } | undefined;

      // ำ is written as a circle above and า; the tone goes between them
      const chars = Array.from(word.replace(/([\u0E48-\u0E4B]?)\u0E33/g, "\u0E4D$1\u0E32"));
      chars.forEach((char, i) => {
        if (/\s/.test(char)) {
          x += SPACE * unit * (0.85 + next() * 0.4);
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
        let [px, dy, scale] = [x, lift + (next() - 0.5) * 18, 1];
        if (isMark(char)) {
          px = base?.end ?? x;
          dy = lift + (next() - 0.5) * 12;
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
          x += glyph.w * unit * (0.98 + next() * 0.05);
          base = { glyph, end: x, top: 0 };
        }
        const y = baseline + dy * unit + (px - left) * slope;
        const turnBy = ((next() - 0.5) * (isMark(char) ? 5 : 3)).toFixed(1);
        const s = (unit * scale * (0.97 + next() * 0.06)).toFixed(4);
        marks.push(
          `<use href="#${id}" transform="translate(${px.toFixed(1)} ${y.toFixed(1)}) rotate(${turnBy}) scale(${s})"/>`,
        );
      });
      if (word === "•") x = left;
    }
  }
  turn();
  return { pages, missing: [...missing] };
}

function page(look: Look, pitch: number, defs: string, marks: string) {
  const { width, height } = PAGE;
  const rows = Array.from({ length: Math.floor(height / pitch) - 1 }, (_, i) => (i + 2) * pitch);
  const half = pitch / 2;
  const paper = {
    blank: "",
    lines:
      `<path d="${rows.map((y) => `M0 ${y}H${width}`).join("")}" stroke="#bccfe6"/>` +
      `<path d="M${EDGE.left - 16} 0V${height}" stroke="#eba9a4"/>`,
    grid:
      `<pattern id="grid${pitch}" width="${half}" height="${half}" patternUnits="userSpaceOnUse"><path d="M0 0H${half}M0 0V${half}" stroke="#cbdaec" fill="none"/></pattern>` +
      `<rect width="${width}" height="${height}" fill="url(#grid${pitch})"/>`,
    dots:
      `<pattern id="dots${pitch}" width="${half}" height="${half}" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2" fill="#b3c0d1"/></pattern>` +
      `<rect width="${width}" height="${height}" fill="url(#dots${pitch})"/>`,
  }[look.paper];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="#fffefa"/>${paper}<defs>${defs}</defs>` +
    `<g color="${INKS[look.ink]}" fill="currentColor" stroke-linecap="round" stroke-linejoin="round">${marks}</g></svg>`
  );
}
