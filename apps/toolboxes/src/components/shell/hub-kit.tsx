import { cn, GuideButton, HubLauncher, SiteGuide, type GuideStep } from "@empire/ui";
import { useNavigate } from "react-router";
import { env } from "@/lib/env";

const SECTIONS = [
  { href: "/", label: "หน้าแรก", keywords: "home craft lineup" },
  { href: "/tools", label: "เครื่องมือทั้งหมด", keywords: "tools dev เครื่องมือ" },
  { href: "/apps", label: "แอป", keywords: "apps desktop editor" },
  { href: "/icons", label: "คลังไอคอน", keywords: "icons svg logo" },
  { href: "/favorites", label: "รายการโปรด", keywords: "favorites star" },
  { href: "/history", label: "ประวัติ", keywords: "history recent ล่าสุด" },
  { href: "/craft/guide/", label: "คู่มือ Craft", keywords: "craft guide install" },
  { href: "/licenses", label: "สัญญาอนุญาต", keywords: "licenses licence" },
];

const STEPS: GuideStep[] = [
  {
    title: "กล่องเครื่องมือของ crocwork",
    body: "เครื่องมือเล็ก ๆ ที่ทำงานในเบราว์เซอร์ ไฟล์ไม่ออกจากเครื่อง ผมจะพาดูทีละจุด กดข้ามได้ตลอด",
  },
  {
    target: ['button[aria-label="Search (Ctrl+K)"]'],
    title: "หาเครื่องมือด้วย Ctrl K",
    body: "พิมพ์ชื่อหรือสิ่งที่อยากทำ เช่น บีบรูป แปลง PDF แล้วกด Enter เปิดได้เลย",
  },
  {
    target: ['nav[aria-label="Main"]'],
    title: "หมวดหลัก",
    body: "เครื่องมือ แอป ไอคอน รายการโปรด และประวัติที่เพิ่งใช้ อยู่บนแถบนี้",
  },
  {
    target: [".lgn-launch"],
    title: "ทางลัดไประบบอื่น",
    body: "ปุ่มนี้รวมหน้าของกล่องเครื่องมือกับแอปอื่นของ crocwork มันจำว่าคุณไปไหนบ่อย",
  },
  {
    target: ['button[aria-label="สำรวจระบบอื่นใน hub"]'],
    title: "hub กับธีม",
    body: "กลับ hub ข้ามไปแอปอื่น และสลับบรรยากาศได้ที่ปุ่มนี้",
  },
  {
    target: ['[data-guide="help"]'],
    title: "ดูซ้ำได้ตลอด",
    body: "ลืมตรงไหนกดปุ่มนี้ ผมจะพาดูใหม่ตั้งแต่ต้น",
  },
];

/** Hub-standard launcher and first-visit guide; Ctrl K stays with the tool palette. */
export function HubKit({ cell }: { cell: string }) {
  const navigate = useNavigate();
  return (
    <>
      <span className={cell}>
        <HubLauncher
          hubUrl={env.hubUrl}
          current="toolboxes"
          sections={SECTIONS}
          navigate={(href) => void navigate(href)}
          hotkey={false}
        />
      </span>
      {/* no room in the phone header; the first-visit guide still runs there */}
      <span className={cn(cell, "hidden sm:flex")}>
        <GuideButton />
      </span>
      <SiteGuide steps={STEPS} cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN} />
    </>
  );
}
