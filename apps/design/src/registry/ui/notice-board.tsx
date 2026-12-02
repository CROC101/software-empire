"use client";

import { useReducedMotionAfterMount } from "@empire/ui";
import {
  ArrowRight,
  Blocks,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Megaphone,
  Pause,
  Play,
  Store,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

type Banner = {
  tag: string;
  title: string;
  text: string;
  link: { label: string; href: string };
};

const DEMO: Banner[] = [
  {
    tag: "รับงาน",
    title: "เปิดรับงานฟรีแลนซ์",
    text: "เว็บไซต์ เว็บแอป ออกแบบหน้าจอ และงานกราฟิก เล่างานมาก่อน ประเมินให้ฟรี",
    link: { label: "คุยงาน", href: "#contact" },
  },
  {
    tag: "ผลงานเด่น",
    title: "8 ระบบ ล็อกอินครั้งเดียว",
    text: "ตลาดงาน แชต เครื่องมือ และโปรแกรมกราฟิก ทำเองตั้งแต่ฐานข้อมูลจนถึงหน้าจอ",
    link: { label: "ดูผลงาน", href: "#work" },
  },
  {
    tag: "สำหรับบริษัท",
    title: "หาที่ฝึกงานสาย Web",
    text: "ประวัติย่อ ทักษะ และระบบที่สร้างแล้ว อยู่ในหน้าเดียว",
    link: { label: "ดูประวัติย่อ", href: "#resume" },
  },
  {
    tag: "อัปเดต",
    title: "หลังบ้านใหม่ แก้หน้าเว็บได้เอง",
    text: "แก้ข้อความ สลับฟีเจอร์ และสำรองข้อมูลอัตโนมัติ",
    link: { label: "ดูสถานะ", href: "#status" },
  },
];
const NEWS = [
  "เปิดรับงานฟรีแลนซ์ ทักได้ทุกช่องทาง",
  "รับทำเว็บไซต์ เว็บแอป และระบบหลังบ้าน",
  "ออกแบบ UX/UI ใน Figma",
  "มองหาที่ฝึกงานสาย Web",
];
const CSS = `.nb-fill{animation:nb-fill var(--d) linear forwards}@keyframes nb-fill{from{transform:scaleX(0)}}.nb-ticker{animation:nb-ticker var(--d) linear infinite}.nb-ticker:hover,.nb-stop{animation-play-state:paused}@keyframes nb-ticker{to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){.nb-ticker{animation:none;width:auto;flex-wrap:wrap}.nb-ticker>ul{flex-wrap:wrap;flex-shrink:1}.nb-copy{display:none}}`;
// one picture-free mark per slide, in the CMS order: jobs, work, clients, companies, news
const ICONS = [BriefcaseBusiness, Blocks, Store, GraduationCap, Megaphone];
// three looks in turn: night band, crocwork water, paper
const TONES = [
  {
    box: "bg-[var(--em-ink-975)] text-[var(--em-ink-0)]",
    btn: "bg-primary text-primary-foreground hover:opacity-90",
    muted: "text-[var(--em-ink-300)]",
  },
  {
    box: "bg-gradient-to-br from-[var(--em-sky-500)] via-[var(--em-blue-500)] to-[var(--em-blue-700)] text-[var(--em-ink-0)]",
    btn: "bg-[var(--em-ink-0)] text-[var(--em-blue-700)] hover:bg-[var(--em-ink-100)]",
    muted: "text-[var(--em-ink-0)]/85",
  },
  {
    box: "border bg-card text-card-foreground",
    btn: "bg-primary text-primary-foreground hover:opacity-90",
    muted: "text-muted-foreground",
  },
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

function slideTo(track: HTMLElement | null, i: number, smooth: boolean) {
  if (!track) return;
  const n = track.children.length;
  track.scrollTo({
    left: (((i % n) + n) % n) * track.clientWidth,
    behavior: smooth ? "smooth" : "auto",
  });
}

/**
 * Notice board: the hub's banner strip: swipeable slides (native scroll snap, so touch, trackpad and
 * keys all work) that turn by themselves, and a news strip that runs along the bottom. Both stop
 * on hover, focus, the pause button, or reduced motion.
 */
export default function NoticeBoard({ seconds = 6.5 }: { seconds?: number }) {
  const slides = DEMO;
  const ticker = NEWS;
  const SLIDE_MS = seconds * 1000;
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false); // pointer or focus inside
  const [stopped, setStopped] = useState(false); // the pause button
  const still = useReducedMotionAfterMount();
  const running = !still && !stopped && !held && slides.length > 1;

  // which slide is in view, whatever moved it
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => {
      slideTo(track.current, active + 1, true);
    }, SLIDE_MS);
    return () => {
      window.clearTimeout(t);
    };
  }, [running, active, SLIDE_MS]);

  const go = (i: number) => {
    slideTo(track.current, i, !still);
  };

  return (
    <section
      aria-label="ประกาศและผลงาน"
      className="bg-background px-4 py-10 text-foreground sm:px-6"
    >
      <style>{CSS}</style>
      <div
        className="mx-auto max-w-6xl"
        onPointerEnter={() => {
          setHeld(true);
        }}
        onPointerLeave={() => {
          setHeld(false);
        }}
        onFocus={() => {
          setHeld(true);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
        }}
      >
        <div aria-roledescription="carousel" aria-label="แบนเนอร์" className="relative">
          <div
            ref={track}
            aria-live={running ? "off" : "polite"}
            className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {slides.map((s, i) => {
              const Icon = ICONS[i % ICONS.length] ?? Megaphone;
              const tone = TONES[i % TONES.length] ?? TONES[0];
              return (
                <article
                  key={i}
                  aria-roledescription="slide"
                  aria-label={`${String(i + 1)} จาก ${String(slides.length)}: ${s.title}`}
                  inert={i !== active}
                  className={`relative flex min-h-[19rem] w-full shrink-0 snap-start overflow-hidden rounded-xl sm:min-h-[22rem] ${tone.box}`}
                >
                  <Icon
                    aria-hidden
                    strokeWidth={1.1}
                    className="pointer-events-none absolute -right-10 -bottom-12 size-60 opacity-15 sm:right-8 sm:bottom-auto sm:top-1/2 sm:size-80 sm:-translate-y-1/2"
                  />
                  <div className="relative flex max-w-2xl flex-col justify-center gap-4 px-6 py-10 sm:px-12">
                    <p className="flex items-center gap-3">
                      <span className="border border-current/20 bg-background/10 backdrop-blur rounded-full px-3 py-1 text-xs font-bold">
                        {s.tag}
                      </span>
                      <span className={`font-mono text-xs tracking-[0.2em] ${tone.muted}`}>
                        {pad(i + 1)} / {pad(slides.length)}
                      </span>
                    </p>
                    <h2 className="text-3xl font-black tracking-tight text-balance sm:text-5xl">
                      {s.title}
                    </h2>
                    <p className={`max-w-xl text-sm sm:text-base ${tone.muted}`}>{s.text}</p>
                    {s.link.href ? (
                      <a
                        href={s.link.href}
                        className={`mt-2 inline-flex w-fit items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold transition-colors ${tone.btn}`}
                      >
                        {s.link.label}
                        <ArrowRight aria-hidden className="size-4" />
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div className="flex flex-1 items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={i}
                type="button"
                aria-label={`แบนเนอร์ ${String(i + 1)}: ${s.title}`}
                aria-current={i === active}
                onClick={() => {
                  go(i);
                }}
                className="group relative h-6 flex-1 sm:max-w-16"
              >
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-muted">
                  <span
                    key={i === active ? `${String(active)}-${String(running)}` : "off"}
                    className={`absolute inset-0 origin-left rounded-full bg-[var(--em-blue-500)] ${
                      i === active ? (running ? "nb-fill" : "") : "scale-x-0"
                    }`}
                    style={{ "--d": `${String(SLIDE_MS)}ms` } as CSSProperties}
                  />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={stopped ? "เล่นแบนเนอร์และแถบข่าวต่อ" : "หยุดแบนเนอร์และแถบข่าว"}
            aria-pressed={stopped}
            onClick={() => {
              setStopped((v) => !v);
            }}
            className="border border-current/20 bg-background/10 backdrop-blur grid size-9 place-items-center rounded-md"
          >
            {stopped ? <Play className="size-4" /> : <Pause className="size-4" />}
          </button>
          <button
            type="button"
            aria-label="แบนเนอร์ก่อนหน้า"
            onClick={() => {
              go(active - 1);
            }}
            className="border border-current/20 bg-background/10 backdrop-blur grid size-9 place-items-center rounded-md"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="แบนเนอร์ถัดไป"
            onClick={() => {
              go(active + 1);
            }}
            className="border border-current/20 bg-background/10 backdrop-blur grid size-9 place-items-center rounded-md"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {ticker.length > 0 ? (
          <div className="mt-4 flex items-stretch overflow-hidden rounded-lg border bg-card text-sm">
            <span className="flex shrink-0 items-center gap-2 bg-primary px-3 font-bold text-primary-foreground">
              <Megaphone aria-hidden className="size-4" />
              ข่าว
            </span>
            <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_2rem,black_calc(100%-2rem),transparent)]">
              <div
                className={`nb-ticker flex w-max ${stopped ? "nb-stop" : ""}`}
                style={{ "--d": `${String(ticker.length * 7)}s` } as CSSProperties}
              >
                {[0, 1].map((copy) => (
                  <ul
                    key={copy}
                    aria-hidden={copy === 1}
                    className={`flex shrink-0 items-center gap-10 py-2.5 pr-10 ${copy === 1 ? "nb-copy" : ""}`}
                  >
                    {ticker.map((line, k) => (
                      <li key={k} className="flex items-center gap-2 whitespace-nowrap">
                        <span
                          aria-hidden
                          className="size-1.5 rounded-full bg-[var(--em-blue-500)]"
                        />
                        {line}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
