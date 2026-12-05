// What the croc assistant knows: built only from data the site already shows, so it never
// says anything the pages do not. Tags are extra words people type for the same question.
import type { CrocFact } from "@empire/ui/components/croc-assistant";
import { contactEmail, contacts } from "@empire/core/subsystems";
import { FAQ } from "@/lib/faq";
import { EDUCATION, SKILL_GROUPS } from "@/lib/profile";
import { OWNER } from "@/lib/seo";
import { subsystems } from "@/lib/subsystems";
import { WORK } from "@/lib/work";

// other words people use for each FAQ question
const FAQ_TAGS: Record<string, string> = {
  คิดราคายังไง: "ราคา เท่าไหร่ ค่าจ้าง งบ ค่าใช้จ่าย จ่าย price cost",
  ใช้เวลานานแค่ไหน: "เวลา กี่วัน กี่เดือน นาน เสร็จเมื่อไหร่ time",
  โค้ดเป็นของใคร: "โค้ด ซอร์ส source repo ลิขสิทธิ์",
  รับระบบที่คนอื่นทำไว้ไหม: "ระบบเก่า แก้ต่อ ดูแลต่อ legacy",
  ทำไมเชื่อได้ว่าคนเดียวทำทันจริง: "คนเดียว เชื่อได้ ทีม ทันไหม",
};

export const CROC_FACTS: readonly CrocFact[] = [
  {
    q: "เจ้าของเว็บคือใคร",
    a: `${OWNER.thaiName} (${OWNER.nickname}) นักศึกษา${OWNER.major} ${OWNER.school} ปี ${String(OWNER.year)} อยู่${OWNER.city} ทำทุกระบบในเว็บนี้คนเดียว`,
    href: "/crocbyte",
    tags: "ใคร ชื่อ แนะนำตัว ประวัติ เจ้าของ แจ๊ค about who",
  },
  {
    q: "ติดต่อยังไง",
    a: `ส่งอีเมลมาที่ ${contactEmail} หรือทัก ${contacts
      .filter((c) => c.icon !== "gmail")
      .map((c) => c.label)
      .join(", ")}`,
    href: "#contact",
    tags: "ติดต่อ อีเมล จ้าง ทัก เบอร์ คุย contact email hire",
  },
  ...FAQ.map(([q, a]) => ({ q, a, href: "#faq", tags: FAQ_TAGS[q] })),
  {
    q: "เรียนที่ไหน",
    a: EDUCATION.map((e) => `${e.level} ${e.place}`).join(" · "),
    href: "/crocbyte",
    tags: "การศึกษา เรียน โรงเรียน มหาลัย มหาวิทยาลัย แม่โจ้ education school",
  },
  {
    q: "ใช้เครื่องมืออะไรบ้าง",
    a: SKILL_GROUPS.map((g) => `${g.group}: ${g.items.join(", ")}`).join(" · "),
    href: "/crocbyte",
    tags: "ทักษะ ภาษา stack เทคโนโลยี เครื่องมือ skill tech",
  },
  {
    q: "มีระบบอะไรบ้าง",
    a: subsystems.map((s) => s.name).join(", "),
    href: "#subsystems",
    tags: "ระบบ แอป ทั้งหมด apps",
  },
  ...subsystems.map((s) => ({
    q: `${s.name} คืออะไร`,
    a: s.summary,
    href: `/go/${s.slug}`,
    tags: `${s.slug} ${s.name}`,
  })),
  ...WORK.map((w) => ({
    q: `ผลงาน ${w.title} ทำยังไง`,
    a: `${w.pitch} ทำด้วย ${w.stack.join(", ")}`,
    href: `/work/${w.slug}`,
    tags: `${w.slug} ${w.tag} ผลงาน เคส`,
  })),
];
