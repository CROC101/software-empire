import { expect, test } from "vitest";
import { boardFor, CARD } from "./board";
import { project } from "./camera";
import { boundsOf, CARD_RATIO } from "./layout";
import { SPREAD_IDS } from "./reading";

test.each(
  SPREAD_IDS.flatMap((id) =>
    (
      [
        [390, 844],
        [820, 1180],
        [1180, 820],
        [1440, 900],
        [1920, 1080],
      ] as const
    ).map(([w, h]) => [id, w, h] as const),
  ),
)("every card of %s can be seen on %i × %i", (id, w, h) => {
  const box = boundsOf(id);
  for (const view of ["deal", "read"] as const) {
    const { pose, spread, bottom, owl, deck } = boardFor(id, view, w, h);
    const at = (x: number, y: number) =>
      project(pose.camera, spread.x + x * CARD, spread.z + y * CARD);
    for (const y of [box.y, box.y + box.h])
      for (const x of [box.x, box.x + box.w]) {
        const p = at(x, y);
        expect(p.x).toBeGreaterThan(0);
        expect(p.x).toBeLessThan(w);
        expect(p.y).toBeGreaterThan(56);
        expect(p.y).toBeLessThan(bottom);
        // and lies on the table, not over its edge
        expect(Math.hypot(spread.x + x * CARD, spread.z + y * CARD)).toBeLessThan(0.98);
      }
    expect(Math.hypot(owl.x, owl.z)).toBeLessThan(0.98);
    // and stays large enough to be a card
    const card = at(box.x + 1, box.y).x - at(box.x, box.y).x;
    // on a wide screen the owl stands beside the spread, and later sits there on the rest
    if (w >= 1024) {
      const stand = project(pose.camera, owl.x, owl.z);
      expect(stand.x + owl.tall * 0.3 * stand.scale).toBeLessThan(w);
      const rest = project(pose.camera, deck.x, deck.z + (CARD * CARD_RATIO) / 2);
      expect(rest.x + CARD * 0.5 * rest.scale).toBeLessThan(w);
    }
    expect(card).toBeGreaterThan(id === "celtic" ? 24 : 40);
  }
});
