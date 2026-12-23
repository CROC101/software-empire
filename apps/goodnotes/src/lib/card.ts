/** Greeting cards: a drawn scene with the crocodile on top, the handwritten words below. */
import front from "@/art/front.webp?inline";
import side from "@/art/front-right.webp?inline";
import point from "@/art/point.webp?inline";
import type from "@/art/type.webp?inline";
import umbrella from "@/art/umbrella.webp?inline";
import wave from "@/art/wave.webp?inline";
import { LOOK, write, type Hand, type Look } from "./ink";

export const CARD = { width: 600, height: 840 };
export const MAX_GREETING = 160;
/** Where the words go. */
const AREA = { left: 48, width: 504, top: 576, height: 232 };

const croc = (src: string, x: number, y: number, width: number) =>
  `<image href="${src}" x="${x}" y="${y}" width="${width}" height="${width}" preserveAspectRatio="xMidYMax"/>`;

const firework = (x: number, y: number, size: number, color: string) => {
  let rays = "";
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * 2 * Math.PI + size;
    const long = size * (i % 2 ? 0.72 : 1);
    const at = (r: number, turn = 0) =>
      `${(x + Math.cos(angle + turn) * r).toFixed(1)} ${(y + Math.sin(angle + turn) * r).toFixed(1)}`;
    rays += `M${at(long * 0.3)}Q${at(long * 0.7, 0.09)} ${at(long)}`;
  }
  return `<path d="${rays}" fill="none" stroke="${color}" stroke-width="5"/>`;
};

const rain = () => {
  let drops = "";
  for (let i = 0; i < 44; i++) {
    const [x, y] = [(i * 137) % 620, (i * 211) % 500];
    drops += `M${x} ${y}l-7 ${22 + (i % 3) * 6}`;
  }
  return `<path d="${drops}" fill="none" stroke="#7f9db0" stroke-width="3"/>`;
};

const flower = (x: number, y: number, color: string) => {
  let petals = "";
  for (let i = 0; i < 5; i++)
    petals += `<ellipse cx="${x}" cy="${y - 19}" rx="13" ry="17" transform="rotate(${i * 72 + x} ${x} ${y})" fill="${color}"/>`;
  return `${petals}<circle cx="${x}" cy="${y}" r="10" fill="#f6c453"/>`;
};

const flag = (x: number, y: number, color: string) =>
  `<path d="M${x} ${y}l52 3l-28 46z" fill="${color}"/>`;

const book = (x: number, y: number, width: number, color: string) =>
  `<rect x="${x}" y="${y}" width="${width}" height="38" rx="5" fill="${color}"/><path d="M${x + 20} ${y}v38M${x + 34} ${y}v38" fill="none"/>`;

const candle = (x: number) =>
  `<rect x="${x}" y="306" width="12" height="44" rx="3" fill="#fffaf0"/><path d="M${x + 6} 300q-13-12 0-30q13 18 0 30z" fill="#f6b73c"/>`;

type Design = {
  name: string;
  /** shown until something is typed */
  sample: string;
  ink: Look["ink"];
  sky: string;
  scene: string;
};

export const DESIGNS = {
  newyear: {
    name: "ปีใหม่",
    sample: "สวัสดีปีใหม่นะ\nขอให้ปีนี้ใจดีกับเธอ",
    ink: "blue",
    sky: "#273556",
    scene:
      firework(140, 150, 96, "#ffd66b") +
      firework(462, 120, 74, "#ff9f9f") +
      firework(316, 84, 48, "#bfe3d0") +
      firework(520, 290, 44, "#ffd66b") +
      `<path d="M-10 470Q120 404 290 452T610 430V600H-10z" fill="#3d5273"/><path d="M-10 520Q180 474 340 508T610 494V600H-10z" fill="#4f6b84"/>` +
      croc(wave, 132, 212, 340),
  },
  birthday: {
    name: "วันเกิด",
    sample: "สุขสันต์วันเกิด\nกินเค้กเผื่อเราด้วยนะ",
    ink: "red",
    sky: "#ffe3ad",
    scene:
      `<path d="M-10 60Q300 170 610 56" fill="none"/>` +
      flag(34, 78, "#e8776d") +
      flag(134, 101, "#7fb3a6") +
      flag(234, 112, "#fffaf0") +
      flag(334, 111, "#e8776d") +
      flag(434, 98, "#7fb3a6") +
      flag(528, 74, "#fffaf0") +
      `<path d="M-10 486H610V600H-10z" fill="#e9b877"/>` +
      croc(front, 22, 176, 330) +
      candle(414) +
      candle(450) +
      candle(486) +
      `<rect x="384" y="348" width="144" height="70" rx="10" fill="#f7a9a0"/><path d="M384 372q12 24 24 0t24 0t24 0t24 0t24 0t24 0V358q0-10-10-10H394q-10 0-10 10z" fill="#fffaf0"/>` +
      `<rect x="358" y="418" width="196" height="82" rx="10" fill="#fff1d6"/><path d="M358 450q16 26 32.7 0t32.7 0t32.7 0t32.7 0t32.7 0t32.7 0V428q0-10-10-10H368q-10 0-10 10z" fill="#e8776d"/><path d="M336 502h240" stroke-width="9"/>`,
  },
  thanks: {
    name: "ขอบคุณ",
    sample: "ขอบคุณมากนะ\nดีใจที่มีเธออยู่ตรงนี้",
    ink: "blue",
    sky: "#dbe8cc",
    scene:
      `<path d="M-10 488H610V600H-10z" fill="#b9cf9f"/>` +
      `<path d="M452 400Q440 320 404 262M462 400Q464 300 470 214M472 400Q490 320 532 268M456 400Q430 350 398 340M470 400Q500 360 536 350" fill="none" stroke="#5f8a55" stroke-width="6"/>` +
      `<path d="M430 330q-34-2-40-30q34 0 40 30zM496 312q4-32 34-38q0 32-34 38z" fill="#86b077"/>` +
      flower(404, 254, "#f08c7d") +
      flower(470, 204, "#fffaf0") +
      flower(534, 260, "#f3b3c4") +
      flower(396, 340, "#fffaf0") +
      flower(538, 346, "#f08c7d") +
      `<path d="M414 392h96l-12 108q-2 10-12 10h-48q-10 0-12-10z" fill="#7ba4c4"/><path d="M418 424h88" fill="none" stroke="#fffaf0" stroke-width="7"/>` +
      croc(point, 30, 172, 340),
  },
  missyou: {
    name: "คิดถึง",
    sample: "ฝนตกแล้วคิดถึงเธอ\nอย่าลืมพกร่มนะ",
    ink: "black",
    sky: "#c8d8e0",
    scene:
      `<path d="M60 128q-34-4-30-36t42-28q14-42 62-32t44 46q38 2 34 30t-40 24zM398 168q-32-4-26-32t38-24q16-36 56-26t42 40q34 4 28 26t-36 18z" fill="#f4f7f6"/>` +
      rain() +
      `<path d="M-10 480H610V600H-10z" fill="#9db8c0"/><ellipse cx="300" cy="506" rx="210" ry="26" fill="#c8d8e0"/><path d="M66 520q26-12 52 0M478 498q30-12 60 0" fill="none" stroke="#f4f7f6"/>` +
      croc(umbrella, 118, 146, 366),
  },
  luck: {
    name: "สู้ ๆ",
    sample: "สอบพรุ่งนี้ทำได้แน่\nพักบ้างนะ คนเก่ง",
    ink: "blue",
    sky: "#f3d8bf",
    scene:
      `<rect x="70" y="52" width="210" height="190" rx="8" fill="#35496b"/><circle cx="222" cy="104" r="24" fill="#ffe6a3"/><path d="M175 52v190M70 147h210" fill="none"/><path d="M58 246h234" stroke-width="11"/>` +
      `<path d="M396 84h132M408 78v-22h22v22M446 78V40h20v38M480 78V50h30v28" fill="#e8776d"/>` +
      `<path d="M-10 478H610V600H-10z" fill="#c98f62"/>` +
      book(392, 462, 172, "#e8776d") +
      book(408, 424, 150, "#7fb3a6") +
      book(396, 386, 158, "#f6c453") +
      `<path d="M438 386v-54q0-6 6-6h50q6 0 6 6v54zM500 340q26-2 26 18t-26 18" fill="#fffaf0"/><path d="M456 312q-10-14 0-28t0-28M480 312q-10-14 0-28t0-28" fill="none" stroke="#fffaf0"/>` +
      croc(type, 26, 164, 350),
  },
  krathong: {
    name: "ลอยกระทง",
    sample: "ลอยเรื่องหนักใจไปกับน้ำ\nแล้วยิ้มกว้าง ๆ นะ",
    ink: "black",
    sky: "#1f3b4d",
    scene:
      `<circle cx="424" cy="146" r="82" fill="#ffeab0"/><path d="M384 122q14-12 28 0M440 178q18-14 34 0M420 98q8-8 18 0" fill="none" stroke="#e3c77d"/>` +
      `<path d="M96 96l0 .1M182 52l0 .1M250 128l0 .1M48 190l0 .1M544 44l0 .1M320 46l0 .1M560 250l0 .1" stroke="#ffeab0" stroke-width="8"/>` +
      `<path d="M-10 410Q200 380 610 414V600H-10z" fill="#2f6174"/><path d="M372 432h110M400 458h54M330 540h70M520 536h60M556 440h40" fill="none" stroke="#ffeab0" stroke-width="5"/><path d="M-10 500Q170 462 330 502T350 600H-10z" fill="#6d8a5c"/>` +
      croc(side, 20, 166, 330) +
      `<path d="M452 412V330M480 474V350" stroke-width="5"/><path d="M480 350l0 .1" stroke="#e8776d" stroke-width="9"/><path d="M452 332q-11-12 0-28q11 16 0 28z" fill="#f6b73c"/>` +
      `<path d="M376 478q-12-44 16-64q26 14 28 42q0-46 30-68q28 22 30 68q4-28 30-42q26 20 14 64z" fill="#86b077"/><path d="M412 478q-8-34 14-50q22 14 26 40q4-26 26-40q22 16 14 50z" fill="#f3b3c4"/><path d="M364 476h172q-14 40-86 40t-86-40z" fill="#c98f62"/>`,
  },
} satisfies Record<string, Design>;
export type DesignKey = keyof typeof DESIGNS;
export const DESIGN_KEYS = Object.keys(DESIGNS) as DesignKey[];

export type Card = { design: DesignKey; text: string; seed: number };

export function toCard(value: unknown): Card {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Card>;
  return {
    design: DESIGN_KEYS.find((key) => key === raw.design) ?? "newyear",
    text: typeof raw.text === "string" ? raw.text.slice(0, MAX_GREETING) : "",
    seed: Number.isSafeInteger(raw.seed) ? (raw.seed ?? 1) : 1,
  };
}

/** The card as one SVG document, with the words as large as they fit. */
export function drawCard({ design, text, seed }: Card, own?: Hand) {
  const { sky, scene, ink, sample } = DESIGNS[design];
  const words = text.trim() || sample;
  // tall enough for one page at any size: the words are placed by their own height below
  const sheet = { width: AREA.width, height: 9999, left: 0, right: 0, bottom: 0, bare: true };
  const attempt = (size: number) => {
    const look = { ...LOOK, align: "center", leading: 140, ink, size, seed } as const;
    return { ...write(words, look, own, sheet), size, pitch: Math.round(size * 1.4) };
  };
  // a line is rather written smaller than broken in two, down to a size that is still large
  const lines = words.split("\n").length;
  let best = attempt(60);
  while (
    best.size > 24 &&
    (best.rows * best.pitch > AREA.height || (best.rows > lines && best.size > 44))
  )
    best = attempt(best.size - 2);
  const { pages, missing, rows, pitch, size } = best;
  const scale = Math.min(1, AREA.height / (rows * pitch));
  // the first line of a page sits on its second row
  const middle = ((rows + 3) * pitch) / 2 - size * 0.3;
  const x = AREA.left + (AREA.width * (1 - scale)) / 2;
  const y = AREA.top + AREA.height / 2 - middle * scale;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD.width} ${CARD.height}" width="${CARD.width}" height="${CARD.height}">` +
    `<rect width="600" height="840" fill="${sky}"/>` +
    `<g stroke="#4b3527" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${scene}</g>` +
    `<path d="M0 548Q70 534 150 545T310 540T470 548T600 538V840H0z" fill="#fffaf0"/>` +
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})">${(pages[0] ?? "").replace("<svg ", '<svg overflow="visible" ')}</g></svg>`;
  return { svg, missing };
}
