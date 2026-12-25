import { CircleHelp } from 'lucide-react';
import { HubLauncher, SiteGuide, type GuideStep } from '@empire/ui';
import { CORE_HUB_WEB_URL } from '@/lib/backend/core-hub';
import { useRouter } from '@/lib/router';
import { IconButton } from '../base/primitives';
import { OPEN_HELP_EVENT } from './help-assistant';

const SECTIONS = [
  { href: '/', label: 'หน้าหลัก', keywords: 'home ล่าสุด recent' },
  { href: '/projects', label: 'โปรเจกต์', keywords: 'projects ดีไซน์ของคุณ folder' },
  { href: '/templates', label: 'เทมเพลต', keywords: 'templates แม่แบบ' },
  { href: '/trash', label: 'ถังขยะ', keywords: 'trash ลบ กู้คืน' },
];

const STEPS: GuideStep[] = [
  {
    title: 'โต๊ะทำงานของคุณ',
    body: 'สไลด์ โปสเตอร์ การ์ด และเอกสาร เก็บไว้ในบัญชีของคุณ ผมจะพาดูทีละจุด กดข้ามได้ตลอด',
  },
  {
    target: ['button[aria-label="สร้าง"]'],
    title: 'เริ่มดีไซน์ใหม่',
    body: 'เลือกขนาดงาน แล้วเข้าหน้าแก้ไขได้ทันที',
  },
  {
    target: ['a[aria-label="โปรเจกต์"]', 'nav[aria-label="เมนูหลัก (มือถือ)"]'],
    title: 'งานทั้งหมดของคุณ',
    body: 'ดีไซน์ โฟลเดอร์ และรูปที่อัปโหลดอยู่ที่นี่ ลบแล้วยังกู้คืนได้จากถังขยะ',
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
    title: 'ถามวิธีใช้ได้ตรงนี้',
    body: 'พิมพ์ถามหรือเปิดคู่มืออ่านทีละเรื่อง ถ้าอยากให้ผมพาชมอีกรอบก็กดจากในนั้น',
  },
];

/// ทางลัด Ctrl K กับปุ่มวิธีใช้ในแถบบน · ตัวพาชมอยู่ใน AppShell
export function HubTools() {
  const router = useRouter();

  return (
    <>
      <HubLauncher hubUrl={CORE_HUB_WEB_URL} current="canva" sections={SECTIONS} navigate={router.push} />
      <IconButton label="วิธีใช้" data-guide="help" onClick={() => window.dispatchEvent(new Event(OPEN_HELP_EVENT))} className="size-9 rounded-full">
        <CircleHelp aria-hidden className="size-4.5" strokeWidth={1.5} />
      </IconButton>
    </>
  );
}

export function CanvaGuide() {
  return <SiteGuide steps={STEPS} cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN} />;
}
