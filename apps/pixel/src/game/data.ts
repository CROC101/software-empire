/// Everything in the game world is original: heroes, foes, places and names of "Tide Clash"
/// (ศึกเผ่าน้ำ). Look and numbers live here; the engine and the sprite painter read them.

export const ELEMENTS = ["fire", "water", "wind", "earth", "light", "dark"] as const;
export type Element = (typeof ELEMENTS)[number];

export const ELEMENT_INFO: Record<Element, { th: string; color: string; glow: string }> = {
  fire: { th: "ไฟ", color: "#ff6b3d", glow: "#ffd23f" },
  water: { th: "น้ำ", color: "#3d9bff", glow: "#9ee7ff" },
  wind: { th: "ลม", color: "#4fd18b", glow: "#d6ffe4" },
  earth: { th: "ดิน", color: "#c0894a", glow: "#f2d29b" },
  light: { th: "แสง", color: "#ffe066", glow: "#fffbe0" },
  dark: { th: "มืด", color: "#9b5cff", glow: "#e0c8ff" },
};

/** fire beats wind beats earth beats water beats fire; light and dark beat each other */
const BEATS: Record<Element, Element[]> = {
  fire: ["wind"],
  wind: ["earth"],
  earth: ["water"],
  water: ["fire"],
  light: ["dark"],
  dark: ["light"],
};

/** 1 = advantage, -1 = disadvantage, 0 = neutral */
export function matchup(attacker: Element, defender: Element): 1 | 0 | -1 {
  if (BEATS[attacker].includes(defender)) return 1;
  if (BEATS[defender].includes(attacker) && attacker !== "light" && attacker !== "dark") return -1;
  return 0;
}

export type Role = "front" | "back";
export type Ult = "blast" | "strike" | "heal" | "guard" | "rally" | "timestop";
export type Weapon = "sword" | "staff" | "bow" | "fist" | "spear" | "scythe" | "daggers";
export type Hair = "spiky" | "long" | "short" | "ponytail" | "twin" | "hood" | "bob" | "wild";

/** colours of one painted figure; the painter outlines and shades them itself */
export type Look = {
  skin: string;
  hair: string;
  outfit: string;
  trim: string;
  eyes: string;
  weapon: Weapon;
  hairStyle: Hair;
  horns?: boolean;
  cape?: string;
};

export type Hero = {
  id: string;
  name: string;
  title: string;
  element: Element;
  role: Role;
  stars: 3 | 4 | 5;
  base: { hp: number; atk: number; def: number; spd: number };
  ult: Ult;
  ultName: string;
  look: Look;
};

const skin = { fair: "#ffe0c7", warm: "#f3c19b", tan: "#d8996a", deep: "#9c6644" };

export const HEROES: Hero[] = [
  {
    id: "kai",
    name: "ไค",
    title: "นักดาบเปลวไฟ",
    element: "fire",
    role: "front",
    stars: 3,
    base: { hp: 130, atk: 24, def: 11, spd: 12 },
    ult: "strike",
    ultName: "ฟันเพลิงพายุ",
    look: {
      skin: skin.warm,
      hair: "#e8402a",
      outfit: "#2b2f4a",
      trim: "#ffb02e",
      eyes: "#7a1c12",
      weapon: "sword",
      hairStyle: "spiky",
    },
  },
  {
    id: "mina",
    name: "มีนา",
    title: "แม่มดกระแสน้ำ",
    element: "water",
    role: "back",
    stars: 3,
    base: { hp: 95, atk: 22, def: 8, spd: 11 },
    ult: "heal",
    ultName: "ระลอกชุบชีวิต",
    look: {
      skin: skin.fair,
      hair: "#3d7dff",
      outfit: "#e9f1ff",
      trim: "#3d7dff",
      eyes: "#1b3f8f",
      weapon: "staff",
      hairStyle: "long",
    },
  },
  {
    id: "tok",
    name: "ต๊อก",
    title: "หมัดหินผา",
    element: "earth",
    role: "front",
    stars: 3,
    base: { hp: 170, atk: 18, def: 16, spd: 9 },
    ult: "guard",
    ultName: "กำแพงภูผา",
    look: {
      skin: skin.tan,
      hair: "#5b3a22",
      outfit: "#6b8f3a",
      trim: "#d9a441",
      eyes: "#3a2414",
      weapon: "fist",
      hairStyle: "short",
    },
  },
  {
    id: "fah",
    name: "ฟ้า",
    title: "พรานสายลม",
    element: "wind",
    role: "back",
    stars: 3,
    base: { hp: 100, atk: 25, def: 8, spd: 14 },
    ult: "blast",
    ultName: "ศรพายุหมุน",
    look: {
      skin: skin.warm,
      hair: "#3fbf7f",
      outfit: "#2f4f3a",
      trim: "#e8f5c8",
      eyes: "#145a36",
      weapon: "bow",
      hairStyle: "ponytail",
    },
  },
  {
    id: "sora",
    name: "โซระ",
    title: "หอกรุ่งอรุณ",
    element: "light",
    role: "front",
    stars: 4,
    base: { hp: 150, atk: 28, def: 13, spd: 12 },
    ult: "rally",
    ultName: "ธงรุ่งสาง",
    look: {
      skin: skin.fair,
      hair: "#ffd447",
      outfit: "#ffffff",
      trim: "#ff9f1c",
      eyes: "#b5651d",
      weapon: "spear",
      hairStyle: "twin",
    },
  },
  {
    id: "noir",
    name: "นัวร์",
    title: "เคียวสนธยา",
    element: "dark",
    role: "back",
    stars: 4,
    base: { hp: 105, atk: 32, def: 9, spd: 12 },
    ult: "blast",
    ultName: "จันทร์ดับ",
    look: {
      skin: skin.fair,
      hair: "#3a2a5c",
      outfit: "#2a1d40",
      trim: "#b48cff",
      eyes: "#d94dff",
      weapon: "scythe",
      hairStyle: "hood",
      cape: "#4b2d7a",
    },
  },
  {
    id: "pim",
    name: "พิม",
    title: "มีดคู่ปะการัง",
    element: "water",
    role: "front",
    stars: 4,
    base: { hp: 125, atk: 30, def: 10, spd: 16 },
    ult: "strike",
    ultName: "ระบำคลื่นคม",
    look: {
      skin: skin.warm,
      hair: "#ff7aa8",
      outfit: "#1f5f7a",
      trim: "#ffd1e0",
      eyes: "#8a1f4a",
      weapon: "daggers",
      hairStyle: "bob",
    },
  },
  {
    id: "jett",
    name: "เจ็ท",
    title: "นักเวทถ่านแดง",
    element: "fire",
    role: "back",
    stars: 4,
    base: { hp: 100, atk: 33, def: 8, spd: 11 },
    ult: "blast",
    ultName: "ฝนอุกกาบาต",
    look: {
      skin: skin.deep,
      hair: "#ff9a1f",
      outfit: "#5a1e1e",
      trim: "#ffcc4d",
      eyes: "#ffcc4d",
      weapon: "staff",
      hairStyle: "wild",
    },
  },
  {
    id: "lumi",
    name: "ลูมิ",
    title: "นักบวชแสงจันทร์",
    element: "light",
    role: "back",
    stars: 5,
    base: { hp: 120, atk: 30, def: 11, spd: 13 },
    ult: "heal",
    ultName: "พรแห่งจันทรา",
    look: {
      skin: skin.fair,
      hair: "#f4f1ff",
      outfit: "#f0e6c8",
      trim: "#e0b84a",
      eyes: "#6a8cff",
      weapon: "staff",
      hairStyle: "long",
      cape: "#ffffff",
    },
  },
  {
    id: "ragna",
    name: "รัคนา",
    title: "ขุนพลเขาหิน",
    element: "earth",
    role: "front",
    stars: 5,
    base: { hp: 210, atk: 30, def: 19, spd: 10 },
    ult: "guard",
    ultName: "ปราการแผ่นดินไหว",
    look: {
      skin: skin.tan,
      hair: "#2e2a24",
      outfit: "#7a5230",
      trim: "#e3c16f",
      eyes: "#e3c16f",
      weapon: "spear",
      hairStyle: "wild",
      horns: true,
      cape: "#8a2c2c",
    },
  },
  {
    id: "yuki",
    name: "ยูกิ",
    title: "พรานหิมะ",
    element: "water",
    role: "back",
    stars: 5,
    base: { hp: 115, atk: 38, def: 10, spd: 15 },
    ult: "strike",
    ultName: "ศรน้ำแข็งพันปี",
    look: {
      skin: skin.fair,
      hair: "#bfe9ff",
      outfit: "#2d4a7a",
      trim: "#ffffff",
      eyes: "#3d9bff",
      weapon: "bow",
      hairStyle: "twin",
    },
  },
  {
    id: "kuro",
    name: "คุโระ",
    title: "ดาบสุริยคราส",
    element: "dark",
    role: "front",
    stars: 5,
    base: { hp: 160, atk: 40, def: 13, spd: 14 },
    ult: "strike",
    ultName: "คราสพิฆาต",
    look: {
      skin: skin.fair,
      hair: "#14121c",
      outfit: "#1c1a26",
      trim: "#ff3d5a",
      eyes: "#ff3d5a",
      weapon: "sword",
      hairStyle: "long",
      cape: "#2a1020",
    },
  },
  {
    id: "vael",
    name: "วาเอล",
    title: "เคานต์เข็มนาฬิกาโลหิต",
    element: "dark",
    role: "back",
    stars: 5,
    base: { hp: 140, atk: 42, def: 11, spd: 16 },
    ult: "timestop",
    ultName: "สนธยาหยุดกาล",
    look: {
      skin: skin.fair,
      hair: "#e6e2f0",
      outfit: "#3a0d1a",
      trim: "#e8c25a",
      eyes: "#ff2a40",
      weapon: "daggers",
      hairStyle: "long",
      cape: "#12080e",
    },
  },
];

export const STARTERS = ["kai", "mina", "tok", "fah"];
export const heroById = (id: string) => HEROES.find((h) => h.id === id);

export type FoeShape = "slime" | "wisp" | "golem" | "bat" | "knight";
export type Foe = {
  id: string;
  name: string;
  element: Element;
  shape: FoeShape;
  role: Role;
  base: { hp: number; atk: number; def: number; spd: number };
  color: string;
  shade: string;
  boss?: { ult: Ult; ultName: string; look?: Look };
};

export const FOES: Foe[] = [
  {
    id: "slime-w",
    name: "เมือกน้ำ",
    element: "water",
    shape: "slime",
    role: "front",
    base: { hp: 70, atk: 13, def: 6, spd: 8 },
    color: "#4fb3ff",
    shade: "#1f6fbf",
  },
  {
    id: "slime-f",
    name: "เมือกลาวา",
    element: "fire",
    shape: "slime",
    role: "front",
    base: { hp: 65, atk: 15, def: 5, spd: 9 },
    color: "#ff7a3d",
    shade: "#b33a12",
  },
  {
    id: "slime-e",
    name: "เมือกโคลน",
    element: "earth",
    shape: "slime",
    role: "front",
    base: { hp: 85, atk: 12, def: 8, spd: 7 },
    color: "#b8894f",
    shade: "#6e4f2a",
  },
  {
    id: "wisp-l",
    name: "ดวงไฟผี",
    element: "light",
    shape: "wisp",
    role: "back",
    base: { hp: 50, atk: 17, def: 4, spd: 11 },
    color: "#fff1a8",
    shade: "#d9b84a",
  },
  {
    id: "wisp-d",
    name: "วิญญาณเงา",
    element: "dark",
    shape: "wisp",
    role: "back",
    base: { hp: 55, atk: 18, def: 4, spd: 10 },
    color: "#a77bff",
    shade: "#5a33a8",
  },
  {
    id: "bat-w",
    name: "ค้างคาวลม",
    element: "wind",
    shape: "bat",
    role: "back",
    base: { hp: 48, atk: 16, def: 4, spd: 14 },
    color: "#5fd39a",
    shade: "#2a7a52",
  },
  {
    id: "golem-e",
    name: "หุ่นหิน",
    element: "earth",
    shape: "golem",
    role: "front",
    base: { hp: 120, atk: 14, def: 12, spd: 6 },
    color: "#9a8a78",
    shade: "#5c5046",
  },
  {
    id: "knight-d",
    name: "อัศวินร้าง",
    element: "dark",
    shape: "knight",
    role: "front",
    base: { hp: 100, atk: 18, def: 10, spd: 9 },
    color: "#5a5f78",
    shade: "#2f3246",
  },
];

export const BOSSES: Foe[] = [
  {
    id: "boss-mire",
    name: "ราชาโคลนบึง",
    element: "earth",
    shape: "golem",
    role: "front",
    base: { hp: 620, atk: 21, def: 13, spd: 8 },
    color: "#7f9a4a",
    shade: "#45572a",
    boss: { ult: "blast", ultName: "บึงกลืนกิน" },
  },
  {
    id: "boss-cinder",
    name: "แม่มดเถ้าถ่าน",
    element: "fire",
    shape: "knight",
    role: "front",
    base: { hp: 700, atk: 25, def: 12, spd: 11 },
    color: "#c2412c",
    shade: "#6e1d12",
    boss: {
      ult: "blast",
      ultName: "ทะเลเพลิง",
      look: {
        skin: "#f0c8b0",
        hair: "#2a1a1a",
        outfit: "#5a1414",
        trim: "#ffb02e",
        eyes: "#ffcc4d",
        weapon: "staff",
        hairStyle: "long",
        horns: true,
        cape: "#8a1f10",
      },
    },
  },
  {
    id: "boss-tempest",
    name: "เจ้าพายุปีกเขียว",
    element: "wind",
    shape: "bat",
    role: "front",
    base: { hp: 760, atk: 28, def: 12, spd: 15 },
    color: "#3fbf7f",
    shade: "#1d5f3d",
    boss: { ult: "blast", ultName: "พายุใบมีด" },
  },
  {
    id: "boss-eclipse",
    name: "ราชินีสุริยคราส",
    element: "dark",
    shape: "knight",
    role: "front",
    base: { hp: 880, atk: 31, def: 15, spd: 13 },
    color: "#2a1d40",
    shade: "#120a1f",
    boss: {
      ult: "blast",
      ultName: "ราตรีนิรันดร์",
      look: {
        skin: "#e8dcf5",
        hair: "#c8b8ff",
        outfit: "#1e1430",
        trim: "#ff3d8a",
        eyes: "#ff3d8a",
        weapon: "scythe",
        hairStyle: "long",
        horns: true,
        cape: "#3a1060",
      },
    },
  },
];

export type Chapter = {
  name: string;
  sky: [string, string, string];
  hills: [string, string];
  ground: [string, string];
  light: "sun" | "moon";
  foes: string[];
  boss: string;
};

/** 10 waves each; wave 10 is the boss */
export const CHAPTERS: Chapter[] = [
  {
    name: "บึงกกริมน้ำ",
    sky: ["#7ec8ff", "#bfe6ff", "#e8f7ff"],
    hills: ["#5fa86a", "#3e7a4c"],
    ground: ["#6fbf5a", "#4f9a40"],
    light: "sun",
    foes: ["slime-w", "slime-e", "bat-w", "golem-e"],
    boss: "boss-mire",
  },
  {
    name: "หุบผาถ่านแดง",
    sky: ["#ff8a5c", "#ffc07a", "#ffe2b0"],
    hills: ["#a2452e", "#6e2a1c"],
    ground: ["#c0694a", "#8a4430"],
    light: "sun",
    foes: ["slime-f", "golem-e", "wisp-l", "knight-d"],
    boss: "boss-cinder",
  },
  {
    name: "ยอดเขาพายุ",
    sky: ["#4a6fa8", "#8fb3d9", "#cfe3f2"],
    hills: ["#5b7d8f", "#3a5566"],
    ground: ["#7a9aa8", "#56737f"],
    light: "sun",
    foes: ["bat-w", "wisp-l", "slime-w", "knight-d"],
    boss: "boss-tempest",
  },
  {
    name: "ซากเมืองใต้จันทร์",
    sky: ["#0f1330", "#25204f", "#433a7a"],
    hills: ["#2a2350", "#1a1636"],
    ground: ["#3a3260", "#262046"],
    light: "moon",
    foes: ["wisp-d", "knight-d", "bat-w", "slime-f"],
    boss: "boss-eclipse",
  },
];

export const foeById = (id: string) => [...FOES, ...BOSSES].find((f) => f.id === id);

export const MAX_LEVEL = 60;
/** XP from level l to l+1 */
export const xpNeed = (level: number) => 50 + 25 * level;
