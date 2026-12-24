/** A page with its text boxes written on it. */
import { BOX_WIDTH, type Box } from "./doc";
import { pageOf, write, type Hand, type Look } from "./ink";

export function withBoxes(svg: string, boxes: Box[], look: Look, hand?: Hand): string {
  const pitch = Math.round((look.size * look.leading) / 100);
  const { height } = pageOf(look);
  const layers = boxes.map(({ x, y, text }) => {
    const sheet = { width: BOX_WIDTH, height, left: 4, right: 4, bottom: 0, bare: true };
    // the first line of a sheet is written two lines down; bring it up to where the box is
    return (write(text, look, hand, sheet).pages[0] ?? "").replace(
      "<svg",
      `<svg x="${x}" y="${y - Math.round(pitch * 1.2)}"`,
    );
  });
  return svg.replace(/<\/svg>$/, () => `${layers.join("")}</svg>`);
}
