// What the croc assistant knows in tarot: the spreads (from SPREADS, so names and prices never
// drift from what the database charges) plus how coins, check-in and reminders work.
import type { CrocFact } from "@empire/ui";
import { contactEmail } from "@empire/core/subsystems";
import { SPREADS } from "./reading";

// words people use for each spread, beyond its label
const SPREAD_WORDS: Record<keyof typeof SPREADS, string> = {
  one: "ใบเดียว ไพ่ใบเดียว สั้น ๆ one card",
  three: "สามใบ 3 ใบ อดีต ปัจจุบัน อนาคต three",
  yesno: "ใช่ไหม ใช่หรือไม่ ใช่ไม่ใช่ yes no",
  love: "ความรัก แฟน คนรัก เนื้อคู่ love",
  celtic: "เซลติก celtic 10 ใบ ละเอียด ลึก",
};

const price = (cost: number) => (cost > 0 ? `ใช้ ${String(cost)} เหรียญ` : "ฟรี");

export function crocFacts(hubUrl: string): CrocFact[] {
  return [
    {
      q: "ไพ่ประจำวัน",
      a: "หน้าแรกเปิดไพ่ประจำวันให้หนึ่งใบ พร้อมความหมาย กดดูได้ทุกวัน",
      href: "/",
      tags: "ไพ่ประจำวัน วันนี้ ดวงวันนี้ daily today",
    },
    {
      q: "อ่านไพ่ยังไง",
      a: "ไปที่อ่านไพ่ เลือกกระดานกับหัวข้อ ตั้งคำถามในใจ สับไพ่ แล้วแตะเปิดทีละใบ",
      href: "/read",
      tags: "อ่านไพ่ ดูดวง ดูไพ่ เปิดไพ่ สับไพ่ เริ่ม read",
    },
    ...Object.entries(SPREADS).map(([id, s]) => ({
      q: s.label,
      a: `${s.blurb} ${price(s.cost)}`,
      href: `/read?spread=${id}`,
      tags: `${s.label} ${SPREAD_WORDS[id as keyof typeof SPREADS]}`,
    })),
    {
      q: "ได้เหรียญยังไง",
      a: "เช็กอินที่หน้าแรกวันละครั้ง ได้ 10 เหรียญ เช็กอินติดกันครบ 7 วันได้ 30 เหรียญ ต้องล็อกอินก่อน",
      href: "/",
      tags: "เหรียญ เช็กอิน รับเหรียญ สะสม เหรียญไม่พอ coin check in",
    },
    {
      q: "กระดานไหนใช้กี่เหรียญ",
      a: Object.values(SPREADS)
        .map((s) => `${s.label} ${price(s.cost)}`)
        .join(", "),
      href: "/read",
      tags: "กระดานไหน กี่เหรียญ ราคา ค่าเปิด ใช้เหรียญ price cost",
    },
    {
      q: "ไพ่ประจำราศี",
      a: "หน้าราศีเปิดไพ่ประจำราศีวันนี้ตามวันเกิดของคุณ",
      href: "/zodiac",
      tags: "ราศี ดวงราศี วันเกิด zodiac",
    },
    {
      q: "ดูประวัติการอ่านไพ่",
      a: "ล็อกอินแล้วทุกครั้งที่อ่านไพ่ถูกเก็บไว้ในประวัติ ย้อนดูได้",
      href: "/history",
      tags: "ประวัติ ย้อนหลัง ที่เคยอ่าน history",
    },
    {
      q: "แจ้งเตือนตอนเช้า",
      a: "เปิดได้ที่หน้าฉัน เตือนทุกเช้า 8 โมงให้มาเปิดไพ่และเช็กอิน บน iPhone ต้องเพิ่มเว็บไปที่หน้าจอโฮมก่อน",
      href: "/me",
      tags: "แจ้งเตือน เตือน ตอนเช้า push notification iphone",
    },
    {
      q: "แก้ชื่อเล่นหรือวันเกิด",
      a: "หน้าฉันแก้ชื่อเล่น วันเกิด และเพศได้",
      href: "/me",
      tags: "โปรไฟล์ ชื่อเล่น วันเกิด เพศ แก้ไข profile",
    },
    {
      q: "ล็อกอินที่ไหน",
      a: "ล็อกอินที่ crocwork hub บัญชีเดียวใช้ได้ทุกแอป อ่านไพ่ฟรีได้โดยไม่ต้องล็อกอิน",
      href: `${hubUrl}/login`,
      tags: "ล็อกอิน เข้าสู่ระบบ สมัคร บัญชี login sign in",
    },
    {
      q: "ติดต่อเจ้าของยังไง",
      a: `ส่งอีเมลมาที่ ${contactEmail}`,
      href: `${hubUrl}/#contact`,
      tags: "ติดต่อ อีเมล แจ้งปัญหา บั๊ก contact email bug รายงาน",
    },
  ];
}
