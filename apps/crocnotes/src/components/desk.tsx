/** Free zoom and pan over the pages, and the right-click menu. */
import { useEffect, useState, type RefObject } from "react";
import { tr } from "@/lib/lang";

export const ZOOM = { min: 25, max: 400 };
export const clampZoom = (percent: number) =>
  Math.round(Math.min(ZOOM.max, Math.max(ZOOM.min, percent)));

/** The nearest box around the pages that scrolls up and down, else the window. */
const scroller = (from: Element): Element | Window => {
  for (let el: Element | null = from; el; el = el.parentElement)
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))
      return el;
  return window;
};

/** Ctrl + wheel (or a trackpad pinch) zooms, dragging with the middle button pans. */
export function useFreeView(desk: RefObject<HTMLElement | null>, zoomBy: (factor: number) => void) {
  useEffect(() => {
    const el = desk.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY / 500));
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 1) return;
      e.preventDefault();
      const sheets = el.querySelector(".gn-sheets");
      const page = scroller(el);
      let [x, y] = [e.clientX, e.clientY];
      const move = (at: PointerEvent) => {
        sheets?.scrollBy(x - at.clientX, 0);
        page.scrollBy(0, y - at.clientY);
        [x, y] = [at.clientX, at.clientY];
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    // passive: false, or the browser zooms the whole app instead
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", down);
    return () => {
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", down);
    };
  }, [desk, zoomBy]);
}

export type MenuItem = { label: string; disabled?: boolean; run: () => void };

/** Opens where the pointer is; any press elsewhere or Escape closes it. */
export function ContextMenu({
  at,
  items,
  onClose,
}: {
  at: { x: number; y: number };
  items: MenuItem[];
  onClose: () => void;
}) {
  const [menu, setMenu] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    menu?.querySelector("button")?.focus();
    const away = (e: Event) => {
      if (!menu?.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [menu, onClose]);

  return (
    <div
      ref={setMenu}
      className="gn-menu"
      role="menu"
      aria-label={tr("เมนูคลิกขวา", "Right-click menu")}
      style={{
        left: Math.min(at.x, window.innerWidth - 224),
        top: Math.max(8, Math.min(at.y, window.innerHeight - 40 * items.length - 16)),
      }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={() => {
            onClose();
            item.run();
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
