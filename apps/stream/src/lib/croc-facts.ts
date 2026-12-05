// What the croc assistant knows in stream: the launcher's tools (passed in, so the list never
// drifts from the tiles) plus how the player, rooms and search behave. Tags hold other words people use.
import type { CrocFact } from "@empire/ui";
import { contactEmail } from "@empire/core/subsystems";

type Tool = { to: string; label: string; blurb: string };

// words people use for each tool, beyond its label
const TOOL_WORDS: Record<string, string> = {
  "/videos": "วิดีโอ คลิป ดูคลิป หมวด video clip",
  "/movies": "หนัง ดูหนัง ภาพยนตร์ หนังเต็มเรื่อง movie film",
  "/music": "เพลง ฟังเพลง เพลย์ลิสต์ ศิลปิน music song playlist",
  "/shorts": "คลิปสั้น shorts แนวตั้ง ปัด reels",
  "/tube": "youtube ยูทูบ หน้าแรก ชิป แถบข้าง",
};

export function crocFacts(hubUrl: string, tools: readonly Tool[]): CrocFact[] {
  return [
    {
      q: "stream คืออะไร",
      a: "รวมหนัง เพลง และคลิปจาก YouTube ทางการ เลือกเครื่องมือตามวิธีที่อยากดู ที่ดูค้างไว้กับเครื่องเล่นใช้ร่วมกันทุกอัน",
      href: "/",
      tags: "stream สตรีม ทำอะไร เครื่องมือ หน้าแรก",
    },
    ...tools.map((t) => ({
      q: `เปิด${t.label}`,
      a: t.blurb,
      href: t.to,
      tags: `${t.label} ${TOOL_WORDS[t.to] ?? ""}`,
    })),
    {
      q: "ดูพร้อมเพื่อนยังไง",
      a: "เปิดคลิปในเครื่องมือไหนก็ได้ กดปุ่มดูพร้อมเพื่อนในเครื่องเล่น แล้วส่งลิงก์ห้องให้เพื่อน ทุกคนเล่น หยุด และเลื่อนไปพร้อมกัน ต้องล็อกอินก่อน",
      tags: "ดูพร้อมเพื่อน ดูด้วยกัน ห้อง เพื่อน แชร์ลิงก์ watch together room party",
    },
    {
      q: "ดูต่อจากที่ค้างไว้",
      a: "เครื่องเล่นจำว่าดูถึงไหนเมื่อล็อกอินอยู่ เปิดคลิปเดิมแล้วเล่นต่อจากตรงนั้น ใน Tube กดชิปดูค้างเพื่อดูรายการ",
      href: "/tube",
      tags: "ดูค้าง ดูต่อ ค้างไว้ ประวัติ resume continue history",
    },
    {
      q: "ค้นหาคลิปยังไง",
      a: "ในแต่ละเครื่องมือมีช่องค้นหาด้านบน ค้นเฉพาะในเครื่องมือนั้น",
      tags: "ค้นหา หาคลิป หาเพลง หาหนัง search",
    },
    {
      q: "ทางลัด Ctrl K",
      a: "กด Ctrl K แล้วพิมพ์ชื่อเครื่องมือหรือระบบที่อยากไป มันจำว่าคุณเปิดอะไรบ่อย",
      tags: "ทางลัด คีย์ลัด ctrl k ไปหน้า shortcut",
    },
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
