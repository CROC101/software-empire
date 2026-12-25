import { describe, expect, it } from "vitest";
import { drawCard, toCard } from "./card";
import { placed } from "./video";

const card = toCard({});

describe("own card background", () => {
  it("replaces the drawn scene with the picture and lets the paper show it", () => {
    const { svg } = drawCard({ ...card, veil: 40 }, undefined, "data:image/jpeg;base64,AAAA");
    expect(svg).toContain('<image href="data:image/jpeg;base64,AAAA"');
    expect(svg).toContain("slice");
    expect(svg).toContain('fill-opacity="0.4"');
  });
  it("leaves a hole for a video", () => {
    const { svg } = drawCard(card, undefined, "clear");
    expect(svg).not.toContain("<image");
    expect(svg).not.toContain('<rect width="600" height="840"');
  });
  it("drops placement that is out of range", () => {
    expect(toCard({ zoom: 9999, x: -999, fit: "stretch" })).toMatchObject({
      zoom: 100,
      x: 0,
      fit: "cover",
    });
  });
  it("covers or contains a wide video", () => {
    expect(placed(card, 1200, 840)).toEqual({ x: -300, y: 0, w: 1200, h: 840 });
    expect(placed({ ...card, fit: "contain" }, 1200, 840)).toEqual({
      x: 0,
      y: 210,
      w: 600,
      h: 420,
    });
  });
});
