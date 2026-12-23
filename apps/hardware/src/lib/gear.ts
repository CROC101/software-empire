import * as THREE from "three";
import type { Chair, Desk, Headphones, Kind, Keyboard, Mic, Mouse, Mousepad, Part } from "./data";
import type { Kit, V3 } from "./kit";

// Sizes and features come from the list where it has them; the rest is a standard shape.
const COLORS: Record<string, string> = {
  black: "#1d1f23",
  white: "#e9ebee",
  grey: "#8b9097",
  gray: "#8b9097",
  pink: "#e3a9bd",
  blue: "#3b5f94",
  red: "#9d2f33",
  green: "#4d6b57",
};
const tone = (p: Part) => {
  const color = (p as { color?: string | null }).color?.toLowerCase().split(/\W+/)[0];
  return COLORS[color ?? ""] ?? "#26282d";
};

type Draw = (part: Part, kit: Kit, g: THREE.Group, color: string) => void;

const GEAR: Partial<Record<Kind, Draw>> = {
  keyboard(part, kit, g, color) {
    const { size } = part as Keyboard;
    const cols = /60|65/.test(size ?? "") ? 15 : /75|80|TKL/i.test(size ?? "") ? 17 : 21;
    const w = cols * 19 + 14;
    kit.box(g, [w, 24, 134], [0, 12, 0], kit.mat(color, 0.35, 0.5), 5);
    kit.rows(
      g,
      [16, 9, 16],
      Array.from({ length: cols * 6 }, (_, i): V3 => [
        ((i % cols) - (cols - 1) / 2) * 19,
        28,
        (Math.floor(i / cols) - 2.5) * 19,
      ]),
      kit.mat("#3a3d44", 0, 0.55),
    );
  },
  mouse(part, kit, g, color) {
    const { shape } = part as Mouse;
    const shell = kit.keep(
      "mouse shell",
      () => new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    );
    const body = kit.add(g, shell, kit.mat(color, 0.2, 0.45), [0, 0, 0]);
    body.scale.set(33, 38, 62);
    if (shape === "Ergonomic") body.rotation.z = 0.22;
    kit.rod(g, 9, 8, [0, 33, -26], kit.mat("#8b9097", 0.6, 0.4), "x", 24);
  },
  headphones(part, kit, g, color) {
    const { cup, back } = part as Headphones;
    const skin = kit.mat(color, 0.3, 0.45);
    if (cup === "Earbuds" || cup === "In-Ear") {
      kit.box(g, [62, 26, 46], [0, 13, 0], skin, 12);
      for (const x of [-18, 18]) kit.box(g, [18, 22, 18], [x, 38, 0], skin, 8);
      return;
    }
    const r = cup === "On-Ear" ? 30 : 46;
    const band = kit.keep("headphone band", () => new THREE.TorusGeometry(88, 7, 10, 40, Math.PI));
    kit.add(g, band, skin, [0, r * 2 - 10, 0]);
    for (const x of [-88, 88]) {
      kit.rod(g, r, 34, [x, r, 0], skin, "x", 32);
      kit.rod(g, r - 9, 40, [x, r, 0], kit.mat("#15161a", 0, 0.9), "x", 32);
      if (back === "Open-Back") kit.ring(g, r - 14, 2, [x, r, 0], skin).rotation.y = Math.PI / 2;
    }
  },
  speaker(_, kit, g, color) {
    for (const x of [-95, 95]) {
      kit.box(g, [120, 210, 140], [x, 105, 0], kit.mat(color, 0.1, 0.7), 8);
      for (const [y, r] of [
        [70, 44],
        [160, 18],
      ] as const) {
        kit.ring(g, r, 4, [x, y, 71], kit.mat("#8b9097", 0.7, 0.35));
        kit.rod(g, r - 3, 3, [x, y, 70], kit.mat("#101114", 0, 0.8), "z", 32);
      }
    }
  },
  webcam(part, kit, g, color) {
    const skin = kit.mat(color, 0.3, 0.45);
    kit.box(g, [96, 34, 34], [0, 52, 0], skin, 14);
    kit.rod(g, 14, 6, [0, 52, 19], kit.mat("#8b9097", 0.8, 0.25), "z", 32);
    kit.rod(g, 9, 8, [0, 52, 19], kit.mat("#0a1830", 0.6, 0.15), "z", 32);
    kit.box(g, [14, 34, 10], [0, 24, -6], skin, 3);
    kit.box(g, [56, 8, 40], [0, 4, 0], skin, 3);
    const { res } = part as { res?: string | null };
    if (res) kit.print(g, res, [26, 8], [30, 52, 17.6], "#e6e8eb");
  },
  mic(part, kit, g, color) {
    const { features } = part as Mic;
    const skin = kit.mat(color, 0.5, 0.4);
    kit.rod(g, 52, 14, [0, 7, 0], skin, "y", 40);
    kit.rod(g, 9, 90, [0, 58, 0], skin, "y", 16);
    kit.rod(g, 29, 110, [0, 155, 0], skin, "y", 32);
    kit.rod(g, 30, 55, [0, 180, 0], kit.mat("#70747c", 0.8, 0.55), "y", 32);
    if (features?.includes("RGB"))
      kit.ring(g, 31, 3, [0, 148, 0], kit.leds[1]).rotation.x = Math.PI / 2;
  },
  mousepad(part, kit, g, color) {
    const { width, depth, thick } = part as Mousepad;
    const h = thick ?? 4;
    kit.box(g, [width ?? 450, h, depth ?? 400], [0, h / 2, 0], kit.mat(color, 0, 0.95), 1.5);
  },
  desk(part, kit, g) {
    const { width, depth, low, lift } = part as Desk;
    const [w, d, h] = [width ?? 1400, depth ?? 700, low ?? 750];
    kit.box(g, [w, 28, d], [0, h - 14, 0], kit.mat("#8a6b4d", 0, 0.6), 6);
    const steel = kit.mat("#2a2c31", 0.7, 0.45);
    for (const x of [-1, 1]) {
      kit.box(g, [70, h - 28, 50], [x * (w / 2 - 90), (h - 28) / 2, 0], steel, 6);
      if (lift)
        kit.box(
          g,
          [52, h * 0.3, 36],
          [x * (w / 2 - 90), h * 0.82, 0],
          kit.mat("#8b9097", 0.8, 0.3),
          4,
        );
      kit.box(g, [80, 26, d * 0.85], [x * (w / 2 - 90), 13, 0], steel, 6);
    }
  },
  chair(part, kit, g) {
    const { width, arms } = part as Chair;
    const w = width ?? 520;
    const cloth = kit.mat("#2b2e35", 0, 0.9);
    const steel = kit.mat("#1b1d21", 0.6, 0.45);
    kit.box(g, [w, 90, 500], [0, 480, 0], cloth, 35);
    kit.box(g, [w * 0.9, 720, 80], [0, 900, -250], cloth, 38);
    kit.rod(g, 32, 340, [0, 265, 0], steel, "y", 16);
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * Math.PI * 2;
      const leg = kit.box(
        g,
        [320, 36, 55],
        [Math.cos(turn) * 160, 80, -Math.sin(turn) * 160],
        steel,
        12,
      );
      leg.rotation.y = turn;
      kit.rod(g, 32, 40, [Math.cos(turn) * 310, 32, -Math.sin(turn) * 310], steel, "x", 20);
    }
    if (arms !== "None")
      for (const x of [-1, 1]) {
        kit.box(g, [34, 200, 40], [x * (w / 2 + 30), 570, -40], steel, 8);
        kit.box(g, [70, 34, 260], [x * (w / 2 + 30), 685, 0], steel, 12);
      }
  },
};

export function drawGear(kind: Kind, part: Part, kit: Kit): THREE.Group | null {
  const make = GEAR[kind];
  if (!make) return null;
  const g = new THREE.Group();
  make(part, kit, g, tone(part));
  return g;
}
