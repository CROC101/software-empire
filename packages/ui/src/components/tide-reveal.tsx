"use client";

import { useEffect } from "react";
import { arm, playFade, reducedMotion, staggerDelay, type FadeEffect } from "../lib/fade";

// every block develops like a print (lib/fade.ts); headings float their letters in (ScrollFloat)

const presetFor = (el: HTMLElement): FadeEffect => {
  const own = el.dataset.fade as FadeEffect | undefined;
  if (own) return own;
  // everything develops like a print, grey to colour; headings bring their own letters (ScrollFloat)
  return "develop";
};

// lists and grids of several items play item by item
const isRun = (el: HTMLElement) =>
  el.children.length >= 3 && (/^(UL|OL)$/.test(el.tagName) || el.classList.contains("grid"));

/** Dispatch on window with an element as `detail` to arm the `data-tide` blocks mounted inside it. */
export const TIDE_SCAN = "em-tide-scan";

/**
 * Page-wide reveal, mounted once. Every direct child of an element marked `data-tide` comes into
 * view the first time it reaches the screen, with a preset chosen for what it is (lib/fade.ts):
 * a heading block comes into focus, a picture develops from grey, a list or grid rises item by
 * item, anything else rises out of the water. `data-fade="mist"` (or any preset) on a child
 * overrides the choice. Siblings follow 90ms apart, list items 70ms.
 *
 * Calm on purpose: once per element, driven by time, not by the scroll, so nothing lags behind
 * the finger, tilts or drifts while reading. One IntersectionObserver; the animations run on the
 * compositor (opacity / transform / filter) and are cleared when they land. Whatever is already
 * on screen at load is left alone; children move, never the marked element, so anchors land
 * exactly. Reduced motion: off.
 */
export function TideReveal() {
  useEffect(() => {
    if (reducedMotion()) return;
    const plan = new Map<Element, () => void>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          plan.get(e.target)?.();
          plan.delete(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    const armed: HTMLElement[] = [];
    const queued = new Set<Element>();
    const arming = (el: HTMLElement, delay: number) => {
      if (isRun(el)) {
        const items = Array.from(el.children).filter(
          (c): c is HTMLElement => c instanceof HTMLElement,
        );
        items.forEach(arm);
        armed.push(...items);
        plan.set(el, () => {
          items.forEach((item, k) => {
            void playFade(item, presetFor(item), {
              delay: delay + staggerDelay(Math.min(k, 8), Math.min(items.length, 9), 70, "start"),
            });
          });
        });
      } else {
        arm(el);
        armed.push(el);
        plan.set(el, () => void playFade(el, presetFor(el), { delay }));
      }
      io.observe(el);
    };
    // the observer's first answer says where each child is without forcing a layout during
    // hydration (a getBoundingClientRect per child cost ~45 ms on a phone)
    const probe = new IntersectionObserver((entries) => {
      const seen = new Map<Element | null, number>();
      for (const e of entries) {
        probe.unobserve(e.target);
        if (!queued.delete(e.target) || !(e.target instanceof HTMLElement)) continue;
        if (e.boundingClientRect.top < (e.rootBounds?.height ?? window.innerHeight)) continue;
        const parent = e.target.parentElement;
        const i = seen.get(parent) ?? 0;
        seen.set(parent, i + 1);
        arming(e.target, Math.min(i, 4) * 90);
      }
    });
    const scan = (root: ParentNode) => {
      for (const group of root.querySelectorAll<HTMLElement>("[data-tide]")) {
        for (const el of group.children) {
          if (!(el instanceof HTMLElement) || queued.has(el) || plan.has(el)) continue;
          queued.add(el);
          probe.observe(el);
        }
      }
    };
    scan(document);
    // a section that mounted late (hub Stage) brings new elements to arm
    const onScan = (e: Event) => {
      const root = (e as CustomEvent<unknown>).detail;
      if (root instanceof HTMLElement) scan(root);
    };
    window.addEventListener(TIDE_SCAN, onScan);
    return () => {
      window.removeEventListener(TIDE_SCAN, onScan);
      io.disconnect();
      probe.disconnect();
      for (const el of armed) {
        for (const a of el.getAnimations()) a.cancel();
      }
    };
  }, []);
  return null;
}
