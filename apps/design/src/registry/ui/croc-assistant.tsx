"use client";

import { CrocAssistant } from "@empire/ui/components/croc-assistant";

const FACTS = [
  {
    q: "คิดราคายังไง",
    a: "คิดเป็นก้อนตามขอบเขตที่ตกลงกันก่อนเริ่ม ไม่คิดรายชั่วโมง",
    tags: "ราคา งบ เท่าไหร่",
  },
  {
    q: "ใช้เวลานานแค่ไหน",
    a: "MVP ส่วนใหญ่ 4–8 สัปดาห์ ส่งให้ลองตั้งแต่สัปดาห์แรก ๆ",
    tags: "เวลา กี่วัน นาน",
  },
  { q: "ติดต่อยังไง", a: "ส่งอีเมลหรือทักช่องทางด้านล่างของหน้าได้เลย", tags: "ติดต่อ อีเมล จ้าง" },
];

/** The croc assistant, pinned inside the preview instead of the page corner. */
export default function CrocAssistantDemo({ greeting }: { greeting?: string }) {
  return (
    <div className="relative size-full min-h-[36rem] [transform:translateZ(0)]">
      <CrocAssistant facts={FACTS} greeting={greeting || undefined} contactHref="#" />
    </div>
  );
}
