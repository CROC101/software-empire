"use client";

import { ArrowLeft, ArrowRight, CircleHelp, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GUIDE_EVENT, GUIDE_SEEN, hole, placeCard, slowDevice, type Box } from "@empire/core/guide";
import { currentAmbience, setAmbience } from "@empire/core/theme";
import { cn } from "../lib/cn";

export type GuideStep = {
  /** Selectors tried in order; the first one on screen wins. None = a card in the middle. */
  target?: string[];
  title: string;
  body: string;
  /** a button that switches the scene effects off for this visitor */
  lite?: true;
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
 * A spotlight walk through the app, like a game tutorial: the screen dims, a lit hole glides to
 * each part, and a card explains it. Runs once on a first visit (after the hub's build tour),
 * never again after it is finished or skipped; `GuideButton` replays it, `?tour` starts it.
 * Steps whose target is not on this screen size are left out. Styled by guide.css only (no
 * Tailwind), so apps with their own theme get the same card.
 */
export function SiteGuide({
  steps: all,
  lite,
  cookieDomain,
  auto = true,
}: {
  steps: readonly GuideStep[];
  /** shown before the last step only on a device that looks like it will stutter */
  lite?: GuideStep;
  /** for the "effects off" button of the lite step: the app's COOKIE_DOMAIN env */
  cookieDomain?: string;
  /** false: never opens by itself, only from `GuideButton` or `?tour` */
  auto?: boolean;
}) {
  const [steps, setSteps] = useState<readonly GuideStep[]>([]);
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
    void (lite ? needsLite() : Promise.resolve(false)).then((slow) => {
      const list = slow && lite ? [...all.slice(0, -1), lite, ...all.slice(-1)] : all;
      // the lite hint matters most on phones, where the theme button hides: then it sits mid-screen
      setSteps(list.filter((s) => !s.target || s.lite || find(s.target)));
      setI(0);
    });
  }, [all, lite]);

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
      first = auto && !localStorage.getItem(GUIDE_SEEN) && !localStorage.getItem("em-intro-seen");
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
  }, [open, auto]);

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
        // a long smooth ride (pinned scenes make a page ~30 screens tall) never settles: jump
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

  // on body: a header with backdrop-filter would otherwise trap the fixed overlay inside it
  return createPortal(
    <div data-tour-ui className="cw-guide vt-top">
      {/* catches clicks so the page underneath stays still while the guide talks */}
      <div className="cw-guide-catch" onClick={forward} aria-hidden />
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
        className="cw-guide-card"
        data-anim={anim || undefined}
        style={{ width: cardW, translate: `${String(at.x)}px ${String(at.y)}px` }}
      >
        <div className="cw-guide-head">
          <p className="cw-guide-count">
            {String(i + 1)} / {String(steps.length)}
          </p>
          <button type="button" onClick={close} className="cw-guide-skip">
            ข้าม <X aria-hidden />
          </button>
        </div>
        {/* keyed: only the words swap (a short rise), the card itself stays put */}
        <div key={i} className="cw-guide-swap">
          <h2 id="guide-title" aria-live="polite" className="cw-guide-title">
            {step.title}
          </h2>
          <p id="guide-body" className="cw-guide-body">
            {step.body}
          </p>
        </div>
        <div className="cw-guide-foot">
          <div aria-hidden className="cw-guide-dots">
            {steps.map((s, n) => (
              <span
                key={s.title}
                className="cw-guide-dot"
                data-on={n === i || undefined}
                data-done={n < i || undefined}
              />
            ))}
          </div>
          <div className="cw-guide-actions">
            {step.lite && (
              <button
                type="button"
                onClick={() => {
                  setAmbience("off", cookieDomain);
                  forward();
                }}
                className="cw-guide-ghost"
              >
                ปิดเอฟเฟกต์
              </button>
            )}
            {i > 0 && (
              <button
                type="button"
                onClick={backward}
                aria-label="ย้อนกลับ"
                className="cw-guide-ghost cw-guide-square"
              >
                <ArrowLeft aria-hidden />
              </button>
            )}
            <button ref={next} type="button" onClick={forward} className="cw-guide-next">
              {last ? "เข้าใจแล้ว" : i === 0 ? "เริ่มเลย" : "ถัดไป"}
              {!last && <ArrowRight aria-hidden />}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The header's "how do I use this site" button: replays the guide. */
export function GuideButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      data-guide="help"
      aria-label="วิธีใช้เว็บนี้"
      title="วิธีใช้เว็บนี้"
      onClick={() => dispatchEvent(new Event(GUIDE_EVENT))}
      className={cn("cw-guide-help", className)}
    >
      <CircleHelp aria-hidden />
    </button>
  );
}
