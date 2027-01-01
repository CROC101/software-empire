"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { frameAt, loadOrder } from "@/lib/story-frames";

export interface StoryChapter {
  id: string;
  /** film frame the chapter starts on */
  from: number;
  /** film frame shown when motion is reduced */
  still: number;
  /** daylight chapters put the words on a sheet of paper */
  paper?: boolean;
  body: ReactNode;
}

const LAST = 239;
const PORTRAIT = "(max-aspect-ratio: 1/1)";
// the phone film keeps every second frame
const FILMS = { wide: { count: 240, step: 1 }, tall: { count: 120, step: 2 } };
type Shape = keyof typeof FILMS;
const src = (shape: Shape, i: number) =>
  `/crocbyte/story/${shape}/${String(i).padStart(3, "0")}.webp`;

function Still({ frame, alt, first }: { frame: number; alt: string; first?: boolean }) {
  return (
    <picture>
      <source media={PORTRAIT} srcSet={src("tall", Math.floor(frame / FILMS.tall.step))} />
      {/* one film frame, already in its final size and format */}
      <img
        src={src("wide", frame)}
        alt={alt}
        {...(first ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      />
    </picture>
  );
}

/** The film of the house, moved by the scroll, with one chapter of words at a time over it. */
export function Story({ chapters, lights }: { chapters: StoryChapter[]; lights: number[] }) {
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [lit, setLit] = useState(0);

  useEffect(() => {
    const section = track.current;
    const screen = canvas.current;
    const pen = screen?.getContext("2d", { alpha: false });
    if (!section || !screen || !pen) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const stops = [...chapters.map((c) => c.from), LAST];
    const portrait = matchMedia(PORTRAIT);
    const saver =
      (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
    let shape: Shape = "wide";
    let frames: (HTMLImageElement | undefined)[] = [];
    let current = -1;
    let raf = 0;
    let rest = 0;
    let moving = false;
    let wanted = false;

    const ready = (i: number) => {
      const img = frames[i];
      return img?.complete && img.naturalWidth > 0 ? img : undefined;
    };
    const nearest = (i: number) => {
      for (let d = 0; d < frames.length; d++) {
        const img = ready(i - d) ?? ready(i + d);
        if (img) return img;
      }
      return undefined;
    };
    const put = (img: HTMLImageElement, alpha: number) => {
      const { width: w, height: h } = screen;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [dw, dh] = [img.naturalWidth * scale, img.naturalHeight * scale];
      // same crop as object-position in crocbyte.css
      const [x, y] = shape === "tall" ? [0.5, 0.7] : [0.7, 0.6];
      pen.globalAlpha = alpha;
      pen.drawImage(img, (w - dw) * x, (h - dh) * y, dw, dh);
    };
    const paint = () => {
      const at = current / FILMS[shape].step;
      const low = Math.floor(at);
      const a = ready(low);
      const b = ready(low + 1);
      const base = a ?? nearest(low);
      if (!base) return;
      put(base, 1);
      if (a && b && at > low) put(b, at - low);
      screen.dataset.on = "";
    };

    const load = (all: boolean) => {
      const { count } = FILMS[shape];
      for (const i of loadOrder(count)) {
        if (frames[i] || (!all && i % 8 !== 0)) continue;
        const img = new Image();
        img.fetchPriority = "low";
        // the picture under the reader's finger may be this one
        img.onload = () => {
          if (!raf && Math.abs(i * FILMS[shape].step - current) < 16) paint();
        };
        img.src = src(shape, i);
        frames[i] = img;
      }
    };

    const tick = () => {
      raf = 0;
      const box = section.getBoundingClientRect();
      const u = (-box.top / (box.height - screen.clientHeight)) * chapters.length;
      const { step } = FILMS[shape];
      const exact = frameAt(stops, u);
      // at rest the film stands on a whole frame, never on a blend of two
      const goal = moving ? exact : Math.round(exact / step) * step;
      current =
        current < 0 || Math.abs(goal - current) < 0.02 ? goal : current + (goal - current) * 0.3;
      paint();
      setActive(Math.min(chapters.length - 1, Math.max(0, Math.floor(u))));
      setLit(lights.filter((f) => f <= current).length);
      if (current !== goal) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      raf ||= requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (section.getBoundingClientRect().bottom < 0) return;
      moving = true;
      clearTimeout(rest);
      rest = window.setTimeout(() => {
        moving = false;
        wake();
      }, 140);
      if (!wanted && !saver) {
        wanted = true;
        load(true);
      }
      wake();
    };
    const fit = () => {
      const next: Shape = portrait.matches ? "tall" : "wide";
      if (next !== shape || frames.length === 0) {
        shape = next;
        frames = Array.from({ length: FILMS[shape].count });
        load(wanted);
      }
      const dpr = Math.min(devicePixelRatio, 2);
      // no sharper than the film itself
      const scale = Math.min(dpr, (shape === "tall" ? 1620 : 1080) / screen.clientHeight);
      screen.width = Math.round(screen.clientWidth * scale);
      screen.height = Math.round(screen.clientHeight * scale);
      wake();
    };

    fit();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", fit);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", fit);
      cancelAnimationFrame(raf);
      clearTimeout(rest);
      for (const img of frames) if (img) img.onload = null;
    };
  }, [chapters, lights]);

  /** Tab can reach a link in a chapter that is not on screen: scroll the film there. */
  const reveal = (i: number) => {
    const section = track.current;
    const screen = canvas.current;
    if (i === active || !section || !screen?.clientHeight) return;
    const length = section.offsetHeight - screen.clientHeight;
    const top = section.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (length * (i + 0.5)) / chapters.length });
  };

  return (
    <section
      ref={track}
      id="journey"
      aria-label="เส้นทางของผม"
      className="story"
      style={{ "--chapters": chapters.length } as CSSProperties}
    >
      <div className="story-stage" data-paper={chapters[active]?.paper}>
        <div className="story-film">
          <Still
            first
            frame={0}
            alt="หนังสามมิติ จระเข้เด็กอ่านหนังสือใต้โคมไฟตอนกลางคืน แล้วค่อย ๆ โตขึ้นจนสร้างบ้านได้ครบ 11 ห้อง"
          />
          <canvas ref={canvas} aria-hidden />
        </div>
        {chapters.map((c, i) => (
          <article
            key={c.id}
            id={`story-${c.id}`}
            className="story-chapter"
            data-on={i === active ? "" : undefined}
            data-paper={c.paper}
            onFocus={() => {
              reveal(i);
            }}
          >
            <div className="story-still">
              <Still frame={c.still} alt="" />
            </div>
            <div className="story-words">{c.body}</div>
          </article>
        ))}
        <p className="story-lights" aria-hidden>
          <span className="flex gap-1">
            {lights.map((f, i) => (
              <span key={f} data-lit={i < lit ? "" : undefined} />
            ))}
          </span>
          <span className="tabular-nums">
            {lit} จาก {lights.length} ห้อง
          </span>
        </p>
      </div>
    </section>
  );
}
