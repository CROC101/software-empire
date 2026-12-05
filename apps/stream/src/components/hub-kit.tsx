import { CrocAssistant, HubLauncher, SiteGuide, type GuideStep } from "@empire/ui";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { crocFacts } from "@/lib/croc-facts";
import { env } from "@/lib/env";
import { usePlayer } from "./player";
import { TOOLS } from "./shell";

const STEPS: GuideStep[] = [
  {
    title: "ดูคลิป หนัง ฟังเพลง ในที่เดียว",
    body: "ทุกอย่างมาจาก YouTube ทางการ ผมจะพาดูทีละจุดว่าใช้ยังไง กดข้ามได้ตลอด",
  },
  {
    target: ["#tools"],
    title: "เลือกเครื่องมือตามวิธีที่อยากดู",
    body: "หนัง เพลง Shorts แต่ละอันหน้าตาไม่เหมือนกัน แต่ที่ดูค้างไว้กับเครื่องเล่นใช้ร่วมกันทุกอัน",
  },
  {
    target: [".lgn-launch"],
    title: "ทางลัด Ctrl K",
    body: "พิมพ์ชื่อเครื่องมือหรือระบบที่อยากไป มันจำว่าคุณเปิดอะไรบ่อย แล้วยกขึ้นมาให้ก่อน",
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

/** Ctrl K launcher for both stream headers (hub standard). */
export function StreamLauncher() {
  const navigate = useNavigate();
  // built here, not at module load: shell.tsx (TOOLS) imports this file
  const sections = [
    { href: "/", label: "เครื่องมือทั้งหมด", keywords: "home stream หน้าแรก" },
    ...TOOLS.map((t) => ({ href: t.to, label: t.label, keywords: t.blurb })),
  ];
  return (
    <HubLauncher
      hubUrl={env.hubUrl}
      current="stream"
      sections={sections}
      navigate={(href) => void navigate(href)}
    />
  );
}

/** The first-visit walk through stream; GuideButton in the header replays it. */
export function StreamGuide() {
  return <SiteGuide steps={STEPS} cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN} />;
}

/** The croc assistant. Steps aside for the player: the music bar spans the bottom, and on phones
 * the mini player is as wide as the screen. */
export function StreamCroc() {
  const { current, expanded } = usePlayer();
  const { pathname } = useLocation();
  const facts = useMemo(() => crocFacts(env.hubUrl, TOOLS), []);
  if (current && (expanded || pathname === "/music")) return null;
  return (
    <CrocAssistant
      facts={facts}
      greeting="สวัสดีครับ ผมเป็นจระเข้ประจำ stream ถามได้ว่าดูหนัง ฟังเพลง หรือดูพร้อมเพื่อนยังไง เดี๋ยวผมพาไป"
      unknown="เรื่องนี้ผมยังไม่รู้ครับ ลองกดปุ่มวิธีใช้ หรือบอกเจ้าของเว็บได้เลย"
      contactHref={`${env.hubUrl}/#contact`}
      more="เปิด"
      className={
        current
          ? "vt-top fixed bottom-6 left-4 z-40 max-sm:hidden sm:left-6"
          : "vt-top fixed bottom-6 left-4 z-40 sm:left-6"
      }
    />
  );
}
