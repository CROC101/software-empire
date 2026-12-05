"use client";

import { CrocAssistant, GuideButton, HubLauncher, SiteGuide, type GuideStep } from "@empire/ui";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { crocFacts } from "@/lib/croc-facts";

const SECTIONS = [
  { href: "/", label: "หน้าแรก", keywords: "home ตลาด" },
  { href: "/services", label: "บริการทั้งหมด", keywords: "services ค้นหา จ้าง" },
  { href: "/orders", label: "คำสั่งซื้อของฉัน", keywords: "orders สถานะ งาน" },
  { href: "/sell", label: "ขายงาน", keywords: "sell เปิดบริการ ผู้ขาย" },
];

const STEPS: GuideStep[] = [
  {
    title: "ตลาดงานฟรีแลนซ์ที่ไม่ถือเงินใคร",
    body: "จ้างแล้วโอนตรงเข้าพร้อมเพย์ของผู้ขาย ผมจะพาดูทีละจุดว่าใช้ยังไง กดข้ามได้ตลอด",
  },
  {
    target: ['[data-guide="services"]'],
    title: "เริ่มจากดูบริการ",
    body: "รวมงานที่เปิดรับอยู่ทั้งหมด เลือกแล้วกดจ้างได้เลย ต้องเข้าสู่ระบบก่อนสั่ง",
  },
  {
    target: ['section[aria-labelledby="how"]'],
    title: "เงินเดินยังไง",
    body: "สั่งงาน สแกน QR พร้อมเพย์ของผู้ขายแล้วแจ้งโอน ผู้ขายยืนยันรับเงินแล้วงานจึงเริ่ม พอใจแล้วกดรับงาน",
  },
  {
    target: [".lgn-launch"],
    title: "ทางลัด Ctrl K",
    body: "พิมพ์ชื่อหน้าหรือระบบที่อยากไป มันจำว่าคุณเปิดอะไรบ่อย แล้วยกขึ้นมาให้ก่อน",
  },
  {
    target: ['button[aria-label="สำรวจระบบอื่นใน hub"]'],
    title: "ระบบอื่นกับธีม",
    body: "กลับ hub หรือข้ามไปแอปอื่นของ crocwork และสลับธีมมืดสว่างได้ที่ปุ่มนี้",
  },
  {
    target: ['[data-guide="help"]'],
    title: "ดูซ้ำได้ตลอด",
    body: "ลืมตรงไหนกดปุ่มนี้ ผมจะพาดูใหม่ตั้งแต่ต้น",
  },
];

/** Header kit: Ctrl K launcher, the replay button and the first-visit guide (hub standard). */
export function HubKit({ hubUrl }: { hubUrl: string }) {
  const router = useRouter();
  return (
    <>
      <HubLauncher
        hubUrl={hubUrl}
        current="commerce"
        sections={SECTIONS}
        navigate={(href) => router.push(href)}
      />
      <GuideButton />
      <SiteGuide steps={STEPS} cookieDomain={process.env.NEXT_PUBLIC_COOKIE_DOMAIN} />
    </>
  );
}

/** The croc assistant. Mounted outside the header: its backdrop-blur would pin fixed children to it. */
export function CommerceCroc({ hubUrl }: { hubUrl: string }) {
  const facts = useMemo(() => crocFacts(hubUrl), [hubUrl]);
  return (
    <CrocAssistant
      facts={facts}
      greeting="สวัสดีครับ ผมเป็นจระเข้ประจำตลาด ถามได้ว่าจ้างงาน จ่ายเงิน หรือขายงานยังไง เดี๋ยวผมพาไป"
      unknown="เรื่องนี้ผมยังไม่รู้ครับ ลองกดปุ่มวิธีใช้ หรือบอกเจ้าของเว็บได้เลย"
      contactHref={`${hubUrl}/#contact`}
      more="เปิด"
    />
  );
}
