"use client";

import { ArrowLeft, ArrowRight, CircleHelp, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { currentAmbience, setAmbience } from "@empire/core/theme";
import { GUIDE_EVENT, GUIDE_SEEN, hole, placeCard, slowDevice, type Box } from "@/lib/guide";

type Step = {
  /** Selectors tried in order; the first one on screen wins. None = a card in the middle. */
  target?: string[];
  title: string;
  body: string;
  /** a button that switches the scene effects off for this visitor */
  lite?: true;
};

const STEPS: Step[] = [
  {
    title: "พาดูเว็บนี้แบบเร็ว ๆ",
    body: "ผมจะพาไปดูทีละจุดว่าเว็บนี้มีอะไรและใช้ยังไง ไม่ถึงนาที กดข้ามได้ตลอด",
  },
  {
    target: [".site-nav", 'header button[aria-label="เปิดเมนู"]'],
    title: "เมนูหลัก",
    body: "กดเพื่อไปแต่ละส่วนของหน้านี้ เกี่ยวกับผม ผลงาน รับทำอะไร และคำถามที่พบบ่อย",
  },
  {
    target: ["header .lgn-launch"],
    title: "ทางลัด",
    body: "เปิดทุกระบบของผมได้จากปุ่มนี้ หรือกด Ctrl K แล้วพิมพ์ค้นหาส่วนที่อยากไป",
  },
  {
    target: ["[data-guide=theme]"],
    title: "ธีมและบรรยากาศ",
    body: "สลับสว่างหรือมืด และเลือกฤดูกาลของฉาก ค่าที่เลือกใช้กับทุกระบบของผม",
  },
  {
    target: ['main a[href="#subsystems"]'],
    title: "เริ่มตรงนี้",
    body: "ปุ่มนี้พาลงไปดูทุกระบบที่ผมสร้างไว้",
  },
  {
    target: ["#subsystems h2", "#subsystems"],
    title: "ผลงาน",
    body: "ระบบที่สร้างเสร็จแล้วทั้งหมด กดการ์ดเพื่อลองใช้ของจริง ล็อกอินครั้งเดียวใช้ได้ทุกระบบ",
  },
  {
    target: ["#services h2", "#services"],
    title: "รับทำอะไร",
    body: "งานที่ผมรับทำ สนใจก็ติดต่อได้จากส่วนนี้หรือท้ายหน้า",
  },
  {
    target: ['header a[href^="/login"]'],
    title: "เข้าสู่ระบบ",
    body: "บัญชีเดียวใช้ได้ทุกระบบ ไม่ต้องสมัครใหม่ในแต่ละแอป",
  },
  {
    target: ["[data-guide=help]"],
    title: "ดูวิธีใช้อีกครั้ง",
    body: "จบแล้ว อยากให้พาดูใหม่ กดปุ่มนี้ได้ทุกเมื่อ",
  },
];

// shown before the last step only on a device that looks like it will stutter
const LITE: Step = {
  target: ["[data-guide=theme]"],
  title: "เครื่องนี้อาจกระตุก",
  body: "ฉากฤดูกาลกับเอฟเฟกต์บนหน้านี้กินเครื่องพอสมควร ปิดไว้ก่อนได้ อยากได้คืนเลือกใหม่ที่ปุ่มบรรยากาศ",
  lite: true,
};

/** Frames drawn in half a second, doubled; undefined when the tab is hidden (rAF sleeps). */
const probeFps = () =>
  new Promise<number | undefined>((done) => {
    if (document.hidden) {
      done(undefined);
      return;
    }
    let frames = 0;
    const start = performance.now();
    const tick = (now: number) => {
      frames++;
      if (now - start < 500) requestAnimationFrame(tick);
      else done((frames * 1000) / (now - start));
    };
    requestAnimationFrame(tick);
  });

async function needsLite(): Promise<boolean> {
  if (currentAmbience() === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return slowDevice({
    memory: nav.deviceMemory,
    cores: nav.hardwareConcurrency || undefined,
    width: innerWidth,
    saveData: nav.connection?.saveData,
    fps: await probeFps(),
  });
}

function find(target?: string[]): Element | null {
  for (const sel of target ?? []) {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect();
  // 64 keeps page targets clear of the sticky header; the header's own buttons never scroll
  const top = r.top >= (el.closest("header") ? 0 : 64);
  // a section taller than the screen is in view once its top is in the upper half
  return top && (r.bottom <= innerHeight - 16 || r.top <= innerHeight / 2);
};

const box = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
};

const wait = (ms: number) =>
  new Promise<void>((done) => {
    setTimeout(done, ms);
  });

/**
 * Resolves once a scroll has stopped: scrollend where supported, else the first 160 ms without a
 * scroll event (iOS Safari has no scrollend; a fixed 900 ms wait made every step feel stuck).
 */
const settled = () =>
  new Promise<void>((done) => {
    let quiet = window.setTimeout(finish, 160);
    const cap = window.setTimeout(finish, 1200);
    function moved() {
      clearTimeout(quiet);
      quiet = window.setTimeout(finish, 160);
    }
    function finish() {
      clearTimeout(quiet);
      clearTimeout(cap);
      removeEventListener("scroll", moved);
      removeEventListener("scrollend", finish);
      done();
    }
    addEventListener("scroll", moved, { passive: true });
    addEventListener("scrollend", finish);
  });

/** The hole for a box, or null when the box is off the screen (nothing to light). */
const lightOf = (b: Box | null, vw: number, vh: number) => {
  const cut = b && vw ? hole(b, vw, vh) : null;
  return cut && cut.w > 0 && cut.h > 0 ? cut : null;
};

const BUSY = ["em-intro", "em-touring"];

/**
 * A spotlight walk through the home page, like a game tutorial: the screen dims, a lit hole
 * glides to each part, and a card explains it. Runs once on a first visit (after the build
 * tour), never again after it is finished or skipped; the help button in the header replays it.
 * Steps whose target is not on this screen size are left out.
 */
export function SiteGuide() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [i, setI] = useState(-1);
  // the lit box; between steps it stays on the old spot until the next target comes on screen,
  // so the screen never blinks to fully dark while the page travels
  const [rect, setRect] = useState<Box | null>(null);
  const [anim, setAnim] = useState(false);
  // a dark veil for the long jumps, so the page swap under the spotlight is a fade, not a cut
  const [veil, setVeil] = useState(false);
  const [cardH, setCardH] = useState(200);
  const [vw, setVw] = useState(0);
  const [vh, setVh] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const current = useRef<Element | null>(null);
  const back = useRef<Element | null>(null);

  const open = useCallback(() => {
    back.current = document.activeElement;
    void needsLite().then((lite) => {
      const all = lite ? [...STEPS.slice(0, -1), LITE, ...STEPS.slice(-1)] : STEPS;
      // the lite hint matters most on phones, where the theme button hides: then it sits mid-screen
      setSteps(all.filter((s) => !s.target || s.lite || find(s.target)));
      setI(0);
    });
  }, []);

  const close = useCallback(() => {
    setI(-1);
    setRect(null);
    setVeil(false);
    current.current = null;
    try {
      localStorage.setItem(GUIDE_SEEN, "1");
    } catch {
      // storage blocked: it may show again next visit, nothing worse
    }
    if (back.current instanceof HTMLElement) back.current.focus({ preventScroll: true });
  }, []);

  // first visit only, after the build tour; ?tour starts it on demand
  useEffect(() => {
    const html = document.documentElement;
    let first: boolean;
    try {
      // read before the build tour finishes and writes its own flag
      first = !localStorage.getItem(GUIDE_SEEN) && !localStorage.getItem("em-intro-seen");
    } catch {
      return;
    }
    if (!first && !new URLSearchParams(location.search).has("tour")) return;
    let timer = 0;
    const go = () => {
      if (BUSY.some((c) => html.classList.contains(c))) return;
      watch.disconnect();
      timer = window.setTimeout(open, 600);
    };
    const watch = new MutationObserver(go);
    watch.observe(html, { attributes: true, attributeFilter: ["class"] });
    go();
    return () => {
      watch.disconnect();
      clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    addEventListener(GUIDE_EVENT, open);
    return () => {
      removeEventListener(GUIDE_EVENT, open);
    };
  }, [open]);

  // the cookie card waits for this class, like it waits for the build tour
  useEffect(() => {
    document.documentElement.classList.toggle("em-guiding", i >= 0);
  }, [i]);

  // move to step i: scroll its target into view while the hole rides in with it
  useEffect(() => {
    if (i < 0) return;
    const run = { cancelled: false };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let calm = 0;
    void (async () => {
      // glide from the first frame of the step, never a jump
      setAnim(!still);
      let el = find(steps[i]?.target);
      // the follower below moves the hole onto this target as soon as it scrolls on screen
      current.current = el;
      const first = steps[i]?.target?.[0];
      let waited = false;
      for (let tries = 0; el && tries < 4; tries++) {
        if (onScreen(el)) {
          // the section is here but its heading mounts a beat after arrival: wait once, aim at it
          if (waited || !first || el.matches(first)) break;
          waited = true;
          await new Promise((done) => setTimeout(done, 400));
          el = find(steps[i]?.target);
          continue;
        }
        const r = el.getBoundingClientRect();
        // a long smooth ride (the pinned scenes make the page ~30 screens tall) never settles: jump
        const far = Math.abs(r.top) > innerHeight * 3;
        if (far && !still) {
          setVeil(true);
          await wait(180);
          if (run.cancelled) return;
        }
        el.scrollIntoView({
          // a whole section is taller than the screen: show its top, where the heading wakes
          block: r.height > innerHeight * 0.8 ? "start" : "center",
          // a retry means the page shifted under a smooth ride (lazy sections mounting): jump
          // "instant", not "auto": auto follows the page's CSS scroll-behavior: smooth
          behavior: still || far || tries > 0 ? "instant" : "smooth",
        });
        await settled();
        // a sleeping section wakes on arrival and its heading appears: aim at that instead
        el = find(steps[i]?.target);
        current.current = el;
      }
      if (run.cancelled) return;
      current.current = el;
      setVw(innerWidth);
      setVh(innerHeight);
      setVeil(false);
      setRect(el ? box(el) : null);
      next.current?.focus({ preventScroll: true });
      // after the glide, the hole sticks to its target while the visitor scrolls
      calm = window.setTimeout(() => {
        setAnim(false);
      }, 750);
    })();
    return () => {
      run.cancelled = true;
      clearTimeout(calm);
    };
  }, [i, steps]);

  // follow the target while the page scrolls or resizes under it
  useEffect(() => {
    if (i < 0) return;
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setVw(innerWidth);
        setVh(innerHeight);
        const el = current.current;
        if (!el) return;
        const b = box(el);
        // off screen (still travelling in): keep the last lit spot instead of going dark
        if (lightOf(b, innerWidth, innerHeight)) setRect(b);
      });
    };
    addEventListener("scroll", follow, { passive: true });
    addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", follow);
      removeEventListener("resize", follow);
    };
  }, [i]);

  useLayoutEffect(() => {
    if (card.current) setCardH(card.current.offsetHeight);
  }, [i, vw]);

  const last = i === steps.length - 1;
  const forward = useCallback(() => {
    if (last) close();
    else setI((n) => n + 1);
  }, [last, close]);
  const backward = useCallback(() => {
    setI((n) => Math.max(n - 1, 0));
  }, []);

  useEffect(() => {
    if (i < 0) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") forward();
      else if (e.key === "ArrowLeft") backward();
    };
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
    };
  }, [i, close, forward, backward]);

  if (i < 0 || !steps[i]) return null;
  const step = steps[i];
  // target scrolled fully away: no hole, the card waits in the middle
  const lit = lightOf(rect, vw, vh);
  const cardW = Math.min(352, (vw || 390) - 32);
  const at = placeCard(lit, { w: cardW, h: cardH }, vw || 390, vh || 844);

  return (
    <div data-tour-ui className="vt-top fixed inset-0 z-[70]">
      {/* catches clicks so the page underneath stays still while the guide talks */}
      <div className="absolute inset-0" onClick={forward} aria-hidden />
      <div
        aria-hidden
        className="cw-guide-hole"
        data-anim={anim || undefined}
        data-empty={!lit || undefined}
        style={{
          translate: lit ? `${String(lit.x)}px ${String(lit.y)}px` : "50vw 50vh",
          // a 0x0 box paints no spread shadow, so the centred step keeps a 2px dot to dim the page
          width: lit?.w ?? 2,
          height: lit?.h ?? 2,
        }}
      />
      <div aria-hidden className="cw-guide-veil" data-on={veil || undefined} />
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        aria-describedby="guide-body"
        className="cw-guide-card cw-glass absolute left-0 top-0 rounded-xl border p-5 shadow-lg"
        data-anim={anim || undefined}
        style={{ width: cardW, translate: `${String(at.x)}px ${String(at.y)}px` }}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
            {String(i + 1)} / {String(steps.length)}
          </p>
          <button
            type="button"
            onClick={close}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            ข้าม <X aria-hidden className="size-4" />
          </button>
        </div>
        {/* keyed: only the words swap (a short rise), the card itself stays put */}
        <div key={i} className="cw-guide-swap">
          <h2 id="guide-title" aria-live="polite" className="mt-2 text-lg font-black">
            {step.title}
          </h2>
          <p id="guide-body" className="mt-1 text-sm text-muted-foreground">
            {step.body}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <div aria-hidden className="flex gap-1">
            {steps.map((s, n) => (
              <span
                key={s.title}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${n === i ? "w-5 bg-primary" : n < i ? "w-1.5 bg-primary/50" : "w-1.5 bg-border"}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {step.lite && (
              <button
                type="button"
                onClick={() => {
                  setAmbience("off", process.env.NEXT_PUBLIC_COOKIE_DOMAIN);
                  forward();
                }}
                className="rounded-md border px-3 py-2 text-sm font-bold hover:bg-muted"
              >
                ปิดเอฟเฟกต์
              </button>
            )}
            {i > 0 && (
              <button
                type="button"
                onClick={backward}
                aria-label="ย้อนกลับ"
                className="inline-flex size-9 items-center justify-center rounded-md border hover:bg-muted"
              >
                <ArrowLeft aria-hidden className="size-4" />
              </button>
            )}
            <button
              ref={next}
              type="button"
              onClick={forward}
              className="cw-btn-blue inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-bold"
            >
              {last ? "เข้าใจแล้ว" : i === 0 ? "เริ่มเลย" : "ถัดไป"}
              {!last && <ArrowRight aria-hidden className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The header's "how do I use this site" button: replays the guide. */
export function GuideButton() {
  return (
    <button
      type="button"
      data-guide="help"
      aria-label="วิธีใช้เว็บนี้"
      title="วิธีใช้เว็บนี้"
      onClick={() => dispatchEvent(new Event(GUIDE_EVENT))}
      className="grid size-10 place-items-center text-muted-foreground hover:text-foreground"
    >
      <CircleHelp aria-hidden className="size-5" />
    </button>
  );
}
