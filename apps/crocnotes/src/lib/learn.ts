/** Practice sheets in any language: the device's own fonts, voice and translator. */

/** Names come from Intl.DisplayNames, so a code is all a language needs here. */
export const CODES = (
  "af am ar az be bg bn bo bs ca cs cy da de dz el en es et eu fa fi fil fr ga gl gu ha he hi hr hu hy " +
  "id ig is it ja jv ka kk km kn ko ku ky la lb lo lt lv mg mi mk ml mn mr ms mt my ne nl no or pa pl " +
  "ps pt ro ru rw sd si sk sl so sq sr su sv sw ta te tg th tk tl tr tt ug uk ur uz vi xh yi yo zh zu"
).split(" ");

export const PAGE = { width: 794, height: 1123 };
const EDGE = 48;
const SIZE = 52;
const ROW = 92;
const RTL = new Set(["ar", "fa", "he", "ps", "sd", "ug", "ur", "yi"]);

/** The device's voices that speak this language: "fi" must not pick up "fil". */
export const voicesFor = <V extends { lang: string }>(voices: V[], code: string) =>
  voices.filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === code);

export const words = (text: string, lang: string) => [
  ...new Set(
    [...new Intl.Segmenter(lang, { granularity: "word" }).segment(text)]
      .filter((part) => part.isWordLike)
      .map((part) => part.segment),
  ),
];

/** Lines no wider than the page. Intl.Segmenter knows where words end, with or without spaces. */
export function wrap(text: string, lang: string, measure: (s: string) => number): string[] {
  const max = PAGE.width - 2 * EDGE;
  const parts = new Intl.Segmenter(lang, { granularity: "word" });
  const letters = new Intl.Segmenter(lang);
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const { segment } of parts.segment(paragraph)) {
      // a word longer than a whole line is cut between letters
      const pieces =
        measure(segment) > max ? [...letters.segment(segment)].map((l) => l.segment) : [segment];
      for (const piece of pieces) {
        if (line && measure(line + piece) > max) {
          lines.push(line.trim());
          line = "";
        }
        line += piece;
      }
    }
    if (line.trim()) lines.push(line.trim());
  }
  return lines;
}

const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** Each line is printed faint to trace over, with an empty ruled row under it to write again. */
export function sheets(lines: string[], lang: string): string[] {
  const rtl = RTL.has(lang);
  const fit = Math.floor((PAGE.height - 2 * EDGE) / (2 * ROW));
  const count = Math.max(1, Math.ceil(lines.length / fit));
  return Array.from({ length: count }, (_, page) => {
    const rows = lines.slice(page * fit, (page + 1) * fit);
    const rules = Array.from(
      { length: fit * 2 },
      (_, n) => `M${EDGE} ${EDGE + (n + 1) * ROW - 20}H${PAGE.width - EDGE}`,
    );
    const trace = rows
      .map(
        (line, n) =>
          `<text x="${rtl ? PAGE.width - EDGE : EDGE}" y="${EDGE + (2 * n + 1) * ROW - 20}" fill="#b9bec8">${escape(line)}</text>`,
      )
      .join("");
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE.width} ${PAGE.height}" width="${PAGE.width}" height="${PAGE.height}">` +
      `<rect width="${PAGE.width}" height="${PAGE.height}" fill="#fffefa"/>` +
      `<path d="${rules.join("")}" stroke="#c4d3e8"/>` +
      `<g font-family="sans-serif" font-size="${SIZE}" xml:lang="${escape(lang)}"${rtl ? ' direction="rtl"' : ""}>${trace}</g></svg>`
    );
  });
}

export function measurer() {
  const context = document.createElement("canvas").getContext("2d");
  if (context) context.font = `${SIZE}px sans-serif`;
  return (s: string) => context?.measureText(s).width ?? s.length * SIZE * 0.6;
}

// Chrome's built-in Translator API, not yet in TypeScript's own types
type Options = { sourceLanguage: string; targetLanguage: string };
declare const Translator: {
  availability(o: Options): Promise<string>;
  create(o: Options): Promise<{ translate(text: string): Promise<string> }>;
};

/** The languages this browser can translate into `target`; null when it has no translator. */
export async function translatable(codes: readonly string[], target: string) {
  if (!("Translator" in globalThis)) return null;
  const found = await Promise.all(
    codes.map(async (sourceLanguage) => {
      const state = await Translator.availability({
        sourceLanguage,
        targetLanguage: target,
      }).catch(() => "unavailable");
      return sourceLanguage === target || state !== "unavailable" ? sourceLanguage : null;
    }),
  );
  return new Set(found);
}

/** null when this browser cannot translate that pair. Call from a click. */
export async function translator(sourceLanguage: string, targetLanguage: string) {
  if (!("Translator" in globalThis)) return null;
  const pair = { sourceLanguage, targetLanguage };
  if ((await Translator.availability(pair)) === "unavailable") return null;
  return Translator.create(pair);
}
