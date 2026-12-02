import "server-only";
import { readCms, resolveCms, type CmsPage } from "@empire/core/cms";
import { SUBSYSTEM_PAGES } from "@empire/core/cms-pages";
import { subsystems } from "@empire/core/subsystems";
import { env } from "@/lib/env";

/** Cache tag of every CMS read; the admin's save calls updateTag(CMS_TAG). */
export const CMS_TAG = "cms";

// the hub's home page, top to bottom; keys match the render map in app/page.tsx
const HOME_SECTIONS: [key: string, label: string][] = [
  ["depth", "ความลึกของระบบ"],
  ["croc", "โปสเตอร์ CROCWORK (จระเข้)"],
  ["about", "เกี่ยวกับผม"],
  ["work-reel", "ภาพหน้าจอเดสก์ท็อป"],
  ["work", "ผลงาน"],
  ["work-tunnel", "บินเข้าไปในงาน"],
  ["shots", "หน้าจอจริง"],
  ["laptop", "แล็ปท็อป"],
  ["pocket", "ในกระเป๋า"],
  ["hidden-work", "งานที่มองไม่เห็น"],
  ["skills", "ทักษะ"],
  ["activity", "กราฟกิจกรรม"],
  ["rhythm", "จังหวะการทำงาน"],
  ["codebase", "ขนาดโค้ด"],
  ["services", "รับทำ"],
  ["how", "ทำงานยังไง"],
  ["team", "ทีม"],
  ["wardrobe", "ตู้เสื้อผ้า (บทบาท)"],
  ["faq", "คำถามที่พบบ่อย"],
  ["where", "อยู่ที่ไหน"],
  ["contact", "ติดต่อ"],
  ["sign-off", "ลายเซ็นท้ายหน้า"],
];

export const HUB_HOME: CmsPage = {
  app: "hub",
  page: "home",
  label: "หน้าแรก",
  sections: [
    {
      key: "hero",
      label: "ส่วนบนสุด",
      movable: false,
      fields: {
        line1: { kind: "text", label: "หัวข้อ บรรทัด 1", default: "ระบบที่ผมสร้าง" },
        line2: { kind: "text", label: "หัวข้อ บรรทัด 2", default: "ทำงานได้จริง" },
        last: { kind: "text", label: "คำหลังสวิตช์ตรวจระบบ", default: "พิสูจน์ได้" },
        cta: { kind: "text", label: "ปุ่มหลัก", default: "ดูผลงาน" },
        promise: {
          kind: "text",
          label: "ป้ายข้อเท็จจริงอันสุดท้าย",
          default: "ล็อกอินครั้งเดียว ใช้ได้ทุกระบบ",
        },
      },
    },
    { key: "lens", label: "เลนส์โค้ง (ระบบย่อยบนมือถือ)" },
    {
      key: "status",
      label: "สถานะระบบ",
      fields: {
        title1: { kind: "text", label: "หัวข้อ บรรทัด 1", default: "ระบบที่ผมทำ" },
        title2: { kind: "text", label: "หัวข้อ บรรทัด 2 (สีฟ้า)", default: "ยังรันอยู่ตอนนี้" },
        intro: {
          kind: "text",
          label: "คำอธิบาย",
          multiline: true,
          default:
            "คนที่คุยงานกับคุณ คือคนที่เขียนโค้ดเอง ตัวเลขข้าง ๆ ไม่ได้แต่ง ดึงจากระบบกับ repo จริง",
        },
        rounds: { kind: "number", label: "จำนวนรอบที่ทำ Community", default: 7 },
      },
    },
    ...HOME_SECTIONS.map(([key, label]) => ({ key, label })),
  ],
};

export const HUB_SUBSYSTEMS: CmsPage = {
  app: "hub",
  page: "subsystems",
  label: "การ์ดระบบย่อย",
  sections: subsystems.map((s) => ({
    key: s.slug,
    label: s.name,
    movable: false,
    fields: { summary: { kind: "text", label: "คำโปรย", multiline: true, default: s.summary } },
  })),
};

// multiline fields marked "one per line" are split on newlines by the page
export const HUB_CROCBYTE: CmsPage = {
  app: "hub",
  page: "crocbyte",
  label: "CrocByte (พอร์ตโฟลิโอ)",
  sections: [
    {
      key: "intro",
      label: "ส่วนบนสุด",
      movable: false,
      fields: {
        status: { kind: "text", label: "ป้ายสถานะ", default: "Open for work" },
        place: { kind: "text", label: "เมือง", default: "Bangkok" },
        headline: {
          kind: "text",
          label: "หัวข้อ (บรรทัดละท่อน)",
          multiline: true,
          default: "ออกแบบเป็น\nเขียนโค้ดได้\nแล้วส่งงานจนมีคนใช้",
        },
        description: {
          kind: "text",
          label: "คำอธิบาย",
          multiline: true,
          default:
            "ผมทำ crocwork คนเดียวทั้งระบบ ตั้งแต่หน้าจอ ฐานข้อมูล ไปจนถึงขึ้นระบบจริง หนังสือข้าง ๆ คือระบบย่อยที่เปิดใช้อยู่",
        },
      },
    },
    {
      key: "letter",
      label: "จดหมายถึงลูกค้า",
      movable: false,
      fields: {
        greeting: { kind: "text", label: "คำขึ้นต้น", default: "ถึงคุณที่กำลังจะจ้างผม" },
        messages: {
          kind: "text",
          label: "คำสัญญา (บรรทัดละข้อ)",
          multiline: true,
          default: [
            "ผมจะตอบข้อความภายใน 1 วันทำการ",
            "ผมจะบอกว่าควรเริ่มตรงไหนให้พอกับงบ",
            "ทุกงานผ่าน lint typecheck test และ build ก่อนถึงมือคุณ",
            "คุยกับผมได้ทั้งไทยและ English",
          ].join("\n"),
        },
      },
    },
    {
      key: "channels",
      label: "ช่องทางติดต่อ",
      movable: false,
      fields: {
        title1: { kind: "text", label: "หัวข้อ", default: "ทักผมได้" },
        title2: { kind: "text", label: "หัวข้อ (สีฟ้า)", default: "ทุกช่องทาง" },
      },
    },
  ],
};

/** Every page the admin can edit; a subsystem lists its pages in @empire/core/cms-pages. */
export const CMS_PAGES: CmsPage[] = [HUB_HOME, HUB_SUBSYSTEMS, HUB_CROCBYTE, ...SUBSYSTEM_PAGES];

/** One page's content: cached until the admin saves; defaults when the database is down. */
export async function getContent(page: CmsPage) {
  const rows = await readCms(env, page.app, page.page, {
    cache: "force-cache",
    next: { tags: [CMS_TAG] },
  });
  return resolveCms(page, rows);
}
