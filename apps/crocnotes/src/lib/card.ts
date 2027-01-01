import { festivalFor } from "@empire/core/festivals";
import { tr } from "./lang";
/** Greeting cards: a drawn scene with the crocodile on top, the handwritten words below. */
import front from "@/art/front.webp?inline";
import side from "@/art/front-right.webp?inline";
import point from "@/art/point.webp?inline";
import type from "@/art/type.webp?inline";
import umbrella from "@/art/umbrella.webp?inline";
import wave from "@/art/wave.webp?inline";
import { INKS, LOOK, VARY, write, type Hand, type Look } from "./ink";

export const CARD = { width: 600, height: 840 };
export const MAX_GREETING = 160;
export const MAX_NAME = 30;
export const ROUGH = { min: 0, max: 100, usual: VARY.shape.usual };
export const GAP = { min: -10, max: 40, usual: 0 };
export const WISHES = [
  tr("สุขสันต์วันคริสต์มาส\nขอให้คืนนี้อุ่นทั้งใจ", "Merry Christmas\nHope tonight keeps you warm"),
  tr("Merry Christmas\nคิดถึงเสมอนะ", "Merry Christmas\nThinking of you always"),
  tr("ขอให้ของขวัญปีนี้\nเป็นเรื่องดี ๆ ทุกวัน", "May this year's gift\nbe good days, every day"),
  tr("หนาวนี้อย่าลืมห่มผ้า\nสุขสันต์เทศกาลนะ", "Stay warm tonight\nHappy holidays"),
  tr("ปีนี้เก่งมากแล้ว\nพักฉลองให้ตัวเองบ้าง", "You did great this year\nRest and celebrate"),
  tr("ดีใจที่ได้รู้จักกัน\nMerry Christmas นะ", "So glad I met you\nMerry Christmas"),
  tr("ขอให้ยิ้มได้กว้าง\nเท่าต้นคริสต์มาสเลย", "Hope you smile as wide\nas a Christmas tree"),
  tr("อยู่เป็นของขวัญ\nให้กันแบบนี้ไปนาน ๆ", "Let's keep being\neach other's present"),
];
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

const star = (x: number, y: number, r: number, color: string) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="${color}" stroke="none"/>`;

const dot = (x: number, y: number, r: number, color: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

const snow = () =>
  Array.from({ length: 36 }, (_, i) =>
    dot((i * 173) % 600, (i * 97) % 440, 3 + (i % 3), "#fff"),
  ).join("");

const pine = (x: number, y: number, size: number) =>
  `<path d="M${x} ${y - size}l${size * 0.34} ${size * 0.4}h-${size * 0.14}l${size * 0.3} ${size * 0.36}h-${size}l${size * 0.3} -${size * 0.36}h-${size * 0.14}z" fill="#4e7a5a"/><path d="M${x} ${y - size * 0.24}v${size * 0.24}" stroke-width="9"/>`;

const gift = (x: number, y: number, width: number, height: number, color: string, band: string) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="5" fill="${color}"/><path d="M${x + width / 2} ${y}v${height}M${x} ${y + height * 0.38}h${width}" stroke="${band}" stroke-width="8"/><path d="M${x + width / 2} ${y}q-24-30-30-8t30 8q24-30 30-8t-30 8" fill="${band}"/>`;

/** A cat head with its ears, peeking out of something. */
const cat = (x: number, y: number, color: string) =>
  `<path d="M${x - 52} ${y}q-6-50 4-78l28 20q20-8 40 0l28-20q10 28 4 78z" fill="${color}"/><path d="M${x - 24} ${y - 30}l0 .1M${x + 24} ${y - 30}l0 .1" stroke-width="10"/><path d="M${x - 7} ${y - 16}q7 8 14 0M${x - 66} ${y - 20}h24M${x + 42} ${y - 20}h24" fill="none"/>`;

const WHITE = "#fffaf0";

type Design = {
  name: string;
  /** shown until something is typed */
  sample: string;
  ink: Look["ink"];
  /** a colour for the words that is not one of the pens */
  color?: string;
  /** the paper under the words */
  panel?: string;
  sky: string;
  scene: string;
};

export const DESIGNS = {
  tree: {
    name: tr("ต้นไม้", "Tree"),
    sample: tr("สุขสันต์วันคริสต์มาส\nขอให้อุ่นทั้งใจ", "Merry Christmas\nStay warm"),
    ink: "black",
    color: "#2f5d43",
    panel: "#f6efdc",
    sky: "#f6efdc",
    scene:
      `<path d="M-10 494Q300 456 610 494V600H-10z" fill="#e4d8b8"/>` +
      `<path d="M262 430h76v66h-76z" fill="#9a6b47"/>` +
      `<path d="M300 74L394 208H352L440 328H388L478 452H122L212 328H160L248 208H206z" fill="#4e7a5a"/>` +
      `<path d="M214 204q80 52 168 8M168 322q120 70 262 6" fill="none" stroke="#f6c453" stroke-width="6"/>` +
      dot(262, 170, 12, "#e8776d") +
      dot(356, 262, 12, "#f6c453") +
      dot(232, 282, 12, WHITE) +
      dot(296, 366, 12, "#e8776d") +
      dot(392, 402, 12, WHITE) +
      dot(196, 410, 12, "#f6c453") +
      star(300, 66, 34, "#f6b73c") +
      gift(404, 436, 92, 70, "#e8776d", WHITE) +
      gift(488, 462, 70, 48, "#7fb3a6", "#f6c453") +
      croc(front, 8, 300, 220),
  },
  lights: {
    name: tr("คืนแสงไฟ", "Night lights"),
    sample: tr("คืนนี้ไฟสวยจัง\nอยากให้เธอได้เห็น", "The lights are lovely\nWish you could see"),
    ink: "black",
    color: "#fdf6e3",
    panel: "#1f2a4d",
    sky: "#1f2a4d",
    scene:
      star(92, 252, 12, "#ffe6a3") +
      star(512, 214, 16, "#ffe6a3") +
      star(330, 196, 9, "#fff") +
      star(182, 340, 9, "#fff") +
      `<path d="M-10 58Q140 150 300 92T610 76" fill="none" stroke="#8fa0c8"/>` +
      `<path d="M-10 110Q180 212 340 146T610 156" fill="none" stroke="#8fa0c8"/>` +
      [
        [52, 92, "#e8776d"],
        [134, 114, "#f6c453"],
        [216, 106, "#7fb3a6"],
        [382, 84, "#e8776d"],
        [470, 90, "#f6c453"],
        [552, 86, "#7fb3a6"],
        [70, 150, "#f6c453"],
        [160, 172, "#e8776d"],
        [262, 164, "#fffaf0"],
        [420, 140, "#7fb3a6"],
        [508, 160, "#e8776d"],
      ]
        .map(
          ([x, y, color]) =>
            `<ellipse cx="${x}" cy="${Number(y) + 16}" rx="11" ry="17" fill="${color}"/>`,
        )
        .join("") +
      `<path d="M-10 470Q150 420 330 462T610 440V600H-10z" fill="#e8eef8"/>` +
      pine(84, 462, 130) +
      pine(520, 468, 160) +
      croc(wave, 142, 214, 320),
  },
  box: {
    name: tr("แมวในกล่อง", "Cat in a box"),
    sample: tr("มีของขวัญมาส่ง\nเปิดดูสิ เมี้ยว", "A present for you\nOpen it, meow"),
    ink: "red",
    panel: "#fffaf0",
    sky: "#cfe4ee",
    scene:
      snow() +
      `<path d="M-10 436H610V600H-10z" fill="#7fb3a6"/>` +
      cat(318, 312, "#f2b46b") +
      gift(218, 312, 200, 172, "#e8776d", WHITE) +
      gift(446, 402, 110, 90, "#f6c453", "#7fb3a6") +
      cat(501, 402, "#fffaf0") +
      `<rect x="438" y="398" width="126" height="22" rx="5" fill="#f6c453"/>` +
      croc(point, 0, 258, 236),
  },
  snowman: {
    name: tr("มนุษย์หิมะ", "Snowman"),
    sample: tr("หนาวนี้อย่าลืม\nห่มผ้านะคนเก่ง", "Cold out there\nBundle up, champ"),
    ink: "black",
    color: "#27406b",
    sky: "#bcd7ea",
    scene:
      snow() +
      `<path d="M-10 440Q150 392 320 446T610 420V600H-10z" fill="#eef5fa"/>` +
      pine(66, 446, 190) +
      pine(150, 452, 110) +
      pine(548, 436, 170) +
      dot(412, 410, 92, "#fff") +
      dot(412, 284, 62, "#fff") +
      `<path d="M392 268l0 .1M434 268l0 .1M412 364l0 .1M412 398l0 .1M412 432l0 .1" stroke-width="12"/>` +
      `<path d="M412 288l52 10-52 10z" fill="#f0934b"/><path d="M394 320q18 12 38 0" fill="none"/>` +
      `<path d="M356 334q56 26 112 0l6 26q-60 28-124 0zM448 352l18 76-30 4-12-72z" fill="#e8776d"/>` +
      `<path d="M370 228h84v-58h-84zM350 228h124" fill="#35496b" stroke-width="10"/>` +
      `<path d="M322 392l-52-44M284 360l-22 4M502 390l54-52" fill="none" stroke-width="6"/>` +
      croc(side, 36, 276, 270),
  },
  wreath: {
    name: tr("พวงหรีด", "Wreath"),
    sample: tr("Merry Christmas\nคิดถึงเสมอ", "Merry Christmas\nThinking of you"),
    ink: "black",
    color: "#2f5d43",
    sky: "#d9b98a",
    scene:
      `<circle cx="300" cy="290" r="168" fill="none" stroke="#3f6b4a" stroke-width="66"/>` +
      Array.from({ length: 26 }, (_, i) => {
        const turn = (i / 26) * 2 * Math.PI;
        const [x, y] = [300 + 168 * Math.cos(turn), 290 + 168 * Math.sin(turn)];
        return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="36" ry="15" transform="rotate(${((i / 26) * 360 + 55).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? "#5f8a55" : "#86b077"}"/>`;
      }).join("") +
      dot(176, 178, 14, "#d9534a") +
      dot(200, 160, 11, "#d9534a") +
      dot(440, 372, 14, "#d9534a") +
      dot(162, 380, 14, "#d9534a") +
      `<path d="M300 446l-78-30v62zM300 446l78-30v62zM290 454l-28 72M310 454l28 72" fill="#d9534a" stroke-width="8"/>` +
      dot(300, 448, 20, "#d9534a") +
      croc(type, 170, 160, 260) +
      `<path d="M410 108q-34 0-26-30t40-24q14-38 58-26t38 40q40-2 34 26t-40 26q-30 18-104-12zM394 146l0 .1M372 174l0 .1" fill="#fffaf0"/>`,
  },
  reindeer: {
    name: tr("กวางจมูกแดง", "Red-nosed reindeer"),
    sample: tr("ขอให้ของขวัญ\nวิ่งไปหาเธอเร็ว ๆ", "May your present\nrace to you"),
    ink: "black",
    color: "#6b4a2f",
    sky: "#cfe3cd",
    scene:
      snow() +
      `<path d="M-10 500q30-34 66 0t66 0t66 0t66 0t66 0t66 0t66 0t66 0t66 0t66 0V600H-10z" fill="#fffaf0"/>` +
      `<path d="M340 190q-20-60-52-96M312 132q-30 6-52-12M318 160q22-30 16-64M452 190q20-60 52-96M480 132q30 6 52-12M474 160q-22-30-16-64" fill="none" stroke="#8a5a36" stroke-width="13"/>` +
      `<ellipse cx="324" cy="238" rx="46" ry="22" transform="rotate(24 324 238)" fill="#b98559"/><ellipse cx="468" cy="238" rx="46" ry="22" transform="rotate(-24 468 238)" fill="#b98559"/>` +
      `<path d="M330 480q-10-90 20-130h92q30 40 20 130z" fill="#b98559"/>` +
      `<ellipse cx="396" cy="272" rx="80" ry="94" fill="#c99466"/><ellipse cx="396" cy="326" rx="52" ry="38" fill="#f0d9bd"/>` +
      `<path d="M362 250l0 .1M430 250l0 .1" stroke-width="15"/><path d="M376 346q20 14 40 0" fill="none"/>` +
      dot(396, 310, 23, "#d9534a") +
      dot(388, 302, 6, "#fff") +
      `<path d="M346 392q50 26 100 0l4 24q-52 30-108 0z" fill="#e8776d"/>` +
      dot(396, 424, 16, "#f6c453") +
      croc(wave, 20, 242, 270),
  },
  newyear: {
    name: tr("ปีใหม่", "New Year"),
    sample: tr("สวัสดีปีใหม่นะ\nขอให้ปีนี้ใจดีกับเธอ", "Happy New Year\nMay it be kind to you"),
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
    name: tr("วันเกิด", "Birthday"),
    sample: tr("สุขสันต์วันเกิด\nกินเค้กเผื่อเราด้วยนะ", "Happy birthday\nEat some cake for me"),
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
    name: tr("ขอบคุณ", "Thank you"),
    sample: tr("ขอบคุณมากนะ\nดีใจที่มีเธออยู่ตรงนี้", "Thank you so much\nGlad you're here"),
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
    name: tr("คิดถึง", "Miss you"),
    sample: tr("ฝนตกแล้วคิดถึงเธอ\nอย่าลืมพกร่มนะ", "Rain makes me miss you\nTake an umbrella"),
    ink: "black",
    sky: "#c8d8e0",
    scene:
      `<path d="M60 128q-34-4-30-36t42-28q14-42 62-32t44 46q38 2 34 30t-40 24zM398 168q-32-4-26-32t38-24q16-36 56-26t42 40q34 4 28 26t-36 18z" fill="#f4f7f6"/>` +
      rain() +
      `<path d="M-10 480H610V600H-10z" fill="#9db8c0"/><ellipse cx="300" cy="506" rx="210" ry="26" fill="#c8d8e0"/><path d="M66 520q26-12 52 0M478 498q30-12 60 0" fill="none" stroke="#f4f7f6"/>` +
      croc(umbrella, 118, 146, 366),
  },
  luck: {
    name: tr("สู้ ๆ", "Good luck"),
    sample: tr("สอบพรุ่งนี้ทำได้แน่\nพักบ้างนะ คนเก่ง", "You'll ace tomorrow\nTake a break too"),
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
    name: tr("ลอยกระทง", "Loy Krathong"),
    sample: tr(
      "ลอยเรื่องหนักใจไปกับน้ำ\nแล้วยิ้มกว้าง ๆ นะ",
      "Float your worries away\nand smile wide",
    ),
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

export type Card = {
  design: DesignKey;
  text: string;
  seed: number;
  to: string;
  from: string;
  /** how far each letter strays from the hand's usual shape */
  rough: number;
  /** extra space between letters, percent */
  gap: number;
  /** own picture behind the words: size percent, shift percent, how solid the paper under the words is */
  fit: "cover" | "contain";
  zoom: number;
  x: number;
  y: number;
  veil: number;
  /** 0 until someone changes it */
  updatedAt: number;
};

export const PLACE = {
  zoom: { min: 50, max: 300, usual: 100 },
  x: { min: -50, max: 50, usual: 0 },
  y: { min: -50, max: 50, usual: 0 },
  veil: { min: 0, max: 100, usual: 85 },
};
export const CARD_KEY = "goodnotes-card";
export const stamped = (card: Card): Card => ({ ...card, updatedAt: Date.now() });

/** What the day calls for, by the festival calendar the whole monorepo uses. */
export function occasion(now = new Date()): "christmas" | "newyear" | null {
  const day = now.getDate();
  const id = festivalFor(now.getMonth(), day, now.getFullYear());
  if (id === "christmas" && day <= 25) return "christmas";
  return id === "christmas" || id === "newyear" ? "newyear" : null;
}

/** The front page's title and the banner's line, for the day. */
export function occasionWords(): [string, string] {
  switch (occasion()) {
    case "christmas":
      return [
        tr("การ์ดคริสต์มาส", "Christmas cards"),
        tr("ส่งการ์ดคริสต์มาส", "Send a Christmas card"),
      ];
    case "newyear":
      return [tr("การ์ดปีใหม่", "New Year cards"), tr("ส่งการ์ดปีใหม่", "Send a New Year card")];
    default:
      return [tr("การ์ดอวยพร", "Greeting cards"), tr("ส่งการ์ดอวยพร", "Send a greeting card")];
  }
}

/** The end of 25 December 2026 in Thailand. */
export const CHRISTMAS_END = Date.parse("2026-12-26T00:00:00+07:00");
export function countdown(left: number) {
  const hours = Math.ceil(left / 3_600_000);
  const [days, rest] = [Math.floor(hours / 24), hours % 24];
  const parts = (day: string, hour: string) =>
    [days && `${days} ${day}`, rest && `${rest} ${hour}`].filter(Boolean).join(" ");
  return tr(
    `คริสต์มาสปีนี้เหลืออีก ${parts("วัน", "ชั่วโมง")}`,
    `${parts(days === 1 ? "day" : "days", rest === 1 ? "hour" : "hours")} left of Christmas`,
  );
}

export function toCard(value: unknown): Card {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Card>;
  const words = (field: unknown, max: number) =>
    typeof field === "string" ? field.slice(0, max) : "";
  const within = (field: unknown, { min, max, usual }: typeof GAP | typeof ROUGH) =>
    typeof field === "number" && field >= min && field <= max ? field : usual;
  return {
    design:
      DESIGN_KEYS.find((key) => key === raw.design) ??
      (occasion() === "newyear" ? "newyear" : "tree"),
    text: words(raw.text, MAX_GREETING),
    seed: Number.isSafeInteger(raw.seed) ? (raw.seed ?? 1) : 1,
    to: words(raw.to, MAX_NAME),
    from: words(raw.from, MAX_NAME),
    rough: within(raw.rough, ROUGH),
    gap: within(raw.gap, GAP),
    fit: raw.fit === "contain" ? "contain" : "cover",
    zoom: within(raw.zoom, PLACE.zoom),
    x: within(raw.x, PLACE.x),
    y: within(raw.y, PLACE.y),
    veil: within(raw.veil, PLACE.veil),
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : 0,
  };
}

/** Everything written on the card, in order. */
export function greeting({ design, text, to, from }: Card) {
  const [hi, bye] = [to.trim(), from.trim()];
  return [
    hi && tr(`ถึง ${hi}`, `To ${hi}`),
    text.trim() || DESIGNS[design].sample,
    bye && tr(`จาก ${bye}`, `From ${bye}`),
  ]
    .filter(Boolean)
    .join("\n");
}

/** The own picture in place of the drawn scene. "clear" leaves a hole for a video underneath. */
function backdrop({ fit, zoom, x, y }: Card, photo: string) {
  if (photo === "clear") return "";
  const [w, h] = [CARD.width / 2, CARD.height / 2];
  return (
    `<rect width="${CARD.width}" height="${CARD.height}" fill="${WHITE}"/>` +
    `<image href="${photo}" width="${CARD.width}" height="${CARD.height}" preserveAspectRatio="xMidYMid ${fit === "cover" ? "slice" : "meet"}" ` +
    `transform="translate(${w + (x * CARD.width) / 100} ${h + (y * CARD.height) / 100}) scale(${zoom / 100}) translate(${-w} ${-h})"/>`
  );
}

/**
 * The card as one SVG document, with the words as large as they fit.
 * `photo` is a data URL the app made itself (see toPhoto), never text a person typed.
 */
export function drawCard(card: Card, own?: Hand, photo = "") {
  const { design, seed, rough, gap } = card;
  const chosen: Design = DESIGNS[design];
  const { sky, scene, ink, color, panel = WHITE } = chosen;
  const words = greeting(card);
  // tall enough for one page at any size: the words are placed by their own height below
  const sheet = { width: AREA.width, height: 9999, left: 0, right: 0, bottom: 0, bare: true };
  const attempt = (size: number) => {
    const look: Look = {
      ...LOOK,
      align: "center",
      leading: 140,
      ink,
      size,
      seed,
      shape: rough,
      track: gap,
    };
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
  const page = pages[0] ?? "";
  const written = color ? page.replaceAll(INKS[ink], color) : page;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD.width} ${CARD.height}" width="${CARD.width}" height="${CARD.height}">` +
    (photo
      ? backdrop(card, photo)
      : `<rect width="600" height="840" fill="${sky}"/>` +
        `<g stroke="#4b3527" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${scene}</g>`) +
    `<path d="M0 548Q70 534 150 545T310 540T470 548T600 538V840H0z" fill="${panel}" fill-opacity="${photo ? card.veil / 100 : 1}"/>` +
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})">${written.replace("<svg ", '<svg overflow="visible" ')}</g></svg>`;
  return { svg, missing };
}
