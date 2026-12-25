"use client";

import { LaptopPreview, type LaptopStep } from "@empire/ui";

const STEPS: readonly LaptopStep[] = [
  {
    src: "/previews/hub.webp",
    title: "หน้าแรกของสตูดิโอ",
    description: "ผลงาน บริการ และสถานะของทุกระบบอยู่ในหน้าเดียว",
    label: "Hub",
    color: "var(--em-blue-500)",
  },
  {
    src: "/previews/community.webp",
    title: "คุยกันเป็นห้อง",
    description: "แชต โพสต์ และห้องประชุมใช้บัญชีเดียวกัน",
    label: "Community",
    color: "var(--em-violet-600)",
  },
  {
    src: "/previews/canva.webp",
    title: "วาดงานบนผืนเดียว",
    description: "ข้อความ รูป และรูปทรงบนหน้างานที่ซูมได้",
    label: "Empire Canvas",
    color: "var(--em-coral-500)",
  },
  {
    src: "/previews/tarot.webp",
    title: "เปิดไพ่แล้วอ่านคำทำนาย",
    description: "เลือกไพ่จากสำรับแล้วเก็บผลไว้ดูย้อนหลัง",
    label: "crocwork tarot",
    color: "var(--em-fuchsia-500)",
  },
];

export default function Part() {
  return (
    <LaptopPreview
      title="เปิดบนโน้ตบุ๊ก หน้าตาแบบนี้"
      subtitle="เลื่อนลงเพื่อเปิดฝา แล้วกดเลือกระบบที่อยากดู"
      steps={STEPS}
      pickLabel="เลือกหน้าจอ"
    />
  );
}
