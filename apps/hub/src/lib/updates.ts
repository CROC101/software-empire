/**
 * What shipped on the public site, newest first: /updates and its RSS feed. Plain data, written by
 * hand from the merged PRs (no client names, no prices). Add new entries at the top.
 */
export type Update = {
  /** Day it reached main, YYYY-MM-DD (Bangkok). */
  date: string;
  title: string;
  text: string;
  /** Where to see it on this site, e.g. "/work/stream". */
  href?: string;
  /** The pull request on GitHub. */
  pr?: number;
};

export const UPDATES: readonly Update[] = [
  {
    date: "2026-12-28",
    title: "บ้านจระเข้ และเข้าสู่ระบบด้วยรหัส OTP",
    text: "หน้าแรกเป็นบ้านจระเข้ เข้าสู่ระบบด้วยรหัสทางอีเมลได้ และตั้งรหัสผ่านใหม่เองได้",
    href: "/",
  },
  {
    date: "2026-12-26",
    title: "เข้าสู่ระบบด้วย Google",
    text: "หน้าเข้าสู่ระบบมีปุ่มใช้บัญชี Google",
    href: "/login",
  },
  {
    date: "2026-12-25",
    title: "ฟ้าในแอปตามเวลาและฤดูจริง",
    text: "ฉากของทุกแอปเปลี่ยนตามเวลา ฤดู และเทศกาลจริง และ Tarot มีโต๊ะกลางคืนให้สับ ตัด และจั่วไพ่เอง",
  },
  {
    date: "2026-12-24",
    title: "CrocNotes เขียนและทำงานร่วมกันได้มากขึ้น",
    text: "แก้เอกสารพร้อมกัน ปักความเห็นบนหน้า ดูประวัติรุ่น และอัดเสียงบรรยายแล้วถอดเป็นข้อความลงโน้ต",
  },
  {
    date: "2026-12-03",
    title: "ไกด์ช่วยปิดเอฟเฟกต์บนเครื่องที่กระตุก",
    text: "ถ้าเครื่องดูช้า ไกด์ของเว็บจะบอกและมีปุ่มปิดเอฟเฟกต์ในคลิกเดียว ไม่ถามถ้าคุณปิดไว้แล้วหรือตั้งลดการเคลื่อนไหวไว้",
    href: "/",
    pr: 216,
  },
  {
    date: "2026-12-03",
    title: "จัดหน้าแรกใหม่ เหลือ 12 ส่วน",
    text: "รวมส่วนที่ซ้ำกันและตัดของที่ไม่ได้บอกอะไรออก หน้าแรกสั้นลงและอ่านจบง่ายขึ้น",
    href: "/",
    pr: 215,
  },
  {
    date: "2026-12-03",
    title: "ค้นหาที่จำได้ว่าคุณเปิดอะไรบ่อย",
    text: "ช่องค้นหาในปุ่มเก้าจุดเรียนรู้จากสิ่งที่คุณพิมพ์และเปิด แล้วเติมคำให้ ข้อมูลอยู่ในเครื่องของคุณเท่านั้น",
    href: "/",
    pr: 205,
  },
  {
    date: "2026-12-03",
    title: "หน้าเล่าเบื้องหลังของทุกแอป",
    text: "แต่ละแอปมีหน้าของตัวเอง บอกว่าทำอะไร สร้างด้วยอะไร พร้อมภาพหน้าจอจริง",
    href: "/work/community",
    pr: 204,
  },
  {
    date: "2026-12-03",
    title: "Community เปิดให้ทุกคน หน้าตาแบบ Instagram",
    text: "ฟีดรูปแบบตาราง แถบข้าง และห้องสนทนาสำหรับคนทั่วไป ไม่จำกัดแค่ในมหาวิทยาลัย",
    href: "/work/community",
    pr: 209,
  },
  {
    date: "2026-12-03",
    title: "ทัวร์นำชมเว็บ",
    text: "ครั้งแรกที่เข้ามา มีทัวร์สั้น ๆ ชี้ให้ดูแต่ละส่วน ข้ามได้ และเล่นซ้ำได้ทุกเมื่อ",
    href: "/",
    pr: 203,
  },
  {
    date: "2026-12-03",
    title: "หน้าเรซูเม่ พร้อมประวัติการเรียนและไทม์ไลน์งาน",
    text: "รวมการศึกษาและสิ่งที่สร้างมาไว้ในหน้าเดียว",
    href: "/crocbyte/resume",
    pr: 202,
  },
  {
    date: "2026-12-03",
    title: "แบนเนอร์ผลงานและหน้าสำหรับบริษัท",
    text: "แบนเนอร์และแถบข่าวใต้ภาพแรก งานรับจ้างแยกตามประเภท (บอกแค่จำนวน) ส่วนสำหรับบริษัทที่หน้า crocbyte และ SEO ให้ค้นเจอง่ายขึ้น",
    href: "/",
    pr: 201,
  },
  {
    date: "2026-12-01",
    title: "หลังบ้านปลอดภัยขึ้น",
    text: "สิทธิ์ผู้ดูแลต้องยืนยันตัวตนสองชั้น ทุกการแก้ไขถูกบันทึกและย้อนกลับได้ ไม่ได้ใช้งาน 30 นาทีจะออกจากระบบเอง",
    pr: 170,
  },
  {
    date: "2026-11-22",
    title: "โลโก้แอปที่เปลี่ยนตามโหมดสว่างและมืด",
    text: "โลโก้ของทุกแอปมีสองแบบ สลับเองตามธีมที่เลือก",
    href: "/",
    pr: 156,
  },
  {
    date: "2026-11-21",
    title: "คลังฟอนต์ไทยใน Design Registry",
    text: "ค้นฟอนต์ไทยจาก f0nt.com ได้ในที่เดียว แยกเมนูฟอนต์ไทยและอังกฤษ",
    href: "/work/design",
    pr: 153,
  },
];

/** The item's anchor on /updates (and its search id). */
export const updateId = (u: Update) => (u.pr ? `pr-${String(u.pr)}` : `d-${u.date}`);

const escape = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
  );

const REPO = "https://github.com/CROC101/software-empire";

/** RSS 2.0 feed of the updates; links are absolute on `site`. */
export function rss(site: string, list: readonly Update[] = UPDATES): string {
  const items = list.map((u) => {
    const own = `${site}/updates#${updateId(u)}`;
    const link = u.href ? `${site}${u.href}` : own;
    // several items can share a page, so the guid is the PR (or the item's anchor)
    const guid = u.pr ? `${REPO}/pull/${String(u.pr)}` : own;
    return [
      "<item>",
      `<title>${escape(u.title)}</title>`,
      `<link>${escape(link)}</link>`,
      `<guid isPermaLink="${u.pr ? "true" : "false"}">${escape(guid)}</guid>`,
      `<pubDate>${new Date(`${u.date}T12:00:00+07:00`).toUTCString()}</pubDate>`,
      `<description>${escape(u.text)}</description>`,
      "</item>",
    ].join("");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0"><channel>',
    "<title>มีอะไรใหม่ · crocwork studio</title>",
    `<link>${escape(`${site}/updates`)}</link>`,
    "<description>งานที่เพิ่งขึ้นเว็บ ล่าสุดก่อน</description>",
    "<language>th</language>",
    ...items,
    "</channel></rss>",
  ].join("\n");
}
