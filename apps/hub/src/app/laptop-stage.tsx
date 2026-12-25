"use client";

import { Check, Pause, Play } from "lucide-react";
import * as React from "react";
import "./laptop-stage.css";

export interface StageSystem {
  slug: string;
  name: string;
  accent: string;
  summary: string;
  /** What a visitor can do in it, three short lines. */
  does: readonly string[];
  live: boolean;
}

interface Answer {
  up: boolean;
  ms?: number;
}

/** The film (scripts/laptop-scene): the lid opens until 1.8 s, then closes, mirrored, to the end. */
const OPENED = 1.8;
const SHUTS = 2.0667;
const LENGTH = 3.8667;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The film of the theme on screen now. Picked late, so a theme switch gets its own room. */
function load(film: HTMLVideoElement) {
  const dark = document.documentElement.dataset.theme === "dark";
  const src = `/laptop/${dark ? "night" : "day"}.mp4`;
  if (!film.src.endsWith(src)) film.src = src;
  film.muted = true;
}

function status(system: StageSystem, answer: Answer | undefined) {
  if (!system.live) return "กำลังทำ";
  if (!answer) return "เปิดใช้แล้ว";
  if (!answer.up) return "ยังไม่ตอบตอนนี้";
  return answer.ms === undefined ? "ใช้ได้ตอนนี้" : `ตอบใน ${String(answer.ms)} ms`;
}

/**
 * The hub's "prove it" hero: a switch opens a laptop on a desk by the window, and the laptop goes
 * through every system with its real pages. The server renders it open, so it reads without
 * scripting and with reduced motion; otherwise it waits closed below the fold and opens once.
 */
export function LaptopStage({
  lines,
  systems,
  tests,
  demoHref,
}: {
  lines: readonly string[];
  systems: readonly StageSystem[];
  tests: number;
  demoHref: string;
}) {
  const plate = React.useRef<HTMLDivElement>(null);
  const film = React.useRef<HTMLVideoElement>(null);
  const tabs = React.useRef<HTMLDivElement>(null);
  const want = React.useRef(true);
  const [on, setOn] = React.useState(true);
  const [shows, setShows] = React.useState<"open" | "closed" | "film">("open");
  const [{ active, last }, setPage] = React.useState({ active: 0, last: 0 });
  const [paused, setPaused] = React.useState(false);
  const [inView, setInView] = React.useState(false);
  const [answers, setAnswers] = React.useState<Partial<Record<string, Answer>>>({});

  const count = systems.length;
  const next = (active + 1) % count;
  const current = systems[active];
  const live = systems.filter((s) => s.live).length;

  const turn = React.useCallback((to: boolean) => {
    want.current = to;
    setOn(to);
    const rest = to ? "open" : "closed";
    const v = film.current;
    if (!v || calm()) {
      setShows(rest);
      return;
    }
    // pressed in mid-move: the film is mirrored, so jump to the same lid angle going the other way
    const moving = !v.paused && !v.ended;
    const at = v.currentTime;
    load(v);
    v.currentTime = moving ? LENGTH - at : to ? 0 : SHUTS;
    v.play().then(
      () => {
        if (want.current === to) setShows("film");
      },
      () => {
        if (want.current === to) setShows(rest);
      },
    );
  }, []);

  React.useEffect(() => {
    const el = plate.current;
    if (!el) return;
    let first = true;
    let opened = calm();
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (first) {
          first = false;
          if (entry.isIntersecting) opened = true;
          if (opened) return;
          want.current = false;
          setOn(false);
          setShows("closed");
        } else if (!opened && entry.intersectionRatio >= 0.45) {
          opened = true;
          turn(true);
        }
      },
      { threshold: [0, 0.45] },
    );
    const near = new IntersectionObserver(
      ([entry]) => {
        const v = film.current;
        if (!entry?.isIntersecting || !v || calm()) return;
        v.preload = "auto";
        load(v);
        near.disconnect();
      },
      { rootMargin: "100%" },
    );
    seen.observe(el);
    near.observe(el);
    return () => {
      seen.disconnect();
      near.disconnect();
    };
  }, [turn]);

  // the opening half stops on the open frame; the closing half runs to the end (onEnded)
  React.useEffect(() => {
    if (shows !== "film") return;
    let raf = requestAnimationFrame(function tick() {
      const v = film.current;
      if (v && want.current && v.currentTime >= OPENED) {
        v.pause();
        setShows("open");
        return;
      }
      raf = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [shows]);

  // "prove it": ask the system itself, once, when it comes on screen
  const ask = on && inView && current?.live && !answers[current.slug] ? current.slug : undefined;
  React.useEffect(() => {
    if (!ask) return;
    const stop = new AbortController();
    fetch(`/api/up/${ask}`, { signal: stop.signal })
      .then(async (res) => {
        if (!res.ok) return;
        const answer = (await res.json()) as Answer;
        setAnswers((all) => ({ ...all, [ask]: answer }));
      })
      .catch(() => {
        // no answer from the hub: the line keeps saying only what the server knew
      });
    return () => {
      stop.abort();
    };
  }, [ask]);

  const pick = (i: number, byHand: boolean) => {
    setPage((p) => (p.active === i ? p : { active: i, last: p.active }));
    if (byHand) {
      // they chose what to read: do not take it away
      setPaused(true);
      if (!on) turn(true);
    }
    const list = tabs.current;
    const tab = list?.children[i];
    if (!list || !(tab instanceof HTMLElement)) return;
    list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
    if (byHand) tab.focus({ preventScroll: true });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const to = new Map([
      ["ArrowRight", next],
      ["ArrowLeft", (active - 1 + count) % count],
      ["Home", 0],
      ["End", count - 1],
    ]).get(e.key);
    if (to === undefined) return;
    e.preventDefault();
    pick(to, true);
  };

  return (
    <section
      id="laptop"
      aria-labelledby="lap-title"
      className="lap -scroll-mt-2 lg:scroll-mt-2"
      data-on={on}
      data-shows={shows}
      data-run={on && shows === "open" && inView && !paused}
    >
      <div className="lap-stage">
        <h2 id="lap-title" aria-label={lines.join(" ")} className="lap-title">
          {lines.map((line, i) =>
            i < lines.length - 1 ? (
              <span key={line}>{line}</span>
            ) : (
              <span key={line} className="lap-last">
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label="ตรวจระบบ"
                  className="lap-switch"
                  onClick={() => {
                    turn(!on);
                  }}
                >
                  <span />
                </button>
                {line}
              </span>
            ),
          )}
        </h2>

        <div ref={plate} className="lap-plate">
          <video
            ref={film}
            className="lap-film"
            muted
            playsInline
            preload="none"
            aria-hidden
            tabIndex={-1}
            onEnded={() => {
              setShows(want.current ? "open" : "closed");
            }}
          />
          {(["day", "night"] as const).map((time) =>
            (["closed", "open"] as const).map((lid) => (
              // eslint-disable-next-line @next/next/no-img-element -- our own files, already in the sizes shown
              <img
                key={time + lid}
                className={`lap-still lap-${time}`}
                data-lid={lid}
                src={`/laptop/${time}-${lid}-1440.webp`}
                srcSet={`/laptop/${time}-${lid}-1440.webp 1440w, /laptop/${time}-${lid}.webp 2880w`}
                sizes="(min-width: 2200px) 2200px, (min-width: 1024px) 100vw, 162vw"
                width={2880}
                height={1620}
                loading="lazy"
                decoding="async"
                alt={lid === "open" ? "โน้ตบุ๊กบนโต๊ะริมหน้าต่าง มองเห็นดอยสุเทพ" : ""}
              />
            )),
          )}
          <div aria-hidden className="lap-scrim" />
          {current && (
            // the same link as in the panel, for people who click the screen itself
            <a className="lap-screen" href={`/go/${current.slug}`} tabIndex={-1} aria-hidden>
              {systems.map((s, i) => {
                const is =
                  i === active ? "on" : i === last ? "was" : i === next ? "next" : undefined;
                return (
                  is && (
                    // eslint-disable-next-line @next/next/no-img-element -- our own files, already in the sizes shown
                    <img
                      key={s.slug}
                      src={`/previews/home-${s.slug}.webp`}
                      alt=""
                      data-is={is}
                      loading="lazy"
                      decoding="async"
                    />
                  )
                );
              })}
            </a>
          )}
        </div>

        <div className="lap-bar">
          <button
            type="button"
            className="lap-pause"
            aria-label={paused ? "เล่นต่อ" : "หยุดเปลี่ยนระบบเอง"}
            onClick={() => {
              setPaused((p) => !p);
            }}
          >
            {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          </button>
          <div
            ref={tabs}
            role="tablist"
            aria-label="ระบบทั้งหมด"
            className="lap-tabs"
            onKeyDown={onKeyDown}
          >
            {systems.map((s, i) => (
              <button
                key={s.slug}
                type="button"
                role="tab"
                id={`lap-tab-${s.slug}`}
                aria-controls={`lap-${s.slug}`}
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                className="lap-tab"
                style={{ "--lap-accent": s.accent } as React.CSSProperties}
                onClick={() => {
                  pick(i, true);
                }}
              >
                {s.name}
                {i === active && (
                  <span
                    aria-hidden
                    className="lap-time"
                    onAnimationEnd={() => {
                      pick(next, false);
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* every panel sits in one grid cell: the tallest sets the height, so nothing below jumps */}
        <div className="lap-panels">
          {systems.map((s, i) => (
            <div
              key={s.slug}
              role="tabpanel"
              id={`lap-${s.slug}`}
              aria-labelledby={`lap-tab-${s.slug}`}
              className="lap-panel"
              data-on={on && i === active}
            >
              <div className="lap-name">
                <h3>{s.name}</h3>
                <p className="lap-status">{status(s, answers[s.slug])}</p>
              </div>
              <p className="lap-summary">{s.summary}</p>
              <ul className="lap-does">
                {s.does.map((what) => (
                  <li key={what}>
                    <Check aria-hidden />
                    {what}
                  </li>
                ))}
              </ul>
              {s.live && (
                <a className="lap-open" href={`/go/${s.slug}`}>
                  เปิด {s.name}
                </a>
              )}
            </div>
          ))}
          <div className="lap-panel lap-panel--shut" data-on={!on}>
            <p className="lap-shut">ยังไม่ตรวจ</p>
            <p className="lap-summary">กดสวิตช์ตรวจระบบเพื่อดูผล</p>
          </div>
        </div>

        <div className="lap-facts">
          <ul>
            <li>
              เปิดใช้แล้ว <b>{live}</b> จาก <b>{count}</b> ระบบในพอร์ตนี้
            </li>
            <li>
              <b>{tests}</b> เทสต์ฐานข้อมูล
            </li>
            <li>ทุก PR ต้องผ่าน lint, typecheck, test และ build ก่อน merge</li>
            <li>ล็อกอินที่หน้าแรกครั้งเดียว ใช้ได้ทุกแอป</li>
          </ul>
          <p>
            <a href={demoHref}>ลองเล่นดู</a>
            <a href="#status">ดูสถานะของทุกระบบ</a>
          </p>
        </div>
      </div>
    </section>
  );
}
