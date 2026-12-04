import { GUIDE_EVENT } from "@empire/core/guide";
import { SiteGuide, type GuideStep } from "@empire/ui";
import { env } from "@/lib/env";

const STEPS: GuideStep[] = [
  {
    title: "ชุมชนของ crocwork",
    body: "โพสต์รูป คลิปสั้น แชท ห้องเสียง และนัดประชุม อยู่ในที่เดียว ผมจะพาดูทีละจุด กดข้ามได้ตลอด",
  },
  {
    target: ['[aria-label="สร้าง"]'],
    title: "โพสต์ใหม่",
    body: "แชร์รูป คลิปสั้น หรือเปิดห้องแชทใหม่จากปุ่มนี้",
  },
  {
    target: ['aside[aria-label="เมนูหลัก"] nav', 'nav[aria-label="เมนูหลัก"]'],
    title: "ทุกโหมดอยู่ตรงนี้",
    body: "ฟีด สำรวจ Reels ข้อความ และห้อง ห่างแค่คลิกเดียวจากทุกหน้า",
  },
  {
    target: [".lgn-launch"],
    title: "ทางลัด Ctrl K",
    body: "พิมพ์ชื่อหน้า คน หรือแอปอื่นของ crocwork มันจำว่าคุณไปไหนบ่อย แล้วยกขึ้นมาให้ก่อน",
  },
  {
    target: ['button[aria-label="สำรวจระบบอื่นใน hub"]'],
    title: "ระบบอื่นกับธีม",
    body: "กลับ hub ข้ามไปแอปอื่น และสลับธีมมืดสว่างได้ที่ปุ่มนี้",
  },
  {
    target: ['[data-guide="help"]', 'button[aria-label="เมนูเพิ่มเติม"]'],
    title: "ดูซ้ำได้ตลอด",
    body: "ลืมตรงไหน กดวิธีใช้เว็บนี้ (บนมือถืออยู่ในเมนูเพิ่มเติม) ผมจะพาดูใหม่ตั้งแต่ต้น",
  },
];

export const openGuide = () => dispatchEvent(new Event(GUIDE_EVENT));

export function CommunityGuide() {
  return <SiteGuide steps={STEPS} cookieDomain={env.supabase.cookieDomain} />;
}
