/** A font file the person brought (for example a zip from f0nt.com) made into a handwriting set. */
import { builtInGlyph, LETTERS, type Glyph, type Hand } from "./ink";
import type { Point } from "./pen";
import { corners } from "./shape";

const FONT = /\.(ttf|otf|woff2?)$/i;
const MAX_FONT = 15_000_000;

/** The font inside a zip, the plain weight when there are several. null: no font in it. */
export async function unzipFont(bytes: Uint8Array<ArrayBuffer>) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) return null;
  const found: { name: string; method: number; from: number; size: number }[] = [];
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const long = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + long));
    const size = view.getUint32(at + 20, true);
    const local = view.getUint32(at + 42, true);
    const from = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    if (FONT.test(name) && !name.startsWith("__MACOSX") && view.getUint32(at + 24, true) < MAX_FONT)
      found.push({ name, method: view.getUint16(at + 10, true), from, size });
    at += 46 + long + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  const pick = found.find((f) => !/bold|italic|light|thin|heavy/i.test(f.name)) ?? found[0];
  if (!pick) return null;
  const packed = bytes.slice(pick.from, pick.from + pick.size);
  if (pick.method === 0) return packed;
  const open = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(open).arrayBuffer());
}

/** The outlines around the filled cells of a picture, holes turning the other way. */
export function outline(filled: (x: number, y: number) => boolean, w: number, h: number) {
  const next = new Map<number, number[]>();
  const id = (x: number, y: number) => y * (w + 1) + x;
  const edge = (a: number, b: number) => {
    next.set(a, [...(next.get(a) ?? []), b]);
  };
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && filled(x, y);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (!on(x, y - 1)) edge(id(x, y), id(x + 1, y));
      if (!on(x + 1, y)) edge(id(x + 1, y), id(x + 1, y + 1));
      if (!on(x, y + 1)) edge(id(x + 1, y + 1), id(x, y + 1));
      if (!on(x - 1, y)) edge(id(x, y + 1), id(x, y));
    }
  const loops: Point[][] = [];
  for (const start of next.keys()) {
    const loop: Point[] = [];
    let here: number | undefined = start;
    while (here !== undefined && next.get(here)?.length) {
      loop.push([here % (w + 1), Math.floor(here / (w + 1))]);
      here = next.get(here)?.pop();
    }
    if (loop.length > 8) loops.push(corners([...loop, loop[0] as Point], 1));
  }
  return loops;
}

const EM = 240;
const [WIDE, TALL, LEFT, BASE] = [EM * 2.5, EM * 2.2, EM, EM * 1.5];

export async function fontHand(file: File): Promise<Hand> {
  let bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.zip$/i.test(file.name)) {
    const inside = await unzipFont(bytes);
    if (!inside) return {};
    bytes = inside;
  }
  if (bytes.length > MAX_FONT) return {};
  const face = new FontFace("gn-import", bytes);
  document.fonts.add(await face.load());
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [WIDE, TALL];
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return {};
  const draw = (char: string, family: string) => {
    pen.clearRect(0, 0, WIDE, TALL);
    pen.font = `${EM}px ${family}`;
    pen.fillText(char, LEFT, BASE);
    return pen.getImageData(0, 0, WIDE, TALL).data;
  };
  const read = (char: string): Glyph | null => {
    const spare = draw(char, "serif");
    const data = draw(char, '"gn-import", serif');
    // the same picture without the font: the font has no such letter
    if (data.every((v, i) => v === spare[i])) return null;
    const advance = pen.measureText(char).width;
    const loops = outline((x, y) => (data[(y * WIDE + x) * 4 + 3] ?? 0) > 110, WIDE, TALL).map(
      (loop) => loop.map(([x, y]): Point => [(x - LEFT) * (1000 / EM), (y - BASE) * (1000 / EM)]),
    );
    const all = loops.flat();
    if (!all.length) return null;
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    return {
      d: loops
        .map((loop) =>
          loop.map(([x, y], i) => `${i ? "L" : "M"}${Math.round(x)} ${Math.round(y)}`).join(""),
        )
        .join(""),
      w: Math.round(advance * (1000 / EM)),
      box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round),
    };
  };
  const hand: Hand = {};
  try {
    for (const [i, char] of LETTERS.entries()) {
      const glyph = read(char);
      if (glyph && glyph.d.length < 19_000) hand[char] = [glyph];
      // let the page breathe between letters
      if (i % 12 === 11) await new Promise((done) => setTimeout(done));
    }
  } finally {
    document.fonts.delete(face);
  }
  return sized(hand);
}

/** Fonts differ a lot in how big they draw: ก is made as tall as the built-in one. */
function sized(hand: Hand): Hand {
  const key = ["ก", "o", "x"].find((char) => hand[char]);
  const own = key ? -(hand[key]?.[0]?.box[1] ?? 0) : 0;
  const aim = key ? -(builtInGlyph(key)?.box[1] ?? 0) : 0;
  if (own <= 0 || aim <= 0) return hand;
  const k = Math.min(2.5, Math.max(0.5, aim / own));
  const grow = (n: number) => Math.round(n * k);
  return Object.fromEntries(
    Object.entries(hand).map(([char, samples]) => [
      char,
      samples.map((g) => ({
        d: g.d.replace(/-?\d+/g, (n) => String(grow(Number(n)))),
        w: grow(g.w),
        box: g.box.map(grow),
      })),
    ]),
  );
}
