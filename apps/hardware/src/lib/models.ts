import * as THREE from "three";
import type { Build, Slot } from "./build";
import type { Case, Ssd } from "./data";
import type { Kit, V3 } from "./kit";
import { FAN_DEPTH, RADIATOR_DEPTH, type Layout } from "./layout";
import { show, title } from "./specs";

const PAINT: Record<string, string> = {
  BLACK: "#1d1f23",
  WHITE: "#e9ebee",
  GREY: "#8b9097",
  PINK: "#e3a9bd",
  GREEN: "#4d6b57",
  BLUE: "#3b5f94",
  RED: "#9d2f33",
  BROWN: "#6d5443",
  GOLD: "#b99a5b",
  ORANGE: "#c8702f",
};
const paint = (color: string | null) => PAINT[color ?? "BLACK"] ?? "#1d1f23";
const ink = (color: string) => (color === "#e9ebee" ? "#2a2d32" : "#e6e8eb");
const upright = (g: THREE.Object3D) => (g.rotation.y = Math.PI / 2);

function drawBoard({ board }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const { left, top, w, h, z } = L.board;
  const white = board?.color === "WHITE";
  const cover = kit.mat(white ? "#dfe2e6" : "#2c2f35", 0.5, 0.42);
  const slotInk = kit.mat(white ? "#c9cdd2" : "#0f1012", 0, 0.5);
  const steel = kit.mat("#b8bcc2", 0.9, 0.3);
  const X = (x: number) => left + x;
  const Y = (y: number) => top - y;
  const pcb = kit.keep(`pcb ${white} ${w} ${h}`, () => {
    const map = kit.picture(`pcb ${white} ${w} ${h}`, 512, 640, (c, cw, ch) => {
      c.fillStyle = white ? "#d5d9dd" : "#15181c";
      c.fillRect(0, 0, cw, ch);
      c.strokeStyle = white ? "#c3c8ce" : "#22272d";
      c.lineWidth = 1.5;
      // traces fan out from the socket, as on a real board
      for (let i = 0; i < 70; i++) {
        const turn = (i / 70) * Math.PI * 2;
        const far = 150 + ((i * 97) % 260);
        const x = cw * 0.38 + Math.cos(turn) * 60;
        const y = ch * 0.25 + Math.sin(turn) * 60;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far);
        c.lineTo(
          x + Math.cos(turn) * far + (i % 2 ? 60 : 0),
          y + Math.sin(turn) * far + (i % 2 ? 0 : 90),
        );
        c.stroke();
      }
    });
    return new THREE.MeshStandardMaterial({
      map,
      color: map ? "#fff" : "#15181c",
      roughness: 0.65,
      metalness: 0.1,
    });
  });
  kit.box(g, [w, h, 1.6], [X(w / 2), Y(h / 2), z], pcb);
  // rear ports and the two power heatsinks around the socket
  kit.box(
    g,
    [34, Math.min(150, h - 14), 40],
    [X(18), Y(Math.min(150, h - 14) / 2 + 5), z + 21],
    cover,
    3,
  );
  kit.box(g, [16, 88, 30], [X(45), Y(74), z + 16], cover, 2);
  kit.box(g, [88, 16, 30], [X(98), Y(13), z + 16], cover, 2);
  kit.rows(
    g,
    [1, 86, 6],
    [0, 1, 2, 3].map((i): V3 => [X(39.5 + i * 3.6), Y(74), z + 33]),
    cover,
  );
  // coils
  kit.rows(
    g,
    [7, 7, 6],
    [
      ...Array.from({ length: 8 }, (_, i): V3 => [X(59), Y(38 + i * 10), z + 4]),
      ...Array.from({ length: 7 }, (_, i): V3 => [X(68 + i * 10), Y(27), z + 4]),
    ],
    kit.mat("#5a5f66", 0.4, 0.6),
  );
  // socket
  const [cx, cy] = L.cpu;
  kit.box(g, [54, 60, 4], [cx, cy, z + 2.6], steel, 1.5);
  kit.box(g, [42, 42, 1], [cx, cy, z + 4.8], kit.mat("#14161a", 0.2, 0.7));
  kit.rod(g, 1.1, 58, [cx + 31, cy, z + 5], steel, "y", 8);
  // memory slots
  const dimms = Math.min(board?.dimms ?? 4, 8);
  for (let i = 0; i < Math.min(dimms, 4); i++)
    kit.box(g, [6.4, 133, 8], [X(ramX(i, dimms)), cy, z + 5], slotInk, 1);
  // main power, SATA, battery
  kit.box(g, [10, 51, 12], [X(w - 7), Y(Math.min(122, h - 34)), z + 7], slotInk, 1);
  const sata = Math.min(board?.sata ?? 0, 8);
  if (h > 200)
    for (let i = 0; i < sata / 2; i++)
      kit.box(g, [12, 15, 14], [X(w - 8), Y(196 + i * 17), z + 8], slotInk, 1);
  if (h > 200) kit.rod(g, 10, 3, [X(56), Y(190), z + 3], steel);
  // expansion slots, 20.32 mm apart
  const count = Math.max(1, Math.floor((h - 160) / 20.32));
  for (let i = 0; i < Math.min(count, 7); i++) {
    if (i % 2 && i !== 3) continue;
    const long = i === 0 || i === 4;
    kit.box(
      g,
      [long ? 89 : 25, 7, 11],
      [X(long ? 96 : 64), Y(163 + i * 20.32), z + 6],
      i === 0 ? steel : slotInk,
      1,
    );
  }
  // chipset
  if (h > 200) {
    kit.box(g, [62, Math.min(62, h - 184), 9], [X(w - 58), Y(h - 40), z + 6], cover, 3);
    const chip = board?.chipset?.replace(/^(AMD|Intel) /, "");
    if (chip)
      kit.print(g, chip, [46, 14], [X(w - 58), Y(h - 40), z + 10.8], white ? "#5c636c" : "#c9ced5");
  }
}

/** Slot centres right of the socket; two sticks go in the second and fourth slot. */
const ramX = (i: number, dimms: number) => 92 + 62 + i * (dimms > 2 ? 9.6 : 10);

function drawRam({ ram, board }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const dimms = board?.dimms ?? 4;
  const sticks = Math.min(ram?.sticks ?? 1, 4);
  const at = sticks <= 2 && dimms > 2 ? [1, 3] : [0, 1, 2, 3];
  const color = paint(ram?.color ?? null);
  const tall = Math.min(ram?.height ?? (ram?.rgb ? 44 : 34), 60);
  for (const i of at.slice(0, sticks)) {
    const x = L.board.left + ramX(i, dimms);
    const z = L.board.z + 8;
    kit.box(g, [1.4, 131, 10], [x, L.cpu[1], z + 3], kit.mat("#1c4a35", 0.1, 0.6));
    kit.box(
      g,
      [6.6, 133, tall - 8],
      [x, L.cpu[1], z + 4 + (tall - 8) / 2],
      kit.mat(color, 0.55, 0.38),
      1,
    );
    kit.rows(
      g,
      [7.2, 2, tall - 16],
      [-52, -44, -36, 36, 44, 52].map((y): V3 => [x, L.cpu[1] + y, z + 3 + (tall - 8) / 2]),
      kit.mat(color, 0.7, 0.3),
    );
    if (ram?.rgb)
      kit.box(g, [5.6, 129, 7], [x, L.cpu[1], z + tall - 2], kit.leds[i % 3] ?? kit.leds[0], 2);
    const side = kit.print(
      g,
      ram?.brand ?? "",
      [60, 10],
      [x + 3.5, L.cpu[1], z + tall / 2],
      ink(color),
    );
    if (side) side.rotation.set(0, Math.PI / 2, Math.PI / 2);
  }
}

function drawCpu({ cpu }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const [x, y] = L.cpu;
  const z = L.board.z + 5;
  kit.box(g, [40, 40, 1.6], [x, y, z + 0.8], kit.mat("#24523c", 0.1, 0.6));
  kit.box(g, [34, 34, 3], [x, y, z + 3], kit.mat("#c3c7cc", 0.95, 0.32), 1.4);
  kit.print(g, cpu?.brand ?? "", [24, 6], [x, y + 7, z + 4.6], "#4a4f56");
  kit.print(
    g,
    cpu?.name.replace(/^(AMD|Intel) /, "") ?? "",
    [30, 5],
    [x, y - 2, z + 4.6],
    "#4a4f56",
  );
}

function drawCooler({ cooler, cpu }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const boxed = !cooler && cpu?.cooler;
  if (!cooler && !boxed) return;
  const [x, y] = L.cpu;
  const z = L.board.z + 9.5;
  const color = paint(cooler?.color ?? null);
  const body = kit.mat(color, 0.35, 0.45);
  const steel = kit.mat("#c3c7cc", 0.95, 0.28);
  const led = /RGB/i.test(cooler?.name ?? "") ? kit.leds[1] : null;

  if (cooler?.water) {
    kit.rod(g, 36, 34, [x, y, z + 17], body, "z", 48);
    kit.rod(g, 31, 2, [x, y, z + 35], kit.mat("#0c0d0f", 0.2, 0.12), "z", 48);
    if (led) kit.ring(g, 33, 1.6, [x, y, z + 34.6], led);
    kit.print(g, cooler.brand, [44, 11], [x, y, z + 36.2], "#e6e8eb");
    const long = cooler.rad ?? 240;
    const size = long % 140 === 0 ? 140 : 120;
    const top = L.radiator === "top";
    const rad = new THREE.Group();
    g.add(rad);
    if (top) {
      const lane = Math.min(L.tray + 60 + size / 2, L.w / 2 - size / 2 - 6);
      rad.position.set(
        Math.min(0, L.d / 2 - 24 - (long + 30) / 2),
        L.h - 12 - RADIATOR_DEPTH / 2,
        lane,
      );
      rad.rotation.x = Math.PI / 2;
    } else {
      rad.position.set(
        L.d / 2 - 24 - RADIATOR_DEPTH / 2,
        Math.max(L.h - 24 - (long + 30) / 2, (long + 30) / 2 + 8),
        0,
      );
      rad.rotation.set(0, -Math.PI / 2, 0);
      rad.rotation.order = "YXZ";
      rad.rotation.z = Math.PI / 2;
    }
    kit.box(rad, [long + 30, size, RADIATOR_DEPTH], [0, 0, 0], body, 2);
    kit.rows(
      rad,
      [0.8, size - 14, RADIATOR_DEPTH + 0.6],
      Array.from({ length: Math.floor(long / 4) }, (_, i): V3 => [i * 4 - long / 2 + 2, 0, 0]),
      kit.mat("#4a4f57", 0.7, 0.4),
    );
    for (let i = 0; i < Math.round(long / size); i++) {
      const fan = kit.fan(rad, size, FAN_DEPTH, color, led);
      fan.position.set(i * size - long / 2 + size / 2, 0, RADIATOR_DEPTH / 2 + FAN_DEPTH / 2 + 0.5);
    }
    // hoses end on the short side of the radiator nearest the front
    const end: V3 = top
      ? [rad.position.x + long / 2 + 6, rad.position.y - 18, rad.position.z]
      : [rad.position.x - 18, rad.position.y + long / 2 + 4, 0];
    const rubber = kit.mat(color === "#e9ebee" ? "#d5d8dc" : "#17181b", 0, 0.75);
    for (const s of [-1, 1])
      kit.cable(
        g,
        [
          [x + 34, y + s * 11, z + 20],
          [x + 74, y + s * 11 + 6, z + 62],
          [(x + 74 + end[0]) / 2 + 20, (y + end[1]) / 2, Math.max(z + 78, end[2]) + s * 4],
          [end[0] + (top ? 14 : -30), end[1] - (top ? 34 : 0), end[2] + s * 15],
          [end[0], end[1], end[2] + s * 15],
        ],
        6,
        rubber,
      );
    return;
  }

  const height = cooler?.height ?? (boxed ? 54 : 150);
  const size = Math.min(cooler?.fan ?? (boxed ? 92 : 120), 140);
  kit.box(g, [42, 42, 12], [x, y, z + 6], steel, 2);
  const fins = kit.mat(color === "#1d1f23" ? "#3d4147" : "#dfe2e6", 0.75, 0.35);
  if (height < 90) {
    const deep = Math.min(15, height * 0.4);
    const stack = Math.max(8, height - deep - 14);
    kit.rows(
      g,
      [0.8, size, stack],
      Array.from({ length: 34 }, (_, i): V3 => [
        x + (i - 16.5) * (size / 35),
        y,
        z + 12 + stack / 2,
      ]),
      fins,
    );
    kit.fan(g, size, deep, color, led).position.set(x, y, z + height - deep / 2);
    return;
  }
  const twin = (cooler?.fans ?? 1) > 1;
  const stacks = twin ? [-40, 34] : [-8];
  const from = 40;
  for (const s of stacks) {
    const n = Math.floor((height - from - 4) / 2.6);
    kit.rows(
      g,
      [46, size, 0.7],
      Array.from({ length: n }, (_, i): V3 => [x + s, y, z + from + i * 2.6]),
      fins,
    );
    kit.box(g, [47, size + 1, 3], [x + s, y, z + height - 2], body, 1);
    for (const p of [-36, -14, 14, 36])
      kit.rod(g, 3, height - 10, [x + s, y + p, z + 8 + (height - 10) / 2], steel, "z", 10);
  }
  for (const p of [-36, -14, 14, 36])
    kit.box(g, [twin ? 86 : 30, 6, 6], [x + (twin ? -3 : -4), y + p * 0.5, z + 9], steel, 2.5);
  const label = kit.print(
    g,
    cooler?.brand ?? "",
    [70, 12],
    [x + (stacks.at(-1) ?? 0), y, z + height - 0.2],
    ink(color),
  );
  if (label) label.rotation.z = Math.PI / 2;
  for (const at of twin ? [-3, 71] : [28]) {
    const fan = kit.fan(g, size, FAN_DEPTH, color, led);
    fan.position.set(x + at, y, z + Math.max(size / 2 + 4, (from + height) / 2 - 4));
    upright(fan);
  }
}

/** What a card's product name says about its cooler; the list has no field for this. */
export function gpuLook(name: string, len: number) {
  const blower = /\b(blower|turbo)\b/i.test(name);
  const two = /\b(dual|twin|2x|2 fan)/i.test(name);
  const three = /\b(triple|trio|3x|3 fan)/i.test(name);
  const bySize = len > 275 ? 3 : len > 175 ? 2 : 1;
  return {
    blower,
    fans: blower ? 1 : three ? 3 : two ? 2 : bySize,
    // the series these makers sell with lighting
    lit: /\b(rgb|strix|aorus|nitro|suprim|trio|vulcan|amp extreme)\b/i.test(name),
  };
}

function drawGpu({ gpu }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const len = gpu?.len ?? 270;
  const thick = (gpu?.slots ?? 2) * 20.32 - 3;
  const tall = 122;
  const color = paint(gpu?.color ?? null);
  const shell = kit.mat(color, 0.35, 0.42);
  const plate = kit.mat(color === "#1d1f23" ? "#2b2e34" : color, 0.7, 0.36);
  const card = new THREE.Group();
  g.add(card);
  // local frame: x along the card, y through its thickness, z away from the board
  if (L.sandwich) {
    card.rotation.x = -Math.PI / 2;
    card.position.set(-L.d / 2 + 4, L.h / 2 + tall / 2, L.tray - 12 - thick);
  } else card.position.set(-L.d / 2 + 4, L.board.top - 163 + 6, L.board.z + 12);

  kit.box(card, [len - 6, 2, tall], [len / 2 + 3, 0, tall / 2], plate, 0.9);
  kit.box(
    card,
    [len - 24, 1.6, tall - 8],
    [len / 2, -5, tall / 2 - 2],
    kit.mat("#0f2a1f", 0.1, 0.6),
  );
  kit.rows(
    card,
    [0.8, thick - 14, tall - 8],
    Array.from({ length: Math.floor((len - 24) / 3.4) }, (_, i): V3 => [
      14 + i * 3.4,
      -6 - (thick - 14) / 2,
      tall / 2,
    ]),
    kit.mat("#a9aeb5", 0.85, 0.35),
  );
  // shroud: two rails and a face with the fans in it
  const face = 9;
  kit.box(card, [len - 6, face, tall + 2], [len / 2 + 3, -thick + face / 2, tall / 2], shell, 3);
  kit.box(card, [len - 6, 15, 5], [len / 2 + 3, -8, tall], shell, 2);
  for (const at of [0.04, 0.36, 0.68, 0.985])
    kit.box(card, [11, thick - 5, 6], [Math.max(10, len * at), -thick / 2, tall - 1], shell, 2);
  const look = gpuLook(gpu?.name ?? "", len);
  const n = look.fans;
  const size = Math.min((len - 26) / Math.max(n, look.blower ? 3 : n) - 3, tall - 14);
  for (let i = 0; i < n; i++) {
    // a blower has one wheel at the far end and a closed shroud
    const cx = look.blower
      ? len - size / 2 - 14
      : len / 2 + 3 + (i - (n - 1) / 2) * ((len - 22) / n);
    const fan = kit.fan(card, size, 9, color, null);
    fan.position.set(cx, -thick - 0.5, tall / 2);
    fan.rotation.x = Math.PI / 2;
    const rim = kit.ring(card, size / 2 - 1, 1.6, [cx, -thick - 4, tall / 2], plate);
    rim.rotation.x = Math.PI / 2;
  }
  if (look.lit)
    kit.box(card, [len * 0.45, 3, 3], [len * 0.68, -thick + 4, tall + 2], kit.leds[1], 1);
  if (gpu?.brand) kit.print(card, gpu.brand, [52, 9], [len * 0.78, -8, tall + 2.7], ink(color));
  const chip = gpu?.chip ?? gpu?.name ?? "";
  kit.print(card, chip, [Math.min(130, len * 0.5), 10], [len * 0.36, -8, tall + 2.7], ink(color));
  const back = kit.print(
    card,
    chip,
    [Math.min(170, len * 0.6), 22],
    [len * 0.5, 1.2, tall / 2],
    ink(color),
  );
  if (back) back.rotation.x = -Math.PI / 2;
  // bracket and contacts
  kit.box(card, [1.4, thick, tall + 4], [-1, -thick / 2, tall / 2], kit.mat("#c3c7cc", 0.95, 0.3));
  kit.box(card, [85, 1.6, 9], [L.board.left + L.d / 2 + 92, -5, -4], kit.mat("#b99a5b", 0.9, 0.35));
  const plugs = gpu?.p16 ? 1 : (gpu?.p8 ?? 0) + (gpu?.p6 ?? 0);
  for (let i = 0; i < plugs; i++)
    kit.box(card, [18, 9, 9], [len * 0.72 + i * 21, -9, tall + 2], kit.mat("#0c0d0f", 0, 0.6), 1);
}

/** The card's power socket in case coordinates, where its cable starts. */
const gpuPlug = ({ gpu }: Build, L: Layout): V3 => [
  -L.d / 2 + 4 + (gpu?.len ?? 270) * 0.72,
  L.board.top - 166,
  L.board.z + 12 + 130,
];

function drawPsu(build: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const { psu, gpu, board } = build;
  const [w, tall] = psu?.ff?.startsWith("SFX")
    ? [125, 63.5]
    : psu?.ff === "TFX"
      ? [85, 65]
      : psu?.ff?.startsWith("Flex")
        ? [81.5, 40.5]
        : [150, 86];
  const len = psu?.len ?? 150;
  const color = paint(psu?.color ?? null);
  const body = new THREE.Group();
  g.add(body);
  // local frame: x along the length, y through the height, z across
  if (L.psu === "below") body.position.set(-L.d / 2 + 4 + len / 2, 14 + tall / 2, 0);
  else if (L.psu === "behind") {
    body.rotation.x = Math.PI / 2;
    body.position.set(-L.d / 2 + 4 + len / 2, 20 + w / 2, L.tray - 5 - tall / 2);
  } else if (L.psu === "front") {
    body.rotation.z = Math.PI / 2;
    body.position.set(L.d / 2 - 22 - tall / 2, L.h - 22 - len / 2, 0);
  } else {
    body.rotation.x = Math.PI / 2;
    body.position.set(L.d / 2 - 12 - len / 2, L.h - 16 - w / 2, L.tray + 4 + tall / 2);
  }
  kit.box(body, [len, tall, w], [0, 0, 0], kit.mat(color, 0.3, 0.6), 2);
  const grille = kit.fan(body, Math.min(w, len) - 14, 6, color, null);
  grille.position.set(0, -tall / 2 - 1, 0);
  grille.rotation.x = Math.PI / 2;
  kit.print(
    body,
    `${psu?.brand ?? ""} ${show(psu?.watt ?? null, "W")}`,
    [len - 24, 20],
    [0, 8, w / 2 + 0.5],
    ink(color),
  );
  if (psu?.eff) kit.print(body, psu.eff, [len - 60, 9], [0, -14, w / 2 + 0.5], ink(color));
  if (psu?.modular === "Full")
    kit.rows(
      body,
      [6, 8, 18],
      [-44, -22, 0, 22, 44].flatMap((z): V3[] => [
        [len / 2, 10, z * (w / 150)],
        [len / 2, -10, z * (w / 150)],
      ]),
      kit.mat("#0c0d0f", 0, 0.6),
    );

  const sleeve = kit.mat(color === "#e9ebee" ? "#e1e4e8" : "#202226", 0, 0.85);
  if (board) {
    const x = L.board.left + L.board.w;
    const y = L.board.top - Math.min(122, L.board.h - 34);
    for (let i = 0; i < 8; i++) {
      const at = y + (i - 3.5) * 5.6;
      kit.cable(
        g,
        [
          [x - 6, at, L.board.z + 13],
          [x + 4, at, L.board.z + 26],
          [x + 22, at, L.board.z + 16],
          [x + 25, at, L.tray - 6],
        ],
        1.9,
        sleeve,
      );
    }
  }
  if (gpu && !L.sandwich) {
    const [x, y, z] = gpuPlug(build, L);
    const down = Math.max(36, y - 150);
    const wires = gpu.p16 ? 6 : Math.min(3, (gpu.p8 ?? 0) + (gpu.p6 ?? 0)) * 4;
    for (let i = 0; i < wires; i++) {
      const at = x + (i - wires / 2) * 3.7 + (gpu.p16 ? 0 : wires * 1.2);
      kit.cable(
        g,
        [
          [at, y, z],
          [at, y - 4, z + 16],
          [at + 6, y - 42, z + 12],
          [at + 14, down, z - 30],
          [at + 16, down - 24, z - 60],
        ],
        1.7,
        sleeve,
      );
    }
  }
}

function drawDisk(
  disk: Ssd | undefined,
  index: number,
  { board }: Build,
  L: Layout,
  kit: Kit,
  g: THREE.Group,
) {
  if (!disk) return;
  if (disk.ff?.startsWith("M.2")) {
    const long = Number(/-22(\d+)/.exec(disk.ff)?.[1] ?? 80);
    const y =
      L.board.top -
      (index === 0 || L.board.h < 200 ? 148 : 214) -
      (L.board.h < 200 && index ? 14 : 0);
    const x = L.board.left + 58 + long / 2;
    kit.box(
      g,
      [long, 22, 1.4],
      [x, y, L.board.z + 4],
      kit.mat(board?.color === "WHITE" ? "#1d1f23" : "#0f1a2a", 0.1, 0.5),
    );
    kit.rows(
      g,
      [14, 16, 1.6],
      [-0.26, 0.02, 0.3].map((p): V3 => [x + p * long, y, L.board.z + 5.4]),
      kit.mat("#0c0d0f", 0.1, 0.4),
    );
    kit.print(g, title(disk), [long * 0.86, 7], [x, y, L.board.z + 6.4], "#e6e8eb");
    return;
  }
  const big = disk.ff === '3.5"';
  const size: V3 = big ? [147, 26, 101] : [100, 7, 70];
  const at: V3 =
    L.psu === "behind"
      ? [40, 40 + index * 40, L.tray - 55]
      : [L.d / 2 - 40 - size[0] / 2, 20 + index * 34, 0];
  kit.box(g, size, at, kit.mat("#50555c", 0.7, 0.4), 2);
  const label = kit.print(
    g,
    title(disk),
    [size[0] - 14, 14],
    [at[0], at[1] + size[1] / 2 + 0.4, at[2]],
    "#e6e8eb",
  );
  if (label) label.rotation.x = -Math.PI / 2;
}

function drawFans({ fan }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const color = paint(fan?.color ?? null);
  L.fans.slice(0, fan?.pack ?? 1).forEach(({ at, axis, size }, i) => {
    const one = kit.fan(g, size, FAN_DEPTH, color, fan?.led ? (kit.leds[i % 3] ?? null) : null);
    one.position.set(...at);
    if (axis === "x") upright(one);
    else one.rotation.x = -Math.PI / 2;
  });
}

function drawMonitor({ monitor }: Build, L: Layout, kit: Kit, g: THREE.Group) {
  const { x, y } = { x: monitor?.x ?? 16, y: monitor?.y ?? 9 };
  const diagonal = (monitor?.inch ?? 27) * 25.4;
  const w = (diagonal * x) / Math.hypot(x, y);
  const h = (diagonal * y) / Math.hypot(x, y);
  const at: V3 = [-L.d / 2 - 90 - w / 2, 120 + h / 2, -40];
  const dark = kit.mat("#17181b", 0.3, 0.5);
  kit.box(g, [w + 14, h + 14, 22], at, dark, 5);
  kit.box(g, [w, h, 1], [at[0], at[1], at[2] + 11.2], kit.screen);
  kit.print(
    g,
    monitor?.x ? `${monitor.x} × ${monitor.y}` : (monitor?.brand ?? ""),
    [w * 0.5, h * 0.14],
    [at[0], at[1] + h * 0.06, at[2] + 12],
    "#e6e8eb",
  );
  if (monitor?.hz)
    kit.print(
      g,
      `${monitor.hz} Hz`,
      [w * 0.3, h * 0.09],
      [at[0], at[1] - h * 0.1, at[2] + 12],
      "#9aa3ae",
    );
  kit.box(g, [60, 260, 14], [at[0], 130, at[2] - 24], dark, 4);
  kit.box(g, [260, 8, 190], [at[0], 4, at[2] - 10], dark, 4);
}

function drawCase(box: Case | undefined, L: Layout, kit: Kit, g: THREE.Group) {
  const { d, w, h, tray } = L;
  const color = paint(box?.color ?? null);
  const metal = kit.mat(color, 0.45, 0.5);
  const inside = kit.mat(color === "#e9ebee" ? "#d9dce0" : "#26292e", 0.4, 0.6);
  const slats = /\bNorth\b/.test(box?.name ?? "");
  const t = 3;
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      kit.box(
        g,
        [26, 12, 26],
        [x * (d / 2 - 34), -5, z * (w / 2 - 24)],
        kit.mat("#111215", 0, 0.8),
        4,
      );
  kit.box(g, [d, t, w], [0, t / 2, 0], metal, 1.4);
  kit.box(g, [d - 40, h - 20, 2], [-14, h / 2, tray - 1], inside);
  kit.box(g, [d, h, t], [0, h / 2, -w / 2 + t / 2], metal, 1.4);
  for (const x of [-1, 1]) kit.box(g, [12, h, 12], [x * (d / 2 - 6), h / 2, w / 2 - 6], metal, 3);
  kit.box(g, [d, 12, 12], [0, h - 6, w / 2 - 6], metal, 3);
  kit.box(g, [d, 12, 12], [0, 6, w / 2 - 6], metal, 3);
  // top: frame with a perforated middle
  for (const z of [-1, 1]) kit.box(g, [d, 8, 18], [0, h - 4, z * (w / 2 - 9)], metal, 2);
  for (const x of [-1, 1]) kit.box(g, [30, 8, w], [x * (d / 2 - 15), h - 4, 0], metal, 2);
  grid(kit, g, d - 50, w - 30, color, [0, h - 2, 0], "y");
  // back: openings for the ports, the cards and the supply are left dark
  kit.box(g, [t, h, w], [-d / 2 + t / 2, h / 2, 0], metal, 1.4);
  const dark = kit.mat("#0c0d0f", 0, 0.8);
  kit.box(g, [1, 158, 44], [-d / 2 - 0.3, L.board.top - 82, L.board.z + 21], dark);
  for (let i = 0; i < Math.min(box?.slots ?? 7, 8); i++) {
    const y = L.board.top - 163 - i * 20.32;
    if (y > 20) kit.box(g, [2, 15, 112], [-d / 2 - 0.6, y, L.board.z + 62], inside);
  }
  // front
  const front = d / 2 - 1.5;
  if (slats) {
    const wood = kit.mat("#7a5437", 0, 0.7);
    const n = Math.floor((w - 24) / 15);
    kit.rows(
      g,
      [9, h - 34, 9],
      Array.from({ length: n }, (_, i): V3 => [front, h / 2, (i - (n - 1) / 2) * 15]),
      wood,
    );
  } else if (L.psu === "behind") {
    const pane = kit.box(g, [t, h - 26, w - 26], [front, h / 2, 0], kit.glass);
    pane.castShadow = false;
  } else grid(kit, g, w - 26, h - 26, color, [front, h / 2, 0], "x");
  for (const y of [7, h - 7]) kit.box(g, [t + 5, 14, w], [front, y, 0], metal, 2);
  for (const z of [-1, 1]) kit.box(g, [t + 5, h, 14], [front, h / 2, z * (w / 2 - 7)], metal, 2);
  // cover over the supply, with a window
  if (L.psu === "below") {
    kit.box(g, [d - 44, 2, w - 30], [-16, 106, 2], inside);
    const wall = w / 2 - 14;
    kit.box(g, [d - 44, 14, 2], [-16, 99, wall], inside);
    kit.box(g, [d - 44 - 190, 90, 2], [-16 + 95, 52, wall], inside);
  }
  // power button on the top edge
  const button = kit.rod(
    g,
    7,
    4,
    [d / 2 - 34, h + 1, w / 2 - 22],
    kit.mat("#c3c7cc", 0.9, 0.3),
    "y",
    32,
  );
  button.name = "button";
  const lamp = kit.ring(g, 8.6, 1, [d / 2 - 34, h + 0.6, w / 2 - 22], kit.leds[0]);
  lamp.rotation.x = Math.PI / 2;

  const side = new THREE.Group();
  side.name = "side";
  g.add(side);
  const glazed = /Glass|Acrylic/i.test(box?.side ?? "Glass");
  if (box?.side === "Mesh") grid(kit, side, d - 4, h - 4, color, [0, h / 2, w / 2 + 2], "z");
  else {
    const pane = kit.box(
      side,
      [d - 2, h - 2, 4],
      [0, h / 2, w / 2 + 2],
      glazed ? kit.glass : metal,
      1.6,
    );
    pane.castShadow = !glazed;
  }
}

/** A flat perforated sheet; one hole pattern is 9 mm wide whatever the size of the sheet. */
function grid(
  kit: Kit,
  g: THREE.Object3D,
  a: number,
  b: number,
  color: string,
  at: V3,
  axis: "x" | "y" | "z",
) {
  const sheet = kit.keep(`grid ${a} ${b}`, () => {
    const plane = new THREE.PlaneGeometry(a, b);
    const uv = plane.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * a) / 9, (uv.getY(i) * b) / 9);
    return plane;
  });
  const mesh = kit.add(g, sheet, kit.perforated(color), at);
  if (axis === "x") mesh.rotation.y = Math.PI / 2;
  if (axis === "y") mesh.rotation.x = -Math.PI / 2;
}

/** One slot of the build as a group in case coordinates, or null when there is nothing to draw. */
export function draw(slot: Slot, build: Build, L: Layout, kit: Kit): THREE.Group | null {
  if (!build[slot] && !(slot === "cooler" && build.cpu?.cooler)) return null;
  const g = new THREE.Group();
  if (slot === "case") drawCase(build.case, L, kit, g);
  if (slot === "board") drawBoard(build, L, kit, g);
  if (slot === "cpu") drawCpu(build, L, kit, g);
  if (slot === "cooler") drawCooler(build, L, kit, g);
  if (slot === "ram") drawRam(build, L, kit, g);
  if (slot === "gpu") drawGpu(build, L, kit, g);
  if (slot === "ssd") drawDisk(build.ssd, 0, build, L, kit, g);
  if (slot === "ssd2") drawDisk(build.ssd2, 1, build, L, kit, g);
  if (slot === "psu") drawPsu(build, L, kit, g);
  if (slot === "fan") drawFans(build, L, kit, g);
  if (slot === "monitor") drawMonitor(build, L, kit, g);
  g.userData.slot = slot;
  return g;
}

/** Where each part moves to when the machine is pulled apart. */
export const APART: Record<Slot, V3> = {
  case: [0, 0, 0],
  board: [0, 0, 60],
  cpu: [0, 0, 170],
  cooler: [-40, 40, 330],
  ram: [130, 20, 210],
  gpu: [0, -50, 330],
  ssd: [40, -10, 190],
  ssd2: [60, -40, 210],
  psu: [0, 0, 260],
  fan: [170, 0, 0],
  monitor: [0, 0, 0],
};
