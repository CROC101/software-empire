"use client";

import { Button, Card, CardContent, StackLogo } from "@empire/ui";
import { motion } from "motion/react";
import Image from "next/image";
import { useId, type ReactNode } from "react";

/**
 * "Everything plugs into one hub": the crocwork logo in the middle, the stack around it,
 * with light pulses running along the wires. Geometry is in a 564×410 viewBox; icons are
 * placed in % of it so the drawing scales with the card.
 */

const ICON = "size-4 sm:size-6";

/** AI engineering role: an asterisk-style spark, not a vendor trademark */
const AiSpark = (
  <svg viewBox="0 0 28 28" fill="none" className={ICON}>
    {[0, 30, 60, 90, 120, 150].map((deg) => (
      <rect
        key={deg}
        x="12.8"
        y="2"
        width="2.4"
        height="24"
        rx="1.2"
        fill="currentColor"
        transform={`rotate(${String(deg)} 14 14)`}
      />
    ))}
  </svg>
);

// real logos (CC0/MIT, @empire/ui StackLogo); the labels name them for screen readers
const NODES: {
  id: string;
  label: string;
  icon: ReactNode;
  x: number;
  y: number;
  path: string;
  delay: number;
}[] = [
  {
    id: "postgres",
    label: "PostgreSQL",
    icon: <StackLogo name="PostgreSQL" className={ICON} />,
    x: 110,
    y: 90,
    path: "M 270 205 V 105 Q 270 90 255 90 H 110",
    delay: 0.1,
  },
  {
    id: "ai",
    label: "AI",
    icon: AiSpark,
    x: 360,
    y: 70,
    path: "M 294 205 V 85 Q 294 70 309 70 H 360",
    delay: 0.2,
  },
  {
    id: "rls",
    label: "Supabase Row Level Security",
    icon: <StackLogo name="Supabase" className={ICON} />,
    x: 160,
    y: 205,
    path: "M 250 205 H 160",
    delay: 0.3,
  },
  {
    id: "react",
    label: "React",
    icon: <StackLogo name="React" className={ICON} />,
    x: 480,
    y: 205,
    path: "M 314 205 H 480",
    delay: 0.4,
  },
  {
    id: "motion",
    label: "Motion",
    icon: <StackLogo name="Motion" className={ICON} />,
    x: 282,
    y: 360,
    path: "M 282 205 V 360",
    delay: 0.6,
  },
  {
    id: "tailwind",
    label: "Tailwind CSS",
    icon: <StackLogo name="Tailwind CSS" className={ICON} />,
    x: 460,
    y: 340,
    path: "M 314 215 V 325 Q 314 340 329 340 H 460",
    delay: 0.7,
  },
];

function Wire({ d, id, delay }: { d: string; id: string; delay: number }) {
  return (
    <>
      <path d={d} stroke="var(--border)" strokeWidth="1" />
      <motion.path
        d={d}
        stroke={`url(#${id})`}
        strokeWidth="2"
        strokeDasharray="40 160"
        initial={{ strokeDashoffset: 200 }}
        whileInView={{ strokeDashoffset: -200 }}
        // fixed per-wire delay (not Math.random) so server and client render alike
        transition={{ duration: 4, repeat: Infinity, ease: "linear", delay: delay * 3 }}
      />
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="transparent" />
          <stop offset="50%" stopColor="var(--em-blue-500)" stopOpacity="0.8" />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
      </defs>
    </>
  );
}

function StackDiagram() {
  const uid = useId().replace(/:/g, "");
  return (
    <div
      className="relative size-full"
      role="img"
      aria-label={`ทุกระบบต่อเข้า hub เดียว: ${NODES.map((n) => n.label).join(", ")}`}
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 564 410"
        fill="none"
      >
        {NODES.map((n) => (
          <Wire key={n.id} d={n.path} id={`${uid}-${n.id}`} delay={n.delay} />
        ))}
      </svg>

      <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-background p-2 shadow-xl">
        <div className="rounded-xl border p-2">
          <Image
            src="/crocwork-logo.webp"
            alt=""
            width={35}
            height={40}
            className="h-8 w-auto sm:h-10"
            style={{ width: "auto" }}
          />
        </div>
        <motion.div
          aria-hidden
          className="absolute inset-0 rounded-2xl border-2 border-[var(--em-blue-500)]"
          whileInView={{ scale: [1, 1.18, 1], opacity: [0.4, 0, 0.4] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      </div>

      {NODES.map((n) => (
        <motion.div
          key={n.id}
          aria-hidden
          title={n.label}
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: n.delay }}
          style={{ left: `${String((n.x / 564) * 100)}%`, top: `${String((n.y / 410) * 100)}%` }}
          className="absolute z-10 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border bg-background text-foreground shadow-sm sm:size-12 sm:rounded-xl"
        >
          {n.icon}
        </motion.div>
      ))}
    </div>
  );
}

function Visual({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex aspect-[564/460] w-full items-center justify-center overflow-hidden bg-muted p-8 sm:aspect-[564/410]">
      <div
        aria-hidden
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(circle, var(--foreground) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/60 via-transparent to-background/60"
      />
      <div className="relative z-10 size-full">{children}</div>
    </div>
  );
}

export function StackCard({ href }: { href: string }) {
  return (
    <Card className="mx-auto flex w-full max-w-xl flex-col gap-0 overflow-hidden rounded-2xl p-0">
      <Visual>
        <StackDiagram />
      </Visual>
      <CardContent className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <h3 className="text-xl font-black tracking-tight sm:text-2xl">
            ทำไมทุกระบบต้องผ่านที่เดียว
          </h3>
          <p className="leading-relaxed text-muted-foreground">
            เพราะผมขี้เกียจล็อกอินเจ็ดรอบ เลยทำให้ล็อกอินทีเดียวใช้ได้ทุกระบบ ฐานข้อมูลก้อนเดียว
            กฎสิทธิ์ชุดเดียว แก้ที่เดียวทุกระบบได้ตาม
          </p>
        </div>
        <Button
          asChild
          className="h-10 w-fit rounded-full bg-[var(--em-blue-600)] px-5 text-[var(--em-ink-0)] hover:bg-[var(--em-blue-700)]"
        >
          <a href={href}>ไปดูทีละระบบ →</a>
        </Button>
      </CardContent>
    </Card>
  );
}
