"use client";

import { readLang } from "@empire/core/lang";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { createOrbit } from "../lib/orbit";
import { random, smooth } from "../lib/orbit/geo";
import { ROOM, glassMask } from "../lib/orbit/room";
import {
  LENGTH,
  isMajor,
  lengthLabel,
  roundLength,
  rulerMarks,
  type Mark,
} from "../lib/orbit/scale";

/** Dispatch on window to see the flight again, from anywhere. */
export const ORBIT_INTRO_EVENT = "em-orbit-intro";

/** What the viewer is looking at, in seconds of the flight. */
const STOPS = [
  {
    from: 0,
    to: 3.7,
    th: ["โลกตอนนี้", "กลางวันและกลางคืนตรงกับเวลาจริง"],
    en: ["Earth right now", "Day and night are where they really are"],
  },
  {
    from: 4.4,
    to: 6.2,
    th: ["อ่าวไทย", "ไฟสีเขียวกลางทะเลคือเรือไดหมึก"],
    en: ["Gulf of Thailand", "The green lights at sea are squid boats"],
  },
  {
    from: 7.4,
    to: 9.4,
    th: ["เชียงใหม่", "กรอบมืดตรงกลางคือคูเมือง"],
    en: ["Chiang Mai", "The dark square is the old city moat"],
  },
  {
    from: 11,
    to: 12.8,
    th: ["คืนยี่เป็ง", "โคมลอยขึ้นจากริมแม่น้ำปิง"],
    en: ["Yi Peng night", "Lanterns rise along the Ping river"],
  },
  {
    from: 13.6,
    to: 14.9,
    th: ["โต๊ะทำงานของผม", "ไฟดวงนี้ก็ยังเปิดอยู่"],
    en: ["My desk", "This light is still on, too"],
  },
] as const;

export interface OrbitIntroProps {
  /** Finds the `<img>` on the page with the room (1920x1080). The flight ends exactly on it. */
  picture: string;
  /** Folder with the NASA maps (names in `fly` below). Without it, or when one fails to load, the Earth is drawn. */
  earth?: string;
}

/**
 * The opening of the site: one camera move from the Earth of this moment to the lamp on a desk, which is the page's
 * first screen. Runs when the boot script put `em-intro` on `<html>` (first visit) and on `ORBIT_INTRO_EVENT`.
 * Drag the ruler or use the arrow keys to travel, Space pauses, Esc skips.
 */
export function OrbitIntro({ picture, earth }: OrbitIntroProps) {
  const root = useRef<HTMLDialogElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLElement>(null);
  const length = useRef<HTMLSpanElement>(null);
  const flight = useRef({
    seek: (_t: number) => {},
    hold: (_on: boolean) => {},
    toggle: () => {},
    end: () => {},
  });
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<"idle" | "live" | "leaving">("idle");
  const [en, setEn] = useState(false);
  const [stop, setStop] = useState(0);
  const [paused, setPaused] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);

  useEffect(() => {
    const start = () => {
      setRun((n) => n + 1);
    };
    const html = document.documentElement;
    if (html.classList.contains("em-intro") && root.current) {
      // After 6 s the overlay has given up (em-orbit-failsafe in styles.css): do not cover a page that is being read.
      if (getComputedStyle(root.current).visibility === "hidden") html.classList.remove("em-intro");
      else start();
    }
    window.addEventListener(ORBIT_INTRO_EVENT, start);
    return () => {
      window.removeEventListener(ORBIT_INTRO_EVENT, start);
    };
  }, []);

  useEffect(() => {
    const box = root.current;
    const canvas = box?.querySelector("canvas");
    const img = document.querySelector<HTMLImageElement>(picture);
    if (!run || !box || !canvas) return;

    const html = document.documentElement;
    const small =
      Math.min(screen.width, screen.height) < 900 && matchMedia("(hover: none)").matches;
    const english = readLang(document.cookie) === "en";
    let orbit: ReturnType<typeof createOrbit> | null = null;
    let now = 0;
    let still = false;
    let shown = 0;
    let fade = 0;
    let over = false;

    html.classList.add("em-intro");
    window.scrollTo({ top: 0, behavior: "instant" });
    box.showModal();
    try {
      // Written at the start: if a weak GPU takes the tab down, the next visit is without the film.
      localStorage.setItem("em-intro-seen", "1");
    } catch {
      // storage blocked: the boot script does not start the film then either
    }
    setEn(english);
    setStop(0);
    setPaused(false);
    setPhase("live");
    box.style.setProperty("--t", "0");
    box.focus({ preventScroll: true });

    const release = () => {
      over = true;
      box.close();
      html.classList.remove("em-intro");
      stopListening.abort();
    };
    const end = () => {
      if (over) return;
      // The fade must be on the page before the class goes, or the overlay is gone for one frame.
      flushSync(() => {
        setPhase("leaving");
      });
      release();
      // The page draws itself under the fade and can hold it up, so the fade itself says when it is over, not a clock.
      Promise.all(box.getAnimations().map((a) => a.finished)).then(
        () => {
          orbit?.dispose();
          setPhase("idle");
        },
        () => undefined, // cancelled below: the film starts again or the page is gone
      );
    };

    const onFrame = (t: number) => {
      if (!orbit || !slider.current || !bar.current || !length.current) return;
      now = t;
      const metre = 1 / orbit.scale(t);
      const round = roundLength(110 / metre);
      const text = lengthLabel(round, english);
      box.style.setProperty("--t", String(t / LENGTH));
      box.toggleAttribute("data-landing", t > 14.9);
      bar.current.style.width = `${String(round * metre)}px`;
      if (length.current.textContent !== text) length.current.textContent = text;
      slider.current.value = String(t);
      slider.current.ariaValueText = text;
      const at = STOPS.findIndex((s) => t >= s.from && t < s.to);
      if (at !== shown) setStop((shown = at));
    };
    const measure = () => {
      if (!orbit || !img) return;
      const { scale } = orbit;
      fade = parseFloat(getComputedStyle(img).getPropertyValue("--room-fade")) || 0;
      setMarks(rulerMarks((t) => scale(t) * 100, LENGTH));
    };
    const fly = async () => {
      if (!img) throw new Error("orbit intro: no picture to land on");
      const engine = await import("../lib/orbit");
      if (over) return;
      const size = small ? 2048 : 4096;
      orbit = engine.createOrbit(canvas, {
        room: img,
        earth: earth
          ? {
              day: `${earth}/earth-day-${size}.webp`,
              night: `${earth}/earth-night-${size}.webp`,
              region: small
                ? undefined
                : {
                    day: `${earth}/region-day-2048.webp`,
                    night: `${earth}/region-night-2048.webp`,
                    bounds: [90, 10, 110, 28],
                  },
            }
          : undefined,
        place: () => {
          // The browser paints the picture on whole device pixels, so the film has to land on the same ones.
          const snap = (v: number) => Math.round(v * devicePixelRatio) / devicePixelRatio;
          const r = img.getBoundingClientRect();
          const x = snap(r.left);
          const y = snap(r.top);
          return { x, y, w: snap(r.right) - x, h: snap(r.bottom) - y, fade };
        },
        wall: (getComputedStyle(img.parentElement ?? img).backgroundColor.match(/[\d.]+/g) ?? [])
          .slice(0, 3)
          .map((v) => Number(v) / 255),
        small,
        onFrame,
        onEnd: end,
        onFail: end,
      });
      measure();
      resume(); // stays on hold if Space came before the engine did
    };

    const resume = () => {
      if (still) orbit?.pause();
      else orbit?.play();
    };
    flight.current = {
      end,
      seek: (t) => orbit?.seek(t),
      hold: (on) => {
        if (on) orbit?.pause();
        else resume();
      },
      toggle: () => {
        still = !still;
        setPaused(still);
        resume();
      },
    };

    const stopListening = new AbortController();
    const { signal } = stopListening;
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const on = e.target instanceof HTMLButtonElement;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") orbit?.seek(now + 0.2);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") orbit?.seek(now - 0.2);
        else if (e.key === " " && !on) flight.current.toggle();
        else return;
        e.preventDefault();
      },
      { signal },
    );
    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "mouse")
          orbit?.lean((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      },
      { signal, passive: true },
    );
    window.addEventListener(
      "resize",
      () => {
        orbit?.resize();
        measure();
      },
      { signal },
    );

    fly().catch(end);
    return () => {
      for (const a of box.getAnimations()) a.cancel();
      if (!over) release();
      orbit?.dispose();
    };
  }, [run, picture, earth]);

  const text = STOPS[stop]?.[en ? "en" : "th"];
  return (
    <dialog
      ref={root}
      aria-label={en ? "Opening film" : "ภาพเปิดเรื่อง"}
      tabIndex={-1}
      data-phase={phase}
      className="em-orbit"
      onCancel={(e) => {
        // Escape, or the back gesture on a phone
        e.preventDefault();
        flight.current.end();
      }}
    >
      <canvas key={run} aria-hidden="true" className="absolute top-0 left-0 h-full w-screen" />
      <p aria-live="polite" className="sr-only">
        {text?.join(" ")}
      </p>
      <div aria-hidden="true" className="em-orbit-titles">
        {STOPS.map((s, i) => {
          const [title, line] = en ? s.en : s.th;
          return (
            <div key={s.from} data-on={i === stop || undefined}>
              <p className="font-heading text-3xl font-semibold sm:text-5xl">{title}</p>
              <p className="mt-2 text-base opacity-80 sm:mt-3 sm:text-xl">{line}</p>
            </div>
          );
        })}
      </div>
      <div className="em-orbit-hud">
        <div className="flex items-end justify-between gap-4">
          <div aria-hidden="true" className="font-heading text-sm tabular-nums">
            <span ref={length} />
            <i ref={bar} className="em-orbit-bar" />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="em-orbit-button w-11"
              aria-label={paused ? (en ? "Play" : "เล่นต่อ") : en ? "Pause" : "หยุดชั่วคราว"}
              onClick={() => {
                flight.current.toggle();
              }}
            >
              {paused ? (
                <Play size={18} strokeWidth={1.5} />
              ) : (
                <Pause size={18} strokeWidth={1.5} />
              )}
            </button>
            <button
              type="button"
              className="em-orbit-button px-5"
              onClick={() => {
                flight.current.end();
              }}
            >
              {en ? "Skip" : "ข้าม"}
            </button>
          </div>
        </div>
        <div className="em-orbit-ruler">
          <svg viewBox="0 0 1000 12" preserveAspectRatio="none" aria-hidden="true">
            <path
              d={marks
                .map((m) => `M${(m.at * 1000).toFixed(1)} 0v${isMajor(m.metres) ? "12" : "6"}`)
                .join("")}
            />
          </svg>
          {marks
            .filter((m) => isMajor(m.metres))
            // where the camera all but stands, lengths crowd: the last one keeps its label
            .filter((m, i, all) => (all[i + 1]?.at ?? 2) - m.at > 0.06)
            .map((m) => (
              <span key={m.metres} aria-hidden="true" style={{ left: `${String(m.at * 100)}%` }}>
                {lengthLabel(m.metres, en)}
              </span>
            ))}
          <i />
          <input
            ref={slider}
            type="range"
            min={0}
            max={LENGTH}
            step={0.01}
            defaultValue={0}
            aria-label={en ? "Distance from the desk" : "ระยะจากโต๊ะทำงาน"}
            onChange={(e) => {
              flight.current.seek(e.currentTarget.valueAsNumber);
            }}
            onPointerDown={() => {
              flight.current.hold(true);
            }}
            onPointerUp={() => {
              flight.current.hold(false);
            }}
            onPointerCancel={() => {
              flight.current.hold(false);
            }}
          />
        </div>
      </div>
    </dialog>
  );
}

/** Window of the room, in pixels of the picture. */
const PANE = { x: 1264, y: 52, w: 612, h: 624 };
/** Seconds the room stays alive before it rests. */
const AWAKE = 13;

/**
 * Lies over the room picture, on the same rectangle: lanterns pass behind the glass and the lamp breathes. After a few
 * seconds everything rests; the pointer wakes it again.
 */
export function RoomLife() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = root.current;
    const canvas = box?.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    const html = document.documentElement;
    if (!box || !canvas || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rnd = random(23);
    const lanterns = Array.from({ length: 22 }, () => {
      const near = rnd() ** 2;
      return {
        x: 60 + rnd() * 500,
        from: rnd() * 5,
        life: 6 + 2 * (1 - near),
        size: 3 + near * 8,
        top: 330 * near + 60 + rnd() * 90,
        sway: rnd() * 6.28,
      };
    });
    let mask: HTMLCanvasElement | null = null;
    let raf = 0;
    let since = 0;
    let visible = false;

    const draw = (now: number) => {
      const t = (now - since) / 1000;
      const k = canvas.width / PANE.w;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, PANE.w, PANE.h);
      if (t > AWAKE) {
        raf = 0;
        delete box.dataset.awake;
        return;
      }
      raf = requestAnimationFrame(draw);
      for (const l of lanterns) {
        const p = (t - l.from) / l.life;
        if (p <= 0 || p >= 1) continue;
        const x = l.x + 7 * Math.sin(p * 5 + l.sway) + 18 * p;
        const y = 430 - p * (430 - l.top * 0.4);
        const r = l.size * (1 - 0.35 * p);
        ctx.globalAlpha = smooth(0, 0.12, p) * smooth(1, 0.7, p);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
        glow.addColorStop(0, "rgb(255 190 105 / 0.55)");
        glow.addColorStop(1, "rgb(255 150 60 / 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
        const paper = ctx.createLinearGradient(0, y - r, 0, y + r);
        paper.addColorStop(0, "rgb(236 150 74)");
        paper.addColorStop(1, "rgb(255 232 178)");
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.roundRect(x - r * 0.62, y - r * 0.9, r * 1.24, r * 1.7, [
          r * 0.55,
          r * 0.55,
          r * 0.3,
          r * 0.3,
        ]);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-in";
      mask ??= glassMask(960);
      ctx.drawImage(mask, -PANE.x, -PANE.y, ROOM.w, ROOM.h);
    };
    const wake = () => {
      if (raf || !visible || html.classList.contains("em-intro")) return;
      const k = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * k;
      canvas.height = canvas.clientHeight * k;
      since = performance.now();
      box.dataset.awake = "";
      raf = requestAnimationFrame(draw);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) wake();
    });
    const landed = new MutationObserver(wake);
    const stage = box.closest("section");
    seen.observe(canvas);
    landed.observe(html, { attributes: true, attributeFilter: ["class"] });
    stage?.addEventListener("pointermove", wake, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      landed.disconnect();
      stage?.removeEventListener("pointermove", wake);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="em-room-life">
      <canvas
        className="absolute"
        style={{
          left: `${String((PANE.x / ROOM.w) * 100)}%`,
          top: `${String((PANE.y / ROOM.h) * 100)}%`,
          width: `${String((PANE.w / ROOM.w) * 100)}%`,
          height: `${String((PANE.h / ROOM.h) * 100)}%`,
        }}
      />
      <i />
    </div>
  );
}
