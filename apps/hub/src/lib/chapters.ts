/**
 * Below the house the front page goes on as a walk: his desk, the shop, the canal beside the house
 * and the water. Every section of the page stands in one of these chapters; the owner moves and
 * hides sections at /admin/content inside their chapter.
 */
export interface Chapter {
  /** the anchor on the page */
  id: string;
  title: string;
  /** where there is little room: the pill in the header, the list at /admin/content */
  short: string;
  line: string;
  /** the window that is lit in the line house (lib/house.ts) */
  room: string;
  /** keys of HUB_HOME.sections in the order they start with; the owner's own order wins */
  sections: readonly string[];
  links: readonly { href: string; label: string }[];
}

export const CHAPTERS = [
  {
    id: "desk",
    title: "ห้องทำงานของเจ้าของบ้าน",
    short: "ห้องทำงาน",
    line: "ทุกระบบในบ้านหลังนี้เขียนที่โต๊ะตัวนี้ โดยคนคนเดียว",
    room: "crocbyte",
    sections: [
      "about",
      "team",
      "skills",
      "made",
      "work-reel",
      "work",
      "lens",
      "work-tunnel",
      "shots",
      "pocket",
      "hidden-work",
      "activity",
      "rhythm",
      "codebase",
      "depth",
    ],
    links: [
      { href: "#about", label: "เกี่ยวกับผม" },
      { href: "#made", label: "ทำอะไรไปแล้วบ้าง" },
      { href: "#subsystems", label: "ผลงาน" },
      { href: "#skills", label: "ของที่ใช้ทุกวัน" },
      { href: "/crocbyte", label: "พอร์ต CrocByte" },
    ],
  },
  {
    id: "shop",
    title: "หน้าร้าน รับงาน",
    short: "หน้าร้าน",
    line: "รับทำอะไร ทำงานยังไง เคยทำงานแบบไหน และจะเริ่มคุยกันตรงไหน",
    room: "commerce",
    sections: ["banners", "services", "how", "clients", "faq", "contact"],
    links: [
      { href: "#services", label: "รับทำอะไร" },
      { href: "#how", label: "ทำงานยังไง" },
      { href: "#clients", label: "งานลูกค้า" },
      { href: "#faq", label: "คำถามที่พบบ่อย" },
      { href: "#contact", label: "ติดต่อ" },
    ],
  },
  {
    id: "canal",
    title: "ริมคลอง",
    short: "ริมคลอง",
    line: "ออกมาเดินข้างบ้าน ดูตลาดน้ำ สถานะของทุกระบบ และจระเข้ที่เฝ้าบ้าน",
    room: "hall",
    sections: ["status", "market", "where", "croc-lab", "wardrobe", "croc", "sign-off"],
    links: [
      { href: "#status", label: "สถานะระบบ" },
      { href: "#market", label: "ตลาดน้ำ" },
      { href: "#where", label: "ทำงานจากที่ไหน" },
      { href: "/updates", label: "มีอะไรใหม่" },
    ],
  },
  {
    id: "deep",
    title: "ใต้น้ำ",
    short: "ใต้น้ำ",
    line: "ก้นคลองหน้าบ้าน เหลือแค่คำขอบคุณกับทางติดต่อ",
    room: "hall",
    sections: [],
    links: [{ href: "#top", label: "กลับขึ้นไปหน้าบ้าน" }],
  },
] as const satisfies readonly Chapter[];

export type ChapterId = (typeof CHAPTERS)[number]["id"];
export type SectionKey = (typeof CHAPTERS)[number]["sections"][number];

const KEYS: readonly (readonly string[])[] = CHAPTERS.map((c) => c.sections);
const FIRST = KEYS.flat();

interface Page {
  app: string;
  page: string;
}

/** Index of the chapter a section stands in; -1 on every other page, they have no chapters. */
export const chapterAt = ({ app, page }: Page, key = "") =>
  app === "hub" && page === "home" ? KEYS.findIndex((keys) => keys.includes(key)) : -1;

/** Puts the sections of a chapter together and keeps the order they came in. */
export const byChapter = <T extends { key: string }>(page: Page, list: readonly T[]): T[] =>
  [...list].sort((a, b) => chapterAt(page, a.key) - chapterAt(page, b.key));

/** The order the page has until the owner moves something; what is in no chapter stays in front. */
export const startOrder = <T extends { key: string }>(list: readonly T[]): T[] =>
  [...list].sort((a, b) => FIRST.indexOf(a.key) - FIRST.indexOf(b.key));
