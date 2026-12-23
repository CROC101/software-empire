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
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

export type Banner = {
  tag: string;
  title: string;
  text: string;
  link: { label: string; href: string };
};

const SLIDE_MS = 6500;
// one picture-free mark per slide, in the CMS order: jobs, work, clients, companies, news
const ICONS = [BriefcaseBusiness, Blocks, Store, GraduationCap, Megaphone];
const CROCS = ["wave", "umbrella", "type", "point", "front"];

// three looks in turn: night band, crocwork water, paper
const TONES = [
  {
    box: "bg-[var(--em-ink-975)] text-[var(--em-ink-0)]",
    btn: "cw-btn-blue",
    muted: "text-[var(--em-ink-300)]",
  },
  {
    box: "bg-gradient-to-br from-[var(--em-sky-500)] via-[var(--em-blue-500)] to-[var(--em-blue-700)] text-[var(--em-ink-0)]",
    btn: "bg-[var(--em-ink-0)] text-[var(--em-blue-700)] hover:bg-[var(--em-ink-100)]",
    muted: "text-[var(--em-ink-0)]/85",
  },
  {
    box: "border bg-card text-card-foreground",
    btn: "cw-btn-blue",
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
 * The notice board under the hero: swipeable slides (native scroll snap, so touch, trackpad and
 * keys all work) that turn by themselves, and a news strip that runs along the bottom. Both stop
 * on hover, focus, the pause button, or reduced motion.
 */
export function Banners({ slides, ticker }: { slides: Banner[]; ticker: string[] }) {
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
  }, [running, active]);

  const go = (i: number) => {
    slideTo(track.current, i, !still);
  };

  return (
    <section id="news" aria-label="ประกาศและผลงาน" className="scroll-mt-16 px-4 pt-10 sm:px-6">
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
                  data-on={i === active || undefined}
                  className={`relative flex min-h-[19rem] w-full shrink-0 snap-start overflow-hidden rounded-xl sm:min-h-[22rem] ${tone.box}`}
                >
                  <div
                    aria-hidden
                    className="cw-banner-grid pointer-events-none absolute inset-0"
                  />
                  {/* the slide's mark: a glass tile resting on the water, top right on phones */}
                  <span
                    aria-hidden
                    className="cw-float cw-banner-mark pointer-events-none absolute right-5 top-6 grid size-12 place-items-center rounded-xl border border-current/15 bg-current/5 sm:right-14 sm:top-1/2 sm:size-36 sm:-mt-18"
                  >
                    <Icon strokeWidth={1.5} className="size-6 sm:size-16" />
                  </span>
                  <div className="cw-banner-rise relative flex max-w-2xl flex-col justify-center gap-4 px-6 pb-16 pt-7 sm:px-12 sm:py-14">
                    <p className="flex items-center gap-3 pr-14 sm:pr-0">
                      <span className="flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1 text-xs font-bold">
                        <span
                          aria-hidden
                          className="size-1.5 rounded-full bg-[var(--em-sky-500)]"
                        />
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
                      <Link
                        href={s.link.href}
                        className={`mt-2 inline-flex w-fit items-center gap-2 rounded-md px-5 py-2.5 text-sm font-bold transition-colors ${tone.btn}`}
                      >
                        {s.link.label}
                        <ArrowRight aria-hidden className="size-4" />
                      </Link>
                    ) : null}
                  </div>
                  {/* the studio crocodile stands in the water, a new pose on each slide */}
                  <Image
                    src={`/mascot/${CROCS[i % CROCS.length] ?? "wave"}.webp`}
                    alt=""
                    width={480}
                    height={480}
                    className="pointer-events-none absolute -bottom-2 right-56 hidden h-56 w-auto lg:block"
                  />
                  <span className="cw-water" aria-hidden>
                    <span />
                    <span />
                  </span>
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
                      i === active ? (running ? "cw-banner-fill" : "") : "scale-x-0"
                    }`}
                    style={{ "--d": `${String(SLIDE_MS)}ms` } as CSSProperties}
                  />
                </span>
              </button>
            ))}
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {pad(active + 1)}/{pad(slides.length)}
          </span>
          <div className="cw-glass flex items-center rounded-lg p-0.5">
            <button
              type="button"
              aria-label={stopped ? "เล่นแบนเนอร์และแถบข่าวต่อ" : "หยุดแบนเนอร์และแถบข่าว"}
              aria-pressed={stopped}
              onClick={() => {
                setStopped((v) => !v);
              }}
              className="grid size-9 place-items-center rounded-md transition-colors hover:bg-muted"
            >
              {stopped ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button
              type="button"
              aria-label="แบนเนอร์ก่อนหน้า"
              onClick={() => {
                go(active - 1);
              }}
              className="grid size-9 place-items-center rounded-md transition-colors hover:bg-muted"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="แบนเนอร์ถัดไป"
              onClick={() => {
                go(active + 1);
              }}
              className="grid size-9 place-items-center rounded-md transition-colors hover:bg-muted"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        {ticker.length > 0 ? (
          <div className="mt-4 flex items-stretch overflow-hidden rounded-lg border bg-card text-sm">
            <span className="flex shrink-0 items-center gap-2 bg-[var(--em-blue-600)] px-3 font-bold text-[var(--em-ink-0)]">
              <Megaphone aria-hidden className="size-4" />
              ข่าว
            </span>
            <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_2rem,black_calc(100%-2rem),transparent)]">
              <div
                className={`cw-ticker vt-live flex w-max ${stopped ? "cw-ticker-stop" : ""}`}
                style={{ "--d": `${String(ticker.length * 7)}s` } as CSSProperties}
              >
                {[0, 1].map((copy) => (
                  <ul
                    key={copy}
                    aria-hidden={copy === 1}
                    className={`flex shrink-0 items-center gap-10 py-2.5 pr-10 ${copy === 1 ? "cw-ticker-copy" : ""}`}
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
