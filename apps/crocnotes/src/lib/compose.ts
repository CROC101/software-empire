/** A page with its text boxes written on it. */
import { BOX_WIDTH, MAX_BOX_TEXT, type Box } from "./doc";
import { pageOf, a4, write, type Spot, type Hand, type Look } from "./ink";

export function withBoxes(svg: string, boxes: Box[], look: Look, hand?: Hand): string {
  const pitch = Math.round((look.size * look.leading) / 100);
  const { height } = pageOf(look);
  const layers = boxes.map(({ x, y, text, w = BOX_WIDTH }) => {
    const sheet = { width: w, height, left: 4, right: 4, bottom: 0, bare: true };
    // the first line of a sheet is written two lines down; bring it up to where the box is
    return (write(text, look, hand, sheet).pages[0] ?? "").replace(
      "<svg",
      `<svg x="${x}" y="${y - Math.round(pitch * 1.2)}"`,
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
