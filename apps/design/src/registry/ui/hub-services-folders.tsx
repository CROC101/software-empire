"use client";

import { IconFolder, ScrollFloat } from "@empire/ui";
import {
  Bug,
  Cpu,
  Database,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  Link2,
  MonitorSmartphone,
  PiggyBank,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";

const SERVICES = [
  [
    "01",
    "เว็บแอปและ MVP",
    "ตัวแรกของโปรดักต์ที่เอาไปให้ลูกค้าลองได้ พร้อมหน้าผู้ดูแลไว้ดูข้อมูล",
    ["4–8 สัปดาห์", "ราคาเหมา"],
    ["หน้าจอที่ใช้งานได้จริง", "หน้าผู้ดูแลดูข้อมูล", "ลิงก์ให้ลองทุกรอบ"],
  ],
  [
    "02",
    "AI ที่รันในเครื่อง",
    "ให้โมเดลทำงานในเบราว์เซอร์ผู้ใช้เลย ไม่ต้องจ่ายค่า GPU รายเดือน",
    ["ราคาเหมา"],
    ["โมเดลรันในเบราว์เซอร์", "ไม่ส่งข้อมูลออกนอกเครื่อง", "ไม่มีค่า GPU รายเดือน"],
  ],
  [
    "03",
    "ระบบหลังบ้านและสิทธิ์",
    "ฐานข้อมูล ล็อกอินครั้งเดียวหลายระบบ กฎว่าใครเห็นอะไรพร้อมเทสต์",
    ["ราคาเหมา"],
    ["ฐานข้อมูลพร้อมกฎสิทธิ์", "ล็อกอินครั้งเดียวทุกระบบ", "เทสต์สิทธิ์ทุกตาราง"],
  ],
  [
    "04",
    "ดูแลต่อหลังเปิดใช้",
    "แก้บั๊ก อัปเดตความปลอดภัย เพิ่มของเล็ก ๆ ทุกเดือน",
    ["รายเดือน"],
    ["แก้บั๊ก", "อัปเดตความปลอดภัย", "ของเล็ก ๆ ทุกเดือน"],
  ],
] as const;

const SERVICE_ICONS = [
  [MonitorSmartphone, LayoutDashboard, Link2],
  [Cpu, ShieldCheck, PiggyBank],
  [Database, KeyRound, FlaskConical],
  [Bug, RefreshCw, Sparkles],
] as const;
const SERVICE_TILES = [
  "linear-gradient(135deg, var(--em-blue-500), var(--em-blue-700))",
  "linear-gradient(135deg, var(--em-violet-500), var(--em-violet-700))",
  "linear-gradient(135deg, var(--em-sky-500), var(--em-blue-600))",
  "linear-gradient(135deg, var(--em-ink-700), var(--em-ink-950))",
];

// The hub's services section until December 2026, when a plain list replaced the folders.
export default function Part() {
  return (
    <section id="services" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-24 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className={`${EYEBROW} text-[var(--em-blue-600)]`}>services</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
            <ScrollFloat>
              รับทำ <span className="text-[var(--em-blue-600)]">{SERVICES.length} อย่าง</span>
            </ScrollFloat>
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            งานส่วนใหญ่คิดเป็นก้อนตามขอบเขตที่ตกลงกัน ไม่คิดรายชั่วโมง
            ส่วนงานดูแลหลังเปิดใช้จ่ายรายเดือน
          </p>
        </div>
      </div>

      <div className="mt-12 grid justify-items-center gap-x-8 gap-y-12 md:grid-cols-2">
        {SERVICES.map(([n, title, body, terms, files], i) => (
          <div key={n} className="flex w-full max-w-[420px] flex-col gap-3">
            <p className="flex items-baseline gap-2 text-sm text-muted-foreground">
              <span className={`${EYEBROW} text-[var(--em-blue-600)]`}>{n}</span>
              {terms.join(" · ")}
            </p>
            <IconFolder
              title={title}
              tags={files}
              body={body}
              icons={files.map((label, k) => {
                const Icon = SERVICE_ICONS[i]?.[k] ?? Sparkles;
                return {
                  label,
                  node: <Icon aria-hidden strokeWidth={2.2} />,
                  background: SERVICE_TILES[i] ?? SERVICE_TILES[0] ?? "",
                };
              })}
            />
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        ชี้หรือแตะแฟ้มเพื่อกางไอคอน · ชี้ไอคอนเพื่อดูว่าได้อะไร
      </p>

      <div className="mt-10 max-w-2xl bg-[var(--em-ink-975)] text-[var(--em-ink-0)]">
        <div className="px-9 py-9">
          <p className={`${EYEBROW} text-[var(--em-ink-400)]`}>good fit</p>
          <ul className="mt-4 flex flex-col gap-3 font-semibold">
            {[
              "มีไอเดียแล้ว อยากได้ตัวแรกไปลองกับลูกค้าก่อนลงเงินก้อนใหญ่",
              "ระบบเดิมช้า คนเขียนไว้ลาออกไปแล้ว ไม่มีใครกล้าแตะ",
              "อยากได้ AI ช่วยงานแต่ไม่อยากส่งข้อมูลลูกค้าออกไปข้างนอก",
            ].map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden className="text-[var(--em-blue-500)]">
                  →
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
