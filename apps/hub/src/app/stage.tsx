"use client";

import {
  startTransition,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { TIDE_SCAN } from "@empire/ui";

/** Sections within half a screen of the view stay live; the rest are put to sleep. */
const AWAKE = "50% 0px";

const noop = () => () => {};

/**
 * Sections that wake during an anchor jump change height (stored heights are close, never exact:
 * charts size themselves after mount, the skyline even folds), so the smooth scroll can stop off
 * its target. Once the scroll settles, scroll to the target again, unless the reader took over.
 */
const px = (v: string) => parseFloat(v) || 0;

function followAnchors(): () => void {
  let stop = () => {};
  const follow = (id: string) => {
    stop();
    let tries = 0;
    let timer = 0;
    let quiet = 0;
    const settle = () => {
      clearTimeout(timer);
      clearTimeout(quiet);
      // a section's code can arrive after the target is reached (lazy.tsx) and push it away:
      // keep watching the page's height until it has been still for a while
      quiet = window.setTimeout(() => {
        stop();
      }, 2000);
      timer = window.setTimeout(() => {
        const el = document.getElementById(id);
        if (!el) return;
        const off =
          el.getBoundingClientRect().top -
          px(getComputedStyle(el).scrollMarginTop) -
          px(getComputedStyle(document.documentElement).scrollPaddingTop);
        if (Math.abs(off) > 8 && tries++ < 5) el.scrollIntoView();
      }, 200);
    };
    const cancel = () => {
      stop();
    };
    const ro = new ResizeObserver(settle);
    stop = () => {
      clearTimeout(timer);
      clearTimeout(quiet);
      ro.disconnect();
      window.removeEventListener("scroll", settle);
      for (const e of ["wheel", "touchstart", "keydown", "pointerdown"])
        window.removeEventListener(e, cancel);
      stop = () => {};
    };
    window.addEventListener("scroll", settle, { passive: true });
    ro.observe(document.body);
    for (const e of ["wheel", "touchstart", "keydown", "pointerdown"])
      window.addEventListener(e, cancel, { passive: true });
    settle();
  };
  const onHash = () => {
    if (location.hash.length > 1) follow(decodeURIComponent(location.hash.slice(1)));
  };
  // a link to the hash already in the URL scrolls without a hashchange
  const onClick = (e: MouseEvent) => {
    const a = e.target instanceof Element ? e.target.closest("a[href^='#']") : null;
    const id = a?.getAttribute("href")?.slice(1);
    if (id) setTimeout(() => follow(decodeURIComponent(id)));
  };
  window.addEventListener("hashchange", onHash);
  document.addEventListener("click", onClick);
  // a page opened at `/#faq` lands on a stand-in box whose neighbours then mount and resize
  onHash();
  return () => {
    stop();
    window.removeEventListener("hashchange", onHash);
    document.removeEventListener("click", onClick);
  };
}
let anchorUsers = 0;
let unfollow = () => {};

/**
 * One portfolio section that sleeps while it is away from the screen: it is unmounted, so its
 * DOM, canvases, WebGL contexts and animation loops are gone and their memory freed, and it
 * mounts fresh, with a short mist, when it comes back near. (Hiding it with <Activity> kept the
 * DOM, but WebGL parts lose their context on hide and came back blank.) The server renders every
 * section, so search engines and the first paint still get the whole page.
 *
 * On the first load a section is not hydrated at all: it keeps the server's HTML, inert, until it
 * first comes near the screen, and only then mounts for real. Hydrating every section at once
 * (each starting its WebGL, images and scroll maths, most of them only to be put to sleep a
 * second later) blocked a phone's main thread for seconds. While asleep the wrapper keeps the
 * section's height (no scroll jump) and borrows its id, so `#about` links still land.
 *
 * With `defer` the server does not send the section's HTML at all, only an empty box of its
 * measured height (phone / desktop) carrying its anchor id. A phone lays out every chunk of
 * streamed HTML across the whole page, and the full 38,000 px page cost over a second of it.
 */
export function Stage({
  children,
  defer,
}: {
  children: ReactNode;
  /** the section's anchor id and its height in px below and from the `lg` breakpoint */
  defer?: { id?: string; height: readonly [phone: number, desktop: number] };
}) {
  const ref = useRef<HTMLDivElement>(null);
  // true on the server and while hydrating; a section mounted later (client navigation) is live
  const hydrating = useSyncExternalStore(
    noop,
    () => false,
    () => true,
  );
  const [live, setLive] = useState(!hydrating);
  const frozen = useRef(!live);
  const [awake, setAwake] = useState(true);
  const [sleep, setSleep] = useState<{ height: number; id?: string }>();
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (anchorUsers++ === 0) unfollow = followAnchors();
    return () => {
      if (--anchorUsers === 0) unfollow();
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // the real height while awake; fonts, images and late content keep changing it
    let height = el.offsetHeight;
    const ro = new ResizeObserver(() => {
      if (el.style.height === "") height = el.offsetHeight;
    });
    ro.observe(el);

    let isLive = !frozen.current;
    let isAwake = true;
    let canSleep = false;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.isIntersecting) {
          // its parts' code may load now (lazy.tsx): a transition keeps the HTML or the box on
          // screen until it is here (there is no Suspense fallback to flash)
          startTransition(() => {
            if (!isLive) {
              isLive = true;
              setLive(true);
            }
            if (!isAwake) {
              isAwake = true;
              setFading(true);
              setAwake(true);
            }
          });
        } else if (canSleep && isAwake) {
          // the server's HTML sleeps too: a smaller page is cheaper to restyle while the intro
          // and the hero animate. It comes back as a real mount.
          isAwake = false;
          isLive = true;
          setLive(true);
          setSleep({ height, id: el.querySelector("[id]")?.id ?? (el.id || undefined) });
          setAwake(false);
        }
      },
      { rootMargin: AWAKE },
    );
    io.observe(el);
    // nothing sleeps before the page has finished loading, so every stored height is final;
    // observing again delivers a fresh first answer
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => {
        canSleep = true;
        io.unobserve(el);
        io.observe(el);
      }, 1000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  // the server's HTML was replaced by a real mount: let the page reveal arm the new elements
  useEffect(() => {
    if (!live || !frozen.current) return;
    frozen.current = false;
    window.dispatchEvent(new CustomEvent(TIDE_SCAN, { detail: ref.current }));
  }, [live]);

  const empty = !live && defer;
  return (
    <div
      ref={ref}
      id={awake ? (empty ? defer.id : undefined) : sleep?.id}
      style={
        !awake
          ? { height: sleep?.height }
          : empty
            ? ({
                "--stage-h": `${String(defer.height[0])}px`,
                "--stage-h-lg": `${String(defer.height[1])}px`,
              } as CSSProperties)
            : undefined
      }
      className={fading ? "em-stage-wake" : empty ? "em-stage-defer" : undefined}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setFading(false);
      }}
    >
      {awake &&
        !empty &&
        (live ? (
          <div key="live" className="contents">
            {children}
          </div>
        ) : typeof window === "undefined" ? (
          <div key="html" className="contents">
            {children}
          </div>
        ) : (
          // hydration skips an element with inner HTML, so the server's markup stays as it is
          <div
            key="html"
            className="contents"
            suppressHydrationWarning
            dangerouslySetInnerHTML={{ __html: "" }}
          />
        ))}
    </div>
  );
}
