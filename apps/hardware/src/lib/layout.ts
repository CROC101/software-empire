import type { Build } from "./build";

/** Where parts sit, in millimetres. x: back to front of the case, y: up from the desk, z: towards the glass side. */
export interface Layout {
  d: number;
  w: number;
  h: number;
  /** face of the metal wall the board is screwed to */
  tray: number;
  board: { left: number; top: number; w: number; h: number; z: number };
  cpu: [x: number, y: number];
  psu: "below" | "behind" | "front" | "small";
  /** the card stands behind the board in cases too thin for a slot */
  sandwich: boolean;
  radiator: "top" | "front" | null;
  fans: { at: [number, number, number]; axis: "x" | "y"; size: number }[];
}

/** height, width */
const BOARDS: Record<string, [number, number]> = {
  ATX: [305, 244],
  "Micro ATX": [244, 244],
  "Mini-ITX": [170, 170],
  "Thin Mini-ITX": [170, 170],
  "Mini DTX": [203, 170],
  "Flex ATX": [229, 191],
  EATX: [305, 330],
  "SSI EEB": [305, 330],
  "SSI CEB": [305, 267],
  "XL ATX": [345, 262],
  HPTX: [345, 381],
};
export const FAN_DEPTH = 25;
export const RADIATOR_DEPTH = 27;

// shortcut: one arrangement per case shape because the lists give sizes only, replace when a source has mounting points
export function layout(build: Build): Layout {
  const { d, w, h } = { d: build.case?.d ?? 450, w: build.case?.w ?? 225, h: build.case?.h ?? 465 };
  const [bh, bw] = BOARDS[build.board?.ff ?? "ATX"] ?? [305, 244];
  const sandwich = w < 170;
  const psu = sandwich ? "small" : w >= 270 ? "behind" : h - bh >= 120 ? "below" : "front";
  const tray = sandwich ? -2 : psu === "behind" ? -w / 2 + 100 : -w / 2 + 24;
  const floor = psu === "below" ? 112 : 14;
  const free = Math.max(0, h - 12 - floor - bh);
  const left = -d / 2 + 14;
  const top = floor + free * 0.35 + bh;
  const size = build.fan?.size ?? 120;

  const rad = build.cooler?.water ? (build.cooler.rad ?? 240) : null;
  const radiator = !rad ? null : rad + 30 <= d - 20 ? "top" : "front";

  const lane = Math.min(tray + 60 + size / 2, w / 2 - size / 2 - 6);
  const fans: Layout["fans"] = [];
  if (radiator !== "front" && psu !== "front" && !sandwich)
    for (let y = h - 22 - size / 2; y - size / 2 > 16; y -= size + 1)
      fans.push({ at: [d / 2 - 22, y, 0], axis: "x", size });
  if (!sandwich) fans.push({ at: [-d / 2 + 17, top - size / 2 + 4, lane], axis: "x", size });
  if (radiator !== "top" && !sandwich)
    for (let x = -d / 2 + 30 + size / 2; x + size / 2 < d / 2 - 40; x += size + 1)
      fans.push({ at: [x, h - 20, lane], axis: "y", size });

  return {
    d,
    w,
    h,
    tray,
    board: { left, top, w: bw, h: bh, z: tray + 8 },
    cpu: [left + 92, top - 76],
    psu,
    sandwich,
    radiator,
    fans,
  };
}
