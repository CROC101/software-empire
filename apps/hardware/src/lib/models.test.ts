import { Box3, type Object3D } from "three";
import { expect, test } from "vitest";
import { SLOTS, type Build } from "./build";
import { createKit } from "./kit";
import { layout } from "./layout";
import { draw, gpuLook } from "./models";
import starters from "./starters.json";

test("every part of every starter is drawn and stays inside its case", () => {
  const kit = createKit();
  for (const { name, build } of starters) {
    const b = build as unknown as Build;
    const L = layout(b);
    for (const { slot } of SLOTS) {
      const group = draw(slot, b, L, kit);
      expect(Boolean(group), `${name} ${slot}`).toBe(Boolean(b[slot]));
      if (!group || slot === "case") continue;
      const { min, max } = new Box3().setFromObject(group);
      const spill = [
        -L.d / 2 - min.x,
        max.x - L.d / 2,
        -min.y,
        max.y - L.h,
        -L.w / 2 - min.z,
        max.z - L.w / 2,
      ];
      expect(
        Math.max(...spill),
        `${name} ${slot} ${spill.map(Math.round).join()}`,
      ).toBeLessThanOrEqual(3);
    }
  }
  kit.dispose();
});

test("the card is drawn at the length the list gives", () => {
  const kit = createKit();
  const b = { gpu: { ...(starters[0]?.build as unknown as Required<Build>).gpu, len: 304 } };
  const { min, max } = new Box3().setFromObject(draw("gpu", b, layout(b), kit) as Object3D);
  expect(max.x - min.x).toBeGreaterThan(300);
  expect(max.x - min.x).toBeLessThan(308);
});

test("the card's cooler is read from its name, else from its length", () => {
  expect(gpuLook("ASUS Dual RTX 4070", 300).fans).toBe(2);
  expect(gpuLook("MSI Gaming Trio", 200).fans).toBe(3);
  expect(gpuLook("Some Turbo card", 300)).toMatchObject({ blower: true, fans: 1 });
  expect(gpuLook("Plain card", 160)).toEqual({ blower: false, fans: 1, lit: false });
});
