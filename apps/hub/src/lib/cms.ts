import "server-only";
import { readCms, resolveCms, type CmsPage } from "@empire/core/cms";
import { SUBSYSTEM_PAGES } from "@empire/core/cms-pages";
import { subsystems } from "@empire/core/subsystems";
import { startOrder, type SectionKey } from "@/lib/chapters";
import { env } from "@/lib/env";

/** Cache tag of every CMS read; the admin's save calls updateTag(CMS_TAG). */
export const CMS_TAG = "cms";

/** Slides in the banner section; fields banners.s<n>tag / title / text / link. */
export const BANNER_SLIDES = 5;

const SYSTEMS = String(subsystems.length);

// the hub's home page; keys match the render map in app/page.tsx, lib/chapters.ts has the order
const HOME_SECTIONS: [key: SectionKey, label: string][] = [
  ["depth", "ความลึกของระบบ"],
  ["croc", "โปสเตอร์ CROCWORK (จระเข้)"],
  ["about", "เกี่ยวกับผม"],
  ["made", "ทำอะไรไปแล้วบ้าง (พรีวิวงาน)"],
  ["work-reel", "ภาพหน้าจอเดสก์ท็อป"],
  ["work", "ผลงาน"],
  ["market", "ตลาดน้ำ (ทุกระบบ)"],
  ["clients", "งานลูกค้า (แยกตามประเภท)"],
  ["croc-lab", "จระเข้ประจำสตูดิโอ (สติกเกอร์)"],
  ["work-tunnel", "บินเข้าไปในงาน"],
  ["shots", "หน้าจอจริง"],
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
  sections: startOrder<CmsPage["sections"][number]>([
    {
      key: "hero",
      label: "ส่วนบนสุด",
      movable: false,
      fields: {
        line1: { kind: "text", label: "หัวข้อ บรรทัด 1", default: `บ้านนี้มี ${SYSTEMS} ห้อง` },
        line2: { kind: "text", label: "หัวข้อ บรรทัด 2", default: "ลองใช้ได้จริง" },
        last: { kind: "text", label: "คำหลังสวิตช์ตรวจระบบ", default: "พิสูจน์ได้" },
        cta: { kind: "text", label: "ปุ่มหลัก", default: "เดินเข้าบ้าน" },
        promise: {
          kind: "text",
          label: "ข้อความใต้หัวข้อ",
          multiline: true,
          default: "ระบบที่ผมสร้างทำงานได้จริง ห้องละหนึ่งระบบ\nล็อกอินครั้งเดียว ใช้ได้ทุกระบบ",
        },
      },
    },
    {
      key: "banners",
      label: "แบนเนอร์สไลด์ + แถบข่าววิ่ง",
      fields: {
        s1tag: { kind: "text", label: "แบนเนอร์ 1 ป้าย", default: "รับงาน" },
        s1title: { kind: "text", label: "แบนเนอร์ 1 หัวข้อ", default: "เปิดรับงานฟรีแลนซ์" },
        s1text: {
          kind: "text",
          label: "แบนเนอร์ 1 ข้อความ",
          multiline: true,
          default:
            "เว็บไซต์ เว็บแอป ออกแบบ UX/UI กราฟิก โปสเตอร์ เขียนโปรแกรมตามโจทย์ งานออนไลน์ส่วนใหญ่ผมทำได้ เล่างานมาก่อน ประเมินให้ฟรี",
        },
        s1link: {
          kind: "link",
          label: "แบนเนอร์ 1 ปุ่ม",
          default: { label: "คุยงานกับผม", href: "#contact" },
        },
        s2tag: { kind: "text", label: "แบนเนอร์ 2 ป้าย", default: "ผลงานเด่น" },
        s2title: {
          kind: "text",
          label: "แบนเนอร์ 2 หัวข้อ",
          default: `${SYSTEMS} ระบบ ล็อกอินครั้งเดียว`,
        },
        s2text: {
          kind: "text",
          label: "แบนเนอร์ 2 ข้อความ",
          multiline: true,
          default:
            "ตลาดฟรีแลนซ์ แชต เครื่องมือ 123 ตัว โปรแกรมกราฟิก ทำเองคนเดียวตั้งแต่ฐานข้อมูลจนถึงหน้าจอ",
        },
        s2link: {
          kind: "link",
          label: "แบนเนอร์ 2 ปุ่ม",
          default: { label: "ดูผลงาน", href: "#subsystems" },
        },
        s3tag: { kind: "text", label: "แบนเนอร์ 3 ป้าย", default: "งานลูกค้า" },
        s3title: {
          kind: "text",
          label: "แบนเนอร์ 3 หัวข้อ",
          default: "เว็บร้านค้า กราฟิก ไปจนถึงงานเกม",
        },
        s3text: {
          kind: "text",
          label: "แบนเนอร์ 3 ข้อความ",
          multiline: true,
          default: "งานที่ทำให้ลูกค้าจริงมีหลายแบบ ผมแยกตามประเภทไว้ให้ดูด้านล่าง",
        },
        s3link: {
          kind: "link",
          label: "แบนเนอร์ 3 ปุ่ม",
          default: { label: "ดูงานลูกค้า", href: "#clients" },
        },
        s4tag: { kind: "text", label: "แบนเนอร์ 4 ป้าย", default: "สำหรับบริษัท" },
        s4title: { kind: "text", label: "แบนเนอร์ 4 หัวข้อ", default: "หาที่ฝึกงานและงานสาย Web" },
        s4text: {
          kind: "text",
          label: "แบนเนอร์ 4 ข้อความ",
          multiline: true,
          default:
            "นักศึกษาวิทยาการคอมพิวเตอร์ ม.แม่โจ้ เขียนเว็บได้ทั้งระบบ ประวัติย่อกับทักษะอยู่ที่หน้า CrocByte",
        },
        s4link: {
          kind: "link",
          label: "แบนเนอร์ 4 ปุ่ม",
          default: { label: "ดูประวัติย่อ", href: "/crocbyte#for-companies" },
        },
        s5tag: { kind: "text", label: "แบนเนอร์ 5 ป้าย", default: "อัปเดต" },
        s5title: {
          kind: "text",
          label: "แบนเนอร์ 5 หัวข้อ",
          default: "หลังบ้านที่ผมทำเอง",
        },
        s5text: {
          kind: "text",
          label: "แบนเนอร์ 5 ข้อความ",
          multiline: true,
          default:
            "มีระบบแก้เนื้อหาหน้าเว็บ สวิตช์ฟีเจอร์ และสำรองข้อมูลอัตโนมัติ ทุกอย่างรันบนแพ็กเกจฟรี",
        },
        s5link: {
          kind: "link",
          label: "แบนเนอร์ 5 ปุ่ม",
          default: { label: "ดูสถานะระบบ", href: "#status" },
        },
        ticker: {
          kind: "text",
          label: "แถบข่าววิ่ง (บรรทัดละหนึ่งข่าว)",
          multiline: true,
          default:
            "เปิดรับงานฟรีแลนซ์ ทักได้ทุกช่องทาง\nรับทำเว็บไซต์ เว็บแอป และระบบหลังบ้าน\nออกแบบ UX/UI ใน Figma\nโปสเตอร์ แบนเนอร์ การ์ด งานกราฟิก\nเขียนโปรแกรม Java และ TypeScript ตามโจทย์\nมองหาที่ฝึกงานและงานประจำสาย Web\nใหม่: หลังบ้านแก้เนื้อหาเว็บได้เองแล้ว",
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
  ]),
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
        place: { kind: "text", label: "เมือง", default: "Chiang Mai" },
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
            "ผมทำ crocwork คนเดียวทั้งระบบ ตั้งแต่หน้าจอ ฐานข้อมูล ไปจนถึงขึ้นระบบจริง ทุกห้องในบ้านหลังนี้คือระบบย่อยที่เปิดใช้อยู่",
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
