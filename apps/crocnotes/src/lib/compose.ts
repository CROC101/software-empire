/** A page with its text boxes written on it. */
import { BOX_WIDTH, MAX_BOX_TEXT, type Box } from "./doc";
import { pageOf, a4, write, type Spot, type Hand, type Look } from "./ink";

/** A box written out, one SVG for each page it runs over. */
export function boxSheets(box: Box, look: Look, hand?: Hand): string[] {
  const pitch = Math.round((look.size * look.leading) / 100);
  const { height } = pageOf(look);
  const { y, text, w = BOX_WIDTH } = box;
  // the first line of a sheet is written two lines down
  const first = Math.max(0, Math.floor((height - y + Math.round(pitch * 1.2)) / pitch) - 1);
  const sheet = { width: w, height, left: 4, right: 4, bottom: 0, bare: true, first };
  return write(text, look, hand, sheet).pages;
}

/** Writes the boxes onto one page, with what has run over from boxes on earlier pages. */
export function withBoxes(svg: string, boxes: Box[], look: Look, hand?: Hand, page = 0): string {
  const pitch = Math.round((look.size * look.leading) / 100);
  const layers = boxes
    .filter((box) => box.page <= page)
    .map((box) => {
      const over = page - box.page;
      // carried over text starts at the top of its page
      const top = over ? 0 : box.y - Math.round(pitch * 1.2);
      return (boxSheets(box, look, hand)[over] ?? "").replace(
        "<svg",
        `<svg x="${box.x}" y="${top}"`,
      );
    });
  return svg.replace(/<\/svg>$/, () => `${layers.join("")}</svg>`);
}

/** Takes one typed line out into a box where it stood; the lines around it stay put. */
export function liftLine(text: string, spot: Spot, look: Look, id: string) {
  const lines = text.split(/\r\n?|\n/);
  const line = lines[spot.source];
  if (!line || line.length > MAX_BOX_TEXT) return;
  lines.splice(spot.source, 1, ...Array<string>(spot.rows).fill(""));
  const { width, left, right } = a4(look);
  const pitch = Math.round((look.size * look.leading) / 100);
  const box: Box = {
    id,
    page: spot.page,
    x: left - 4,
    y: Math.round((spot.row + 1.2) * pitch),
    w: width - left - right + 8,
    text: line,
  };
  return { text: lines.join("\n"), box };
}
