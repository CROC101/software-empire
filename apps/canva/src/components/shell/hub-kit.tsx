import { CircleHelp } from 'lucide-react';
import { HubLauncher, SiteGuide, type GuideStep } from '@empire/ui';
import { GUIDE_EVENT } from '@empire/core/guide';
import { CORE_HUB_WEB_URL } from '@/lib/backend/core-hub';
import { useRouter } from '@/lib/router';

const SECTIONS = [
  { href: '/', label: 'หน้าแรก', keywords: 'home ล่าสุด recent' },
  { href: '/projects', label: 'โปรเจกต์', keywords: 'projects ดีไซน์ของคุณ folder' },
  { href: '/templates', label: 'เทมเพลต', keywords: 'templates แม่แบบ' },
  { href: '/trash', label: 'ถังขยะ', keywords: 'trash ลบ กู้คืน' },
];

const STEPS: GuideStep[] = [
  {
    title: 'ออกแบบกราฟิกในเบราว์เซอร์',
    body: 'โพสต์ สไลด์ โปสเตอร์ เก็บไว้ในบัญชีของคุณ ผมจะพาดูทีละจุด กดข้ามได้ตลอด',
  },
  {
    target: ['button[aria-label="สร้าง"]'],
    title: 'เริ่มดีไซน์ใหม่',
    body: 'เลือกขนาดงาน แล้วเข้าหน้าแก้ไขได้ทันที',
  },
  {
    target: ['a[aria-label="โปรเจกต์"]', 'nav[aria-label="เมนูหลัก (มือถือ)"]'],
    title: 'งานทั้งหมดของคุณ',
    body: 'ดีไซน์ โฟลเดอร์ และถังขยะอยู่ที่นี่ ลบแล้วยังกู้คืนได้จากถังขยะ',
  },
  {
    target: ['.lgn-launch'],
    title: 'ทางลัด Ctrl K',
    body: 'พิมพ์ชื่อหน้าหรือแอปอื่นของ crocwork มันจำว่าคุณไปไหนบ่อย แล้วยกขึ้นมาให้ก่อน',
  },
  {
    target: ['button[aria-label="สำรวจระบบอื่นใน hub"]'],
    title: 'ระบบอื่นกับธีม',
    body: 'กลับ hub ข้ามไปแอปอื่น และสลับธีมมืดสว่างได้ที่ปุ่มนี้',
  },
  {
    target: ['[data-guide="help"]'],
    title: 'ดูซ้ำได้ตลอด',
    body: 'ลืมตรงไหนกดปุ่มนี้ ผมจะพาดูใหม่ตั้งแต่ต้น',
  },
];

/// แถบซ้าย: ทางลัด Ctrl K + ปุ่มดูวิธีใช้ (หน้าตาเหมือนปุ่มอื่นในแถบ) · ตัวพาชมอยู่ใน AppShell
export function RailHubKit() {
  const router = useRouter();
  return (
    <>
      <div className="cv-rail-item">
        <HubLauncher hubUrl={CORE_HUB_WEB_URL} current="canva" sections={SECTIONS} navigate={router.push} />
      </div>
      <button
        type="button"
        data-guide="help"
        aria-label="วิธีใช้เว็บนี้"
        onClick={() => dispatchEvent(new Event(GUIDE_EVENT))}
        className="cv-rail-item"
      >
        <CircleHelp aria-hidden className="cv-wiggle size-6 shrink-0" strokeWidth={1.9} />
        <span className="cv-rail-label">วิธีใช้เว็บนี้</span>
      </button>
    </>
  );
}

/// มือถือไม่มีแถบซ้าย: ทางลัดกับปุ่มวิธีใช้อยู่มุมขวาบนของหัวหน้าแรก
export function MobileHubKit() {
  const router = useRouter();
  return (
    <div className="absolute top-3 right-3 flex items-center gap-1">
      <HubLauncher hubUrl={CORE_HUB_WEB_URL} current="canva" sections={SECTIONS} navigate={router.push} />
      <button
        type="button"
        data-guide="help"
        aria-label="วิธีใช้เว็บนี้"
        onClick={() => dispatchEvent(new Event(GUIDE_EVENT))}
        className="inline-flex size-10 items-center justify-center rounded-xl text-ink"
      >
        <CircleHelp aria-hidden className="size-6" strokeWidth={1.9} />
      </button>
    </div>
  );
}

export function CanvaGuide() {
  return <SiteGuide steps={STEPS} cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN} />;
}
