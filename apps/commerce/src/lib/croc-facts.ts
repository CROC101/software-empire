// What the croc assistant knows in commerce: the pages that exist and the order rules in market.ts,
// so it only points people to places they can open. Tags hold other words people use.
import type { CrocFact } from "@empire/ui";
import { contactEmail } from "@empire/core/subsystems";
import { CATEGORIES, type Category } from "@/lib/market";

// words people use for each category, beyond its label
const CATEGORY_WORDS: Record<Category, string> = {
  DEVELOPMENT: "ทำเว็บ ทำแอป เว็บไซต์ แอป โปรแกรม โค้ด ระบบ website app code",
  DESIGN: "ทำโลโก้ กราฟิก ปก แบนเนอร์ ui logo graphic",
  WRITING: "บทความ แปล คอนเทนต์ ภาษา article translate content",
  MARKETING: "โฆษณา ยิงแอด เพจ seo ads",
  VIDEO: "ตัดต่อ คลิป อนิเมชัน motion edit",
  AI: "ปัญญาประดิษฐ์ ข้อมูล แชตบอต data chatbot",
  OTHER: "",
};

export function crocFacts(hubUrl: string): CrocFact[] {
  return [
    {
      q: "ตลาดนี้คืออะไร",
      a: "ตลาดงานฟรีแลนซ์ จ้างแล้วโอนตรงเข้าพร้อมเพย์ของผู้ขาย ระบบไม่รับ ไม่ถือ และไม่โอนเงินของใคร",
      href: "/",
      tags: "commerce ตลาด ฟรีแลนซ์ freelance คืออะไร ทำอะไร หน้าแรก",
    },
    {
      q: "หาบริการยังไง",
      a: "หน้าบริการรวมงานที่เปิดรับอยู่ ค้นด้วยชื่อหรือเลือกหมวดได้",
      href: "/services",
      tags: "บริการ ค้นหา หางาน หาคนทำ services search",
    },
    {
      q: "จ้างงานยังไง",
      a: "เปิดบริการที่สนใจ เขียนรายละเอียดงานที่ต้องการ แล้วกดสั่งงาน ราคาล็อกตามที่ประกาศ ต้องเข้าสู่ระบบก่อน",
      href: "/services",
      tags: "จ้าง สั่งงาน สั่งซื้อ hire order ซื้อ",
    },
    {
      q: "จ่ายเงินยังไง",
      a: "ในหน้าคำสั่งซื้อ สแกน QR พร้อมเพย์ของผู้ขาย แล้วกดแจ้งโอน ผู้ขายยืนยันรับเงินแล้วงานจึงเริ่ม",
      href: "/orders",
      tags: "จ่าย ชำระ โอน พร้อมเพย์ promptpay qr แจ้งโอน pay",
    },
    {
      q: "มีค่าธรรมเนียมไหม",
      a: "ไม่มี เงินโอนตรงจากผู้ซื้อเข้าพร้อมเพย์ของผู้ขาย ไม่ผ่านระบบ",
      href: "/",
      tags: "ค่าธรรมเนียม ค่าบริการ หักเงิน fee เปอร์เซ็นต์",
    },
    {
      q: "งานที่ฉันจ้างอยู่ไหน",
      a: "หน้าคำสั่งซื้อ แท็บที่ฉันจ้าง บอกสถานะของแต่ละงาน",
      href: "/orders",
      tags: "คำสั่งซื้อ สถานะ ติดตาม งานของฉัน orders status",
    },
    {
      q: "เปิดขายงานยังไง",
      a: "หน้าขายงาน กดบริการใหม่ ใส่ชื่อ หมวด ราคา และวันส่งงาน เก็บเป็นฉบับร่างหรือเผยแพร่ได้",
      href: "/sell",
      tags: "ขาย ขายงาน เปิดบริการ ลงงาน ผู้ขาย sell seller",
    },
    {
      q: "งานที่ฉันรับอยู่ไหน",
      a: "หน้าคำสั่งซื้อ แท็บที่ฉันรับงาน ยืนยันรับเงินและส่งมอบงานได้จากตรงนั้น",
      href: "/orders?view=selling",
      tags: "รับงาน งานที่รับ ลูกค้าจ้าง ส่งมอบ ยืนยันรับเงิน selling deliver",
    },
    {
      q: "ตั้งพร้อมเพย์รับเงิน",
      a: "หน้าขายงาน ใส่เบอร์มือถือหรือเลขวอลเล็ตกับชื่อบัญชี ไม่รับเลขบัตรประชาชน ผู้ซื้อเห็น QR เฉพาะคำสั่งซื้อที่รอชำระของตัวเอง",
      href: "/sell",
      tags: "ตั้งพร้อมเพย์ รับเงิน บัญชี เบอร์ วอลเล็ต wallet",
    },
    {
      q: "รับงานและรีวิว",
      a: "พอผู้ขายส่งมอบ เปิดคำสั่งซื้อแล้วกดรับงาน จากนั้นให้ดาวและรีวิวได้",
      href: "/orders",
      tags: "ตรวจรับ รับงาน รีวิว ดาว คะแนน review rating",
    },
    {
      q: "งานมีปัญหาทำยังไง",
      a: "เปิดข้อพิพาทในหน้าคำสั่งซื้อได้ ระหว่างทำงานหรือหลังส่งมอบ ผู้ดูแลจะอ่านแล้วตัดสิน",
      href: "/orders",
      tags: "ปัญหา ข้อพิพาท ร้องเรียน โกง ไม่ส่งงาน dispute",
    },
    {
      q: "ยกเลิกคำสั่งซื้อ",
      a: "ก่อนผู้ขายยืนยันรับเงิน ยกเลิกได้ทั้งสองฝ่าย หลังจากนั้นผู้ขายยกเลิกได้จนกว่าจะส่งมอบ",
      href: "/orders",
      tags: "ยกเลิก cancel ไม่เอาแล้ว",
    },
    {
      q: "ขอเงินคืน",
      a: "เปิดข้อพิพาท ถ้าผู้ดูแลตัดสินให้คืนเงิน ผู้ขายเป็นคนโอนคืนเอง เพราะระบบไม่ได้ถือเงิน",
      href: "/orders",
      tags: "คืนเงิน refund เงินคืน",
    },
    ...(Object.entries(CATEGORIES) as [Category, string][]).map(([key, label]) => ({
      q: `บริการหมวด${label}`,
      a: `บริการทั้งหมดในหมวด${label}`,
      href: `/services?category=${key}`,
      tags: `${key.toLowerCase()} ${label} ${CATEGORY_WORDS[key]}`,
    })),
    {
      q: "ล็อกอินที่ไหน",
      a: "ล็อกอินที่ crocwork hub บัญชีเดียวใช้ได้ทุกแอป",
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
